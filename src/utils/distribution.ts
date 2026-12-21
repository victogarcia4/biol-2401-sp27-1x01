import {
  NLM_ACTIVITIES,
  SLOS,
  type NlmActivityId,
  type SloItem,
} from '../data/slos';
import {
  SECTION_INFO,
  STUDENTS,
  type AnonymizedStudent,
} from '../data/students';

export type NotebookLmTool =
  | 'presentation'
  | 'flashcards'
  | 'video'
  | 'audio'
  | 'infographic';

export const NOTEBOOK_LM_TOOLS: {id: NotebookLmTool; label: string}[] = [
  {id: 'presentation', label: 'Presentation'},
  {id: 'flashcards', label: 'Flashcards'},
  {id: 'video', label: 'Short Video'},
  {id: 'audio', label: 'Audio Podcast'},
  {id: 'infographic', label: 'Infographic'},
];

export interface SloAssignment {
  notebookKey: string;
  slo: SloItem;
  student: AnonymizedStudent;
  nlmId: NlmActivityId;
}

export interface StudentAllocation {
  student: AnonymizedStudent;
  total: number;
  byNlm: Record<NlmActivityId, SloItem | null>;
  all: SloItem[];
}

export interface DistributionResult {
  seed: string;
  assignments: SloAssignment[];
  byStudent: Record<string, StudentAllocation>;
  byNlm: Record<NlmActivityId, SloAssignment[]>;
  unassignedByNlm: Record<NlmActivityId, SloItem[]>;
  stats: {
    totalCatalogSlos: number;
    totalAssignedSlos: number;
    totalUnassignedSlos: number;
    totalStudents: number;
    slosPerStudentPerNlm: number;
    totalPerStudent: number;
    nlmAssignedCounts: Record<NlmActivityId, number>;
    nlmCatalogCounts: Record<NlmActivityId, number>;
  };
}

/**
 * Canonical Firestore document ID for a notebook repository entry.
 */
export function getNotebookKey(nlmId: NlmActivityId, sloId: string): string {
  return `${nlmId}_${sloId}`;
}

/**
 * Deterministic 32-bit FNV-1a hash to turn any seed string into a PRNG state.
 */
function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Mulberry32 deterministic PRNG for reproducible, auditable random distributions.
 */
