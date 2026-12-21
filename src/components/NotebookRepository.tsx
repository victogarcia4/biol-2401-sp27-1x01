import type {User} from 'firebase/auth';
import {
  BookOpen,
  ExternalLink,
  Link2,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {NLM_ACTIVITIES, type NlmActivityId} from '../data/slos';
import {SECTIONS, type SectionId} from '../data/students';
import type {NotebookRecord} from '../hooks/useNotebookRepository';
import {
  NOTEBOOK_LM_TOOLS,
  type DistributionResult,
  type NotebookLmTool,
  type SloAssignment,
} from '../utils/distribution';

interface NotebookRepositoryProps {
  distribution: DistributionResult;
  notebookList: NotebookRecord[];
  notebooksById: Record<string, NotebookRecord>;
  loading: boolean;
  error: string | null;
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenSubmitModal: (assignment: SloAssignment) => void;
  onAnnounce: (msg: string) => void;
}

const DELIVERABLE_LABELS: Record<NotebookLmTool, string> = {
  presentation: 'Presentation',
  flashcards: 'Flashcards',
  video: 'Short Video',
  audio: 'Audio Podcast',
  infographic: 'Infographic',
};

export function NotebookRepository({
  distribution,
  notebookList,
  notebooksById,
  loading,
  error,
  user,
  isAdmin,
  onSignIn,
  onSignOut,
  onOpenSubmitModal,
  onAnnounce,
}: NotebookRepositoryProps) {
  const [sectionFilter, setSectionFilter] = useState<'ALL' | SectionId>('ALL');
  const [nlmFilter, setNlmFilter] = useState<'ALL' | NlmActivityId>('ALL');
  const [toolFilter, setToolFilter] = useState<'ALL' | NotebookLmTool>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickPickKey, setQuickPickKey] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);

  const sectionScopedNotebooks = useMemo(() => {
    if (sectionFilter === 'ALL') return notebookList;
    return notebookList.filter((item) => item.sectionId === sectionFilter);
  }, [notebookList, sectionFilter]);

  const uniquePublishedSloCount = useMemo(() => {
    return new Set(notebookList.map((n) => n.sloId)).size;
  }, [notebookList]);

  const nlmPublishedCounts = useMemo(() => {
    const counts: Record<NlmActivityId, number> = {
      NLM1: 0,
      NLM2: 0,
      NLM3: 0,
      NLM4: 0,
    };
    for (const item of sectionScopedNotebooks) {
      counts[item.nlmId] = (counts[item.nlmId] || 0) + 1;
    }
    return counts;
  }, [sectionScopedNotebooks]);

  const nlmTargetCounts = useMemo(() => {
    if (sectionFilter === 'ALL') {
      return {
        NLM1: distribution.byNlm.NLM1.length,
        NLM2: distribution.byNlm.NLM2.length,
        NLM3: distribution.byNlm.NLM3.length,
        NLM4: distribution.byNlm.NLM4.length,
      };
    }
    const secDist = distribution.bySection[sectionFilter];
    return {
      NLM1: secDist.byNlm.NLM1.length,
      NLM2: secDist.byNlm.NLM2.length,
      NLM3: secDist.byNlm.NLM3.length,
      NLM4: secDist.byNlm.NLM4.length,
    };
  }, [distribution, sectionFilter]);

  const quickSubmitAssignments = useMemo(() => {
    const list =
      sectionFilter === 'ALL'
        ? distribution.assignments
        : distribution.bySection[sectionFilter].assignments;
    return [...list].sort((a, b) => {
      if (a.sectionId !== b.sectionId) {
        return a.sectionId.localeCompare(b.sectionId);
      }
      if (a.student.index !== b.student.index) {
        return a.student.index - b.student.index;
      }
      return a.nlmId.localeCompare(b.nlmId);
    });
  }, [distribution, sectionFilter]);

  const filteredNotebooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionScopedNotebooks.filter((item) => {
      if (nlmFilter !== 'ALL' && item.nlmId !== nlmFilter) return false;
      if (toolFilter !== 'ALL' && !item.deliverables.includes(toolFilter)) {
        return false;
      }
      if (q) {
        const hay = [
          item.sectionId,
          `section ${item.sectionId}`,
          item.nlmId,
          item.sloId,
          item.chapterTitle,
          item.sloTopic,
          item.sloStatement,
          item.studentCode,
          item.studentLast4,
          item.notes,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [sectionScopedNotebooks, nlmFilter, toolFilter, searchQuery]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = distribution.assignments.find(
      (a) => a.notebookKey === quickPickKey
    );
    if (target) {
      onOpenSubmitModal(target);
    }
  };

  return (
    <section
      id="notebook-repository"
      aria-labelledby="repo-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      {/* Repository Header & Auth Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="font-mono text-xs font-bold text-[var(--lsc-red)] m-0">
            Shared 4-Section Study Library · Live Firestore Database ·{' '}
            {uniquePublishedSloCount}/171 Unique SLOs Published
          </p>
          <h2
            id="repo-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--lsc-blue)] mt-1 mb-1"
          >
            NotebookLM Repository (NLM 1–4)
          </h2>
          <p className="text-sm text-[var(--muted)] m-0 max-w-2xl">
            Every published public NotebookLM link from Sections 1101, 1201,
            1501, and 1X01 is stored here so all BIOL 2401 students can study
            all 171 SLOs across Chapters 1–12. Open any notebook directly, or
            sign in with Google to publish and manage your own assigned links.
          </p>
        </div>

        {/* Auth Status & Action Bar */}
        <div className="no-print flex flex-wrap items-center gap-3 shrink-0">
          {user ? (
            <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[var(--paper)] border border-[var(--border-strong)]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--lsc-blue)]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isAdmin
                    ? 'Instructor Mode (Admin)'
                    : 'Signed in · Ready to Publish'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper-2)] hover:bg-[var(--paper-3)] text-xs font-bold text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={async () => {
                setAuthError(null);
                try {
                  await onSignIn();
                } catch (err) {
                  setAuthError(
                    err instanceof Error ? err.message : 'Sign-in failed.'
                  );
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Sign in with Google to Submit Link</span>
            </button>
          )}
        </div>
      </div>

      {authError && (
        <p
          role="alert"
          className="mt-4 p-3 rounded-lg bg-red-50 border border-[var(--lsc-red)] text-xs font-bold text-[var(--lsc-red)]"
        >
          {authError}
        </p>
      )}

      {/* Section Filter Strip */}
      <div
        className="no-print mt-6 flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter repository by BIOL 2401 section"
      >
        <button
          type="button"
          role="tab"
          aria-selected={sectionFilter === 'ALL'}
          aria-pressed={sectionFilter === 'ALL'}
          onClick={() => {
            setSectionFilter('ALL');
            setQuickPickKey('');
            onAnnounce('Showing notebooks across all 4 BIOL 2401 sections.');
          }}
          className={`px-3.5 py-2 min-h-[42px] rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            sectionFilter === 'ALL'
              ? 'lsc-tab-active'
              : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
          }`}
        >
          All 4 Sections ({notebookList.length})
        </button>
        {SECTIONS.map((sec) => {
          const isActive = sectionFilter === sec.id;
          const count = notebookList.filter((n) => n.sectionId === sec.id).length;
          return (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-pressed={isActive}
              onClick={() => {
                setSectionFilter(sec.id);
                setQuickPickKey('');
                onAnnounce(`Filtered repository to ${sec.label}.`);
              }}
              className={`px-3.5 py-2 min-h-[42px] rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                isActive
                  ? 'lsc-tab-active'
                  : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
              }`}
            >
              Sec {sec.id} ({count})
            </button>
          );
        })}
      </div>

      {/* 4-Period Repository Progress Band */}
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {NLM_ACTIVITIES.map((act) => {
          const published = nlmPublishedCounts[act.id];
          const target = nlmTargetCounts[act.id];
          const pct = target > 0 ? Math.round((published / target) * 100) : 0;
          const active = nlmFilter === act.id;
          return (
            <button
              key={act.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                const next = active ? 'ALL' : act.id;
                setNlmFilter(next);
                onAnnounce(
                  next === 'ALL'
                    ? 'Showing all NLM periods in repository.'
                    : `Filtered repository to ${act.shortLabel}.`
                );
              }}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--lsc-blue)] text-white border-[var(--lsc-blue)]'
                  : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--lsc-blue)]'
              }`}
            >
              <div
                className={`font-mono text-xs font-bold ${
                  active ? 'text-[var(--lsc-tan)]' : 'text-[var(--lsc-red)]'
                }`}
              >
                {act.shortLabel} · {act.chaptersLabel}
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-extrabold tabular-nums">
                  {published}/{target}
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    active ? 'text-white/85' : 'text-[var(--muted)]'
                  }`}
                >
                  {pct}% published
                </span>
              </div>
              <div
                className={`mt-2.5 h-1.5 rounded-full overflow-hidden ${
                  active ? 'bg-white/25' : 'bg-[var(--paper-3)]'
                }`}
                aria-hidden="true"
              >
                <div
                  className={`h-full transition-all ${
                    active ? 'bg-[var(--lsc-tan)]' : 'bg-[var(--lsc-blue)]'
                  }`}
                  style={{width: `${pct}%`}}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Submit Bar + Filter Controls */}
      <div className="no-print mt-6 p-4 sm:p-5 rounded-xl bg-[var(--paper)] border border-[var(--border)] space-y-4">
        {/* Quick Submit Picker */}
        <form
          onSubmit={handleQuickSubmit}
          className="flex flex-col md:flex-row md:items-end gap-3 pb-4 border-b border-[var(--border)]"
        >
          <div className="flex-1">
            <label
              htmlFor="repo-quick-submit-select"
              className="block text-xs font-bold text-[var(--lsc-blue)] mb-1"
            >
              Publish or Update a NotebookLM Link (
              {sectionFilter === 'ALL'
                ? 'All 4 Sections'
                : `Section ${sectionFilter}`}
              )
            </label>
            <select
              id="repo-quick-submit-select"
              value={quickPickKey}
              onChange={(e) => setQuickPickKey(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            >
              <option value="">
                Select Section · Student_X · Last 4 and Assigned SLO...
              </option>
              {quickSubmitAssignments.map((a) => {
                const isPublished = Boolean(notebooksById[a.notebookKey]);
                return (
                  <option key={a.notebookKey} value={a.notebookKey}>
                    [Sec {a.sectionId} · {a.nlmId}] {a.student.identifier} — CH
                    {a.slo.chapterCode}-SLO{a.slo.sloNumber}: {a.slo.topic}{' '}
                    {isPublished ? '(Published)' : '(Pending)'}
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="submit"
            disabled={!quickPickKey}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[42px] rounded-lg bg-[var(--lsc-red)] hover:bg-[var(--lsc-red-deep)] text-white text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>
              {quickPickKey && notebooksById[quickPickKey]
                ? 'Edit Notebook Link'
                : 'Publish Notebook Link'}
            </span>
          </button>
        </form>

        {/* Repository Search & Deliverable Filter */}
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <label htmlFor="repo-search-input" className="sr-only">
              Search published notebooks
            </label>
            <Search
              className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="repo-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search published notebooks by section, topic, SLO, chapter, or Student_X..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter repository by NLM activity"
              value={nlmFilter}
              onChange={(e) =>
                setNlmFilter(e.target.value as 'ALL' | NlmActivityId)
              }
              className="min-h-[42px] px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-xs font-bold text-[var(--ink)]"
            >
              <option value="ALL">
                All NLMs ({sectionScopedNotebooks.length})
              </option>
              {NLM_ACTIVITIES.map((act) => (
                <option key={act.id} value={act.id}>
                  {act.shortLabel} · {act.chaptersLabel} (
                  {nlmPublishedCounts[act.id]})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter repository by deliverable tool"
              value={toolFilter}
              onChange={(e) =>
                setToolFilter(e.target.value as 'ALL' | NotebookLmTool)
              }
              className="min-h-[42px] px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-xs font-bold text-[var(--ink)]"
            >
              <option value="ALL">All Deliverables</option>
              {NOTEBOOK_LM_TOOLS.map((t) => (
                <option key={t.id} value={t.id}>
                  Includes {t.label}
                </option>
              ))}
            </select>

            {(sectionFilter !== 'ALL' ||
              nlmFilter !== 'ALL' ||
              toolFilter !== 'ALL' ||
              searchQuery.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setSectionFilter('ALL');
                  setNlmFilter('ALL');
                  setToolFilter('ALL');
                  setSearchQuery('');
                }}
                className="min-h-[42px] px-3 py-2 text-xs font-bold text-[var(--lsc-red)] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Repository Content States */}
      {error && (
        <div
          role="alert"
          className="mt-5 p-4 rounded-xl bg-red-50 border border-[var(--lsc-red)] text-sm font-semibold text-[var(--lsc-red)]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 p-10 rounded-2xl bg-[var(--paper)] border border-[var(--border)] text-center">
          <p className="text-sm font-semibold text-[var(--muted)] m-0">
            Loading 4-section BIOL 2401 NotebookLM repository...
          </p>
        </div>
      ) : filteredNotebooks.length === 0 ? (
        <div className="mt-6 p-10 rounded-2xl bg-[var(--paper)] border border-[var(--border)] text-center">
          <BookOpen
            className="w-8 h-8 text-[var(--lsc-blue)] mx-auto mb-3"
            aria-hidden="true"
          />
          <h3 className="font-display text-lg font-extrabold text-[var(--lsc-blue)] m-0">
            {notebookList.length === 0
              ? 'No Notebooks Published Yet — Be the First!'
              : 'No Published Notebooks Match Your Filter'}
          </h3>
          <p className="text-sm text-[var(--muted)] mt-1.5 mb-0 max-w-md mx-auto">
            {notebookList.length === 0
              ? 'Select your Section & Student_X above or choose your assigned SLO in the dropdown above to publish your public NotebookLM link to the shared class repository.'
              : 'Try clearing your search or switching back to All 4 Sections / All NLMs.'}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredNotebooks.map((record) => {
            const lookupKey = `${record.sectionId}_${record.nlmId}_${record.sloId}`;
            const matchingAssignment = distribution.assignments.find(
              (a) => a.notebookKey === lookupKey
            );
            const canEdit =
              Boolean(matchingAssignment) &&
              (isAdmin || (user !== null && record.authorUid === user.uid));

            return (
              <article
                key={record.id}
                className="p-5 rounded-xl bg-[var(--paper)] border border-[var(--border)] hover:border-[var(--lsc-blue)] transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono font-bold">
                    <span className="text-[var(--lsc-blue)]">
                      Sec {record.sectionId} · {record.nlmId} · {record.sloId}
                    </span>
                    <span className="text-[var(--lsc-red)]">
                      {record.studentCode} · {record.studentLast4}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-extrabold text-[var(--ink)] mt-2 mb-1 leading-snug">
                    {record.sloStatement}
                  </h3>

                  <p className="text-xs text-[var(--muted)] m-0">
                    Ch {record.chapterNumber}: {record.chapterTitle} ·{' '}
                    {record.sloTopic} · {record.bloomsLevel}
                  </p>

                  {record.notes && (
                    <p className="mt-3 p-3 rounded-lg bg-[var(--paper-2)] text-xs text-[var(--ink)] m-0 leading-relaxed">
                      {record.notes}
                    </p>
                  )}

                  <div className="mt-3 text-xs text-[var(--muted)]">
                    <span className="font-semibold text-[var(--ink)]">
                      Includes:{' '}
                    </span>
                    {record.deliverables
                      .map((d) => DELIVERABLE_LABELS[d] ?? d)
                      .join(' · ')}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center gap-2">
                  <a
                    href={record.notebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-xs font-bold no-underline transition-colors"
                  >
                    <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open NotebookLM</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>

                  {matchingAssignment && (
                    <a
                      href={matchingAssignment.slo.outcomeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] text-xs font-bold text-[var(--lsc-blue)] hover:underline"
                    >
                      <span>Outcome</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}

                  {canEdit && matchingAssignment && (
                    <button
                      type="button"
                      onClick={() => onOpenSubmitModal(matchingAssignment)}
                      className="ml-auto inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper-2)] hover:bg-[var(--paper-3)] text-xs font-bold text-[var(--ink)] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
