import {onAuthStateChanged, type User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {useCallback, useEffect, useMemo, useState} from 'react';
import type {BloomsLevel, NlmActivityId, SloItem} from '../data/slos';
import {
  COURSE_INFO,
  type AnonymizedStudent,
  type SectionId,
} from '../data/students';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {getNotebookKey, type NotebookLmTool} from '../utils/distribution';

export interface NotebookRecord {
  id: string;
  sectionId: SectionId;
  nlmId: NlmActivityId;
  sloId: string;
  chapterNumber: number;
  chapterTitle: string;
  sloTopic: string;
  sloStatement: string;
  bloomsLevel: BloomsLevel;
  studentCode: string;
  studentLast4: string;
  notebookUrl: string;
  deliverables: NotebookLmTool[];
  notes: string;
  authorUid: string;
  visibility: 'public_course';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SaveNotebookInput {
  sectionId: SectionId;
  nlmId: NlmActivityId;
  slo: SloItem;
  student: AnonymizedStudent;
  notebookUrl: string;
  deliverables: NotebookLmTool[];
  notes: string;
}

const ALLOWED_DELIVERABLES: NotebookLmTool[] = [
  'presentation',
  'flashcards',
  'video',
  'audio',
  'infographic',
];

const VALID_SECTIONS: SectionId[] = ['1101', '1201', '1501', '1X01'];

function sanitizeUrl(raw: string): string {
  return raw.trim().slice(0, 500);
}

function sanitizeNotes(raw: string): string {
  return raw.trim().slice(0, 280);
}

function sanitizeDeliverables(items: NotebookLmTool[]): NotebookLmTool[] {
  const unique = Array.from(
    new Set(items.filter((d) => ALLOWED_DELIVERABLES.includes(d)))
  ).slice(0, 5);
  return unique.length > 0 ? unique : ['presentation'];
}

export function validateNotebookUrl(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed.length < 12) {
    return 'Please paste the full public NotebookLM URL (starting with https://).';
  }
  if (trimmed.length > 500) {
    return 'URL must be 500 characters or fewer.';
  }
  if (!/^https:\/\/.+/.test(trimmed)) {
    return 'URL must start with https:// (for example, https://notebooklm.google.com/notebook/...).';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return 'Only secure https:// links are permitted.';
    }
  } catch {
    return 'Please enter a valid web address.';
  }
  return null;
}