function createRng(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a reproducible, fair randomized distribution assigning EXACTLY 1 unique SLO
 * per student for each NLM period (NLM1, NLM2, NLM3, NLM4).
 *
 * - 27 students x 1 SLO per NLM = 27 assigned SLOs per period (108 total assigned SLOs)
 * - Every student receives exactly 4 SLOs across the semester (1 per NLM period)
 * - Zero duplicate SLO assignments across students
 */
export function buildDistribution(
  seed: string = SECTION_INFO.officialSeed
): DistributionResult {
  const normalizedSeed = seed.trim() || SECTION_INFO.officialSeed;
  const rng = createRng(normalizedSeed);

  const byStudent: Record<string, StudentAllocation> = {};
  for (const student of STUDENTS) {
    byStudent[student.code] = {
      student,
      total: 0,
      byNlm: {NLM1: null, NLM2: null, NLM3: null, NLM4: null},
      all: [],
    };
  }

  const assignments: SloAssignment[] = [];
  const byNlm: Record<NlmActivityId, SloAssignment[]> = {
    NLM1: [],
    NLM2: [],
    NLM3: [],
    NLM4: [],
  };
  const unassignedByNlm: Record<NlmActivityId, SloItem[]> = {
    NLM1: [],
    NLM2: [],
    NLM3: [],
    NLM4: [],
  };
  const nlmCatalogCounts: Record<NlmActivityId, number> = {
    NLM1: 0,
    NLM2: 0,
    NLM3: 0,
    NLM4: 0,
  };

  for (const activity of NLM_ACTIVITIES) {
    const nlmSlos = SLOS.filter((s) => s.nlmId === activity.id);
    nlmCatalogCounts[activity.id] = nlmSlos.length;

    const shuffledSlos = shuffleWithRng(nlmSlos, rng);
    const shuffledStudents = shuffleWithRng(STUDENTS, rng);

    const assignedCount = Math.min(shuffledStudents.length, shuffledSlos.length);

    for (let i = 0; i < assignedCount; i++) {
      const student = shuffledStudents[i];
      const slo = shuffledSlos[i];
      const entry: SloAssignment = {
        notebookKey: getNotebookKey(activity.id, slo.id),
        slo,
        student,
        nlmId: activity.id,
      };
      assignments.push(entry);
      byNlm[activity.id].push(entry);
      byStudent[student.code].byNlm[activity.id] = slo;
      byStudent[student.code].all.push(slo);
      byStudent[student.code].total += 1;
    }

    const leftovers = shuffledSlos.slice(assignedCount).sort((a, b) =>
      a.chapterNumber !== b.chapterNumber
        ? a.chapterNumber - b.chapterNumber
        : a.sloNumber.localeCompare(b.sloNumber)
    );
    unassignedByNlm[activity.id] = leftovers;
  }

  for (const student of STUDENTS) {
    byStudent[student.code].all.sort((a, b) =>
      a.chapterNumber !== b.chapterNumber
        ? a.chapterNumber - b.chapterNumber
        : a.sloNumber.localeCompare(b.sloNumber)
    );
  }

  assignments.sort((a, b) =>
    a.slo.chapterNumber !== b.slo.chapterNumber
      ? a.slo.chapterNumber - b.slo.chapterNumber
      : a.slo.sloNumber.localeCompare(b.slo.sloNumber)
  );

  for (const activity of NLM_ACTIVITIES) {
    byNlm[activity.id].sort((a, b) =>
      a.slo.chapterNumber !== b.slo.chapterNumber
        ? a.slo.chapterNumber - b.slo.chapterNumber
        : a.slo.sloNumber.localeCompare(b.slo.sloNumber)
    );
  }

  const totalUnassignedSlos =
    unassignedByNlm.NLM1.length +
    unassignedByNlm.NLM2.length +
    unassignedByNlm.NLM3.length +
    unassignedByNlm.NLM4.length;

  return {
    seed: normalizedSeed,
    assignments,
    byStudent,
    byNlm,
    unassignedByNlm,
    stats: {
      totalCatalogSlos: SLOS.length,
      totalAssignedSlos: assignments.length,
      totalUnassignedSlos,
      totalStudents: STUDENTS.length,
      slosPerStudentPerNlm: 1,
      totalPerStudent: NLM_ACTIVITIES.length,
      nlmAssignedCounts: {
        NLM1: byNlm.NLM1.length,
        NLM2: byNlm.NLM2.length,
        NLM3: byNlm.NLM3.length,
        NLM4: byNlm.NLM4.length,
      },
      nlmCatalogCounts,
    },
  };
}

/**
 * Exact NotebookLM prompt formula from Dr. Garcia's NLM Creator Guide.
 */
export function buildNotebookPrompt(
  tool: NotebookLmTool,
  sloStatement: string
): string {
  return `Using the selected sources, generate a ${tool} of this specific learning outcome: ${sloStatement}`;
}

export function buildNotebookTitle(slo: SloItem): string {
  return `CH${slo.chapterCode}-SLO${slo.sloNumber}: ${slo.statement}`;
}

/**
 * Generates an RFC-4180 CSV containing ONLY anonymized Student_X, ID last 4 digits,
 * assigned SLO metadata, and published NotebookLM repository link (if submitted).
 */
export function buildAnonymizedCsv(
  assignments: SloAssignment[],
  seed: string,
  notebookLinksByKey: Record<string, string> = {}
): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'Distribution_Seed',
    'Student_X',
    'ID_Last_4',
    'NLM_Activity',
    'Chapter_Number',
    'Chapter_Title',
    'SLO_Number',
    'Topic',
    'Blooms_Level',
    'Student_Learning_Outcome',
    'Outcome_URL',
    'Published_NotebookLM_URL',
  ];

  const rows = assignments.map((item) => [
    seed,
    item.student.code,
    item.student.last4,
    item.nlmId,
    item.slo.chapterCode,
    item.slo.chapterTitle,
    item.slo.sloNumber,
    item.slo.topic,
    item.slo.bloomsLevel,
    item.slo.statement,
    item.slo.outcomeUrl,
    notebookLinksByKey[item.notebookKey] ?? '',
  ]);

  return [headers, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
}

export function generateRandomSeed(): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BIOL2401-1X01-${stamp}-${rand}`;
}