export function useNotebookRepository(onAnnounce?: (msg: string) => void) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [notebooksById, setNotebooksById] = useState<
    Record<string, NotebookRecord>
  >({});
  const [loadingNotebooks, setLoadingNotebooks] = useState(true);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [publishedSeed, setPublishedSeed] = useState<string>(
    COURSE_INFO.officialSeed
  );

  // Track Firebase Auth state and instructor/admin privilege
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        if (nextUser.email?.toLowerCase() === ADMIN_EMAIL) {
          setIsAdmin(true);
        } else {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
            setIsAdmin(adminSnap.exists());
          } catch {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load instructor-published official seed (one-time read)
  useEffect(() => {
    let active = true;
    async function loadCourseConfig() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'courseConfig'));
        if (active && snap.exists()) {
          const data = snap.data();
          if (typeof data.officialSeed === 'string' && data.officialSeed.trim()) {
            setPublishedSeed(data.officialSeed.trim());
          }
        }
      } catch {
        // Default to COURSE_INFO.officialSeed if not yet published
      }
    }
    void loadCourseConfig();
    return () => {
      active = false;
    };
  }, []);

  // Live subscription to shared 4-section public NotebookLM repository (bounded query)
  useEffect(() => {
    const path = 'notebooks';
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public_course'),
      limit(500)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const map: Record<string, NotebookRecord> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const secId: SectionId = VALID_SECTIONS.includes(data.sectionId)
            ? data.sectionId
            : '1X01';
          const normalizedKey = docSnap.id.startsWith(`${secId}_`)
            ? docSnap.id
            : `${secId}_${docSnap.id}`;
          const rec: NotebookRecord = {
            id: docSnap.id,
            sectionId: secId,
            nlmId: data.nlmId,
            sloId: data.sloId,
            chapterNumber: data.chapterNumber,
            chapterTitle: data.chapterTitle,
            sloTopic: data.sloTopic,
            sloStatement: data.sloStatement,
            bloomsLevel: data.bloomsLevel,
            studentCode: data.studentCode,
            studentLast4: data.studentLast4,
            notebookUrl: data.notebookUrl,
            deliverables: Array.isArray(data.deliverables)
              ? data.deliverables
              : ['presentation'],
            notes: typeof data.notes === 'string' ? data.notes : '',
            authorUid: data.authorUid,
            visibility: 'public_course',
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
          map[normalizedKey] = rec;
        });
        setNotebooksById(map);
        setLoadingNotebooks(false);
        setRepoError(null);
      },
      (error) => {
        setLoadingNotebooks(false);
        setRepoError(
          'Unable to load the live Notebook repository right now. Please refresh or try again shortly.'
        );
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Structured error logged via handleFirestoreError
        }
      }
    );

    return unsubscribe;
  }, []);

  const signIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      onAnnounce?.(
        'Signed in with Google. You can now submit or update your NotebookLM links.'
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : '';
      let msg =
        'Could not complete Google sign-in. Please allow popups and try again.';
      if (errMsg.includes('popup-closed-by-user')) {
        msg = 'Sign-in cancelled.';
      } else if (errMsg.includes('unauthorized-domain')) {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        msg = `Google Sign-In is not yet authorized for "${host}". Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
      }
      onAnnounce?.(msg);
      throw new Error(msg);
    }
  }, [onAnnounce]);

  const signOut = useCallback(async () => {
    await signOutUser();
    onAnnounce?.('Signed out.');
  }, [onAnnounce]);

  const saveNotebook = useCallback(
    async (input: SaveNotebookInput) => {
      if (!user || !user.emailVerified) {
        throw new Error(
          'Please sign in with a verified Google account to publish your NotebookLM link.'
        );
      }
      const urlError = validateNotebookUrl(input.notebookUrl);
      if (urlError) {
        throw new Error(urlError);
      }

      const notebookId = getNotebookKey(
        input.sectionId,
        input.nlmId,
        input.slo.id
      );
      const docPath = `notebooks/${notebookId}`;
      const docRef = doc(db, 'notebooks', notebookId);
      const existing = notebooksById[notebookId];

      const cleanUrl = sanitizeUrl(input.notebookUrl);
      const cleanDeliverables = sanitizeDeliverables(input.deliverables);
      const cleanNotes = sanitizeNotes(input.notes);

      try {
        if (existing) {
          if (existing.authorUid !== user.uid && !isAdmin) {
            throw new Error(
              'Only the student who originally published this link or the course instructor can update it.'
            );
          }
          await updateDoc(docRef, {
            notebookUrl: cleanUrl,
            deliverables: cleanDeliverables,
            notes: cleanNotes,
            updatedAt: serverTimestamp(),
          });
          onAnnounce?.(
            `Updated NotebookLM link for Section ${input.sectionId} · ${input.slo.id}.`
          );
        } else {
          await setDoc(docRef, {
            sectionId: input.sectionId,
            nlmId: input.nlmId,
            sloId: input.slo.id,
            chapterNumber: input.slo.chapterNumber,
            chapterTitle: input.slo.chapterTitle.slice(0, 140),
            sloTopic: input.slo.topic.slice(0, 160),
            sloStatement: input.slo.statement.slice(0, 320),
            bloomsLevel: input.slo.bloomsLevel,
            studentCode: input.student.code,
            studentLast4: input.student.last4,
            notebookUrl: cleanUrl,
            deliverables: cleanDeliverables,
            notes: cleanNotes,
            authorUid: user.uid,
            visibility: 'public_course',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          onAnnounce?.(
            `Published NotebookLM link for Section ${input.sectionId} · ${input.slo.id} to the shared class repository.`
          );
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('Only the student who originally')
        ) {
          throw error;
        }
        handleFirestoreError(
          error,
          existing ? OperationType.UPDATE : OperationType.CREATE,
          docPath
        );
      }
    },
    [user, isAdmin, notebooksById, onAnnounce]
  );

  const removeNotebook = useCallback(
    async (notebookKey: string) => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in first.');
      }
      const existing = notebooksById[notebookKey];
      if (!existing) return;
      if (existing.authorUid !== user.uid && !isAdmin) {
        throw new Error(
          'Only the original submitter or instructor can remove this link.'
        );
      }
      const docPath = `notebooks/${existing.id}`;
      try {
        await deleteDoc(doc(db, 'notebooks', existing.id));
        onAnnounce?.(
          `Removed NotebookLM link for Section ${existing.sectionId} · ${existing.sloId}.`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    },
    [user, isAdmin, notebooksById, onAnnounce]
  );

  const publishOfficialSeed = useCallback(
    async (nextSeed: string) => {
      if (!user || !isAdmin) {
        throw new Error(
          'Only the course instructor can publish the official course seed.'
        );
      }
      const cleanSeed = nextSeed
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 80);
      if (cleanSeed.length < 4) {
        throw new Error('Seed must be at least 4 alphanumeric characters.');
      }
      const docPath = 'settings/courseConfig';
      const ref = doc(db, 'settings', 'courseConfig');
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            officialSeed: cleanSeed,
            updatedByUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            officialSeed: cleanSeed,
            visibility: 'public_course',
            updatedByUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        }
        setPublishedSeed(cleanSeed);
        onAnnounce?.(
          `Published official 4-section seed ${cleanSeed} to database.`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    },
    [user, isAdmin, onAnnounce]
  );

  const notebookList = useMemo(
    () =>
      Object.values(notebooksById).sort((a, b) => {
        if (a.chapterNumber !== b.chapterNumber) {
          return a.chapterNumber - b.chapterNumber;
        }
        if (a.sloId !== b.sloId) {
          return a.sloId.localeCompare(b.sloId);
        }
        return a.sectionId.localeCompare(b.sectionId);
      }),
    [notebooksById]
  );

  const notebookLinksMap = useMemo(() => {
    const out: Record<string, string> = {};
    for (const [key, item] of Object.entries(notebooksById)) {
      out[key] = item.notebookUrl;
    }
    return out;
  }, [notebooksById]);

  return {
    user,
    authReady,
    isAdmin,
    notebooksById,
    notebookList,
    notebookLinksMap,
    loadingNotebooks,
    repoError,
    publishedSeed,
    signIn,
    signOut,
    saveNotebook,
    removeNotebook,
    publishOfficialSeed,
  };
}
