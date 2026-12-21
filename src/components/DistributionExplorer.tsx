import {
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  LayoutGrid,
  Link2,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Table2,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  NLM_ACTIVITIES,
  SLOS,
  type BloomsLevel,
  type NlmActivityId,
} from '../data/slos';
import {SECTION_INFO, STUDENTS} from '../data/students';
import type {NotebookRecord} from '../hooks/useNotebookRepository';
import {
  buildAnonymizedCsv,
  type DistributionResult,
  type SloAssignment,
} from '../utils/distribution';

interface DistributionExplorerProps {
  distribution: DistributionResult;
  notebooksById: Record<string, NotebookRecord>;
  notebookLinksMap: Record<string, string>;
  seed: string;
  publishedSeed: string;
  isAdmin: boolean;
  onChangeSeed: (newSeed: string) => void;
  onReshuffle: () => void;
  onResetOfficialSeed: () => void;
  onPublishOfficialSeed: (nextSeed: string) => Promise<void>;
  selectedStudentCode: string | null;
  onSelectStudent: (code: string) => void;
  onOpenSubmitModal: (assignment: SloAssignment) => void;
  onAnnounce: (msg: string) => void;
}

const BLOOMS_LEVELS: BloomsLevel[] = [
  'Remember',
  'Understand',
  'Apply',
  'Analyze',
  'Evaluate',
];

const CHAPTER_LIST = Array.from(
  new Map(SLOS.map((s) => [s.chapterNumber, s.chapterTitle])).entries()
).sort((a, b) => a[0] - b[0]);

export function DistributionExplorer({
  distribution,
  notebooksById,
  notebookLinksMap,
  seed,
  publishedSeed,
  isAdmin,
  onChangeSeed,
  onReshuffle,
  onResetOfficialSeed,
  onPublishOfficialSeed,
  selectedStudentCode,
  onSelectStudent,
  onOpenSubmitModal,
  onAnnounce,
}: DistributionExplorerProps) {
  const [activeNlm, setActiveNlm] = useState<'ALL' | NlmActivityId>('ALL');
  const [viewMode, setViewMode] = useState<'roster' | 'table'>('roster');
  const [chapterFilter, setChapterFilter] = useState<string>('ALL');
  const [bloomsFilter, setBloomsFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showControls, setShowControls] = useState(false);
  const [showUnassigned, setShowUnassigned] = useState(false);
  const [customSeedInput, setCustomSeedInput] = useState(seed);
  const [publishingSeed, setPublishingSeed] = useState(false);

  const activeNlmMeta =
    activeNlm === 'ALL'
      ? null
      : NLM_ACTIVITIES.find((a) => a.id === activeNlm) ?? null;

  const availableChapters = useMemo(() => {
    if (!activeNlmMeta) return CHAPTER_LIST;
    return CHAPTER_LIST.filter(([num]) =>
      activeNlmMeta.chapters.includes(num)
    );
  }, [activeNlmMeta]);

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return distribution.assignments.filter((entry) => {
      if (activeNlm !== 'ALL' && entry.nlmId !== activeNlm) return false;
      if (
        chapterFilter !== 'ALL' &&
        String(entry.slo.chapterNumber) !== chapterFilter
      ) {
        return false;
      }
      if (bloomsFilter !== 'ALL' && entry.slo.bloomsLevel !== bloomsFilter) {
        return false;
      }
      if (q) {
        const hay = [
          entry.student.code,
          entry.student.last4,
          entry.slo.id,
          entry.slo.chapterTitle,
          entry.slo.topic,
          entry.slo.statement,
          entry.slo.bloomsLevel,
          entry.nlmId,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [distribution, activeNlm, chapterFilter, bloomsFilter, searchQuery]);

  const filteredRoster = useMemo(() => {
    const map = new Map<string, typeof filteredAssignments>();
    for (const student of STUDENTS) {
      map.set(student.code, []);
    }
    for (const item of filteredAssignments) {
      map.get(item.student.code)?.push(item);
    }
    return STUDENTS.map((student) => ({
      student,
      items: map.get(student.code) ?? [],
    })).filter(
      (group) =>
        group.items.length > 0 ||
        (!searchQuery.trim() &&
          chapterFilter === 'ALL' &&
          bloomsFilter === 'ALL')
    );
  }, [filteredAssignments, searchQuery, chapterFilter, bloomsFilter]);

  const unassignedForActiveNlm = useMemo(() => {
    if (activeNlm === 'ALL') {
      return [
        ...distribution.unassignedByNlm.NLM1,
        ...distribution.unassignedByNlm.NLM2,
        ...distribution.unassignedByNlm.NLM3,
        ...distribution.unassignedByNlm.NLM4,
      ];
    }
    return distribution.unassignedByNlm[activeNlm];
  }, [distribution, activeNlm]);

  const handleExportCsv = () => {
    const csv = buildAnonymizedCsv(
      distribution.assignments,
      distribution.seed,
      notebookLinksMap
    );
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BIOL2401_1X01_SLO_Repository_${distribution.seed}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onAnnounce('Downloaded anonymized CSV with SLO assignments and NotebookLM links.');
  };

  const handleApplySeed = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customSeedInput.trim();
    if (!cleaned) return;
    onChangeSeed(cleaned);
    onAnnounce(`Applied distribution seed ${cleaned}.`);
  };

  const handlePublishSeed = async () => {
    setPublishingSeed(true);
    try {
      await onPublishOfficialSeed(seed);
    } finally {
      setPublishingSeed(false);
    }
  };

  const handleSelectStudentCard = (code: string) => {
    onSelectStudent(code);
    onAnnounce(`Opened personal assignment sheet for ${code}.`);
    const target = document.getElementById('find-slos');
    target?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const hasActiveFilters =
    chapterFilter !== 'ALL' ||
    bloomsFilter !== 'ALL' ||
    searchQuery.trim().length > 0;

  return (
    <section
      id="nlm-distribution"
      aria-labelledby="distribution-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="font-mono text-xs font-bold text-[var(--lsc-red)] m-0">
            Section {SECTION_INFO.section} · 1 Assigned SLO per Student per Period
          </p>
          <h2
            id="distribution-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--lsc-blue)] mt-1 mb-1"
          >
            NLM 1–4 SLO Assignment Matrix (108 Assigned)
          </h2>
          <p className="text-sm text-[var(--muted)] m-0 max-w-2xl">
            Every student in Section 1X01 receives exactly{' '}
            <strong>1 unique SLO per NLM period</strong> (27 assigned per NLM,
            drawn randomly from the 171-SLO catalog). View repository links
            directly or publish missing links inline.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCustomSeedInput(seed);
              setShowControls((s) => !s);
            }}
            aria-expanded={showControls}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-3)] text-sm font-bold text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-4 h-4 text-[var(--lsc-blue)]" aria-hidden="true" />
            <span>Randomization &amp; Seed</span>
            {showControls ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV + Links</span>
          </button>
        </div>
      </div>

      {/* Collapsible Instructor Randomization & Audit Drawer */}
      {showControls && (
        <div className="no-print mt-5 p-5 rounded-xl bg-[var(--paper)] border border-[var(--border-strong)] animate-rise">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-extrabold text-[var(--lsc-blue)] m-0">
                Reproducible Seeded Randomization (1 SLO / Student / NLM)
              </h3>
              <p className="text-xs text-[var(--muted)] mt-1 mb-0 max-w-2xl">
                Every student sees the same official distribution (
                <span className="font-mono font-bold">{publishedSeed}</span>).
                Preview a new shuffle locally, or sign in as instructor to lock
                and publish a new official seed to the class database.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onReshuffle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[var(--lsc-red)] hover:bg-[var(--lsc-red-deep)] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reshuffle Preview</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetOfficialSeed();
                  setCustomSeedInput(publishedSeed);
                }}
                disabled={seed === publishedSeed}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper-2)] hover:bg-[var(--paper-3)] text-xs font-bold text-[var(--ink)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restore Official Seed</span>
              </button>

              {isAdmin && seed !== publishedSeed && (
                <button
                  type="button"
                  disabled={publishingSeed}
                  onClick={() => void handlePublishSeed()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {publishingSeed ? 'Publishing...' : 'Lock & Publish Seed'}
                  </span>
                </button>
              )}
            </div>
          </div>

          <form
            onSubmit={handleApplySeed}
            className="mt-4 pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-end gap-3"
          >
            <div className="flex-1 max-w-md">
              <label
                htmlFor="custom-seed-input"
                className="block text-xs font-bold text-[var(--ink)] mb-1"
              >
                Active Distribution Seed
              </label>
              <input
                id="custom-seed-input"
                type="text"
                value={customSeedInput}
                onChange={(e) => setCustomSeedInput(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] font-mono text-xs text-[var(--ink)]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Apply Seed
            </button>
            <div className="text-xs font-mono text-[var(--muted)] sm:ml-auto tabular-nums">
              Status:{' '}
              <strong className="text-[var(--ink)]">
                {seed === publishedSeed
                  ? 'Official Published Seed'
                  : 'Local Preview Seed'}
              </strong>{' '}
              · 108 Assigned / 63 Reserve
            </div>
          </form>
        </div>
      )}

      {/* NLM Activity Segmented Tabs */}
      <div
        className="no-print mt-6 flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter by NLM Activity"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeNlm === 'ALL'}
          aria-pressed={activeNlm === 'ALL'}
          onClick={() => {
            setActiveNlm('ALL');
            setChapterFilter('ALL');
            onAnnounce('Showing all 108 assigned SLOs across NLM 1 through NLM 4.');
          }}
          className={`px-4 py-2.5 min-h-[44px] rounded-lg border text-sm font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            activeNlm === 'ALL'
              ? 'lsc-tab-active'
              : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
          }`}
        >
          All 4 NLMs (108)
        </button>

        {NLM_ACTIVITIES.map((act) => {
          const isActive = activeNlm === act.id;
          const count = distribution.stats.nlmAssignedCounts[act.id];
          return (
            <button
              key={act.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-pressed={isActive}
              onClick={() => {
                setActiveNlm(act.id);
                setChapterFilter('ALL');
                onAnnounce(
                  `Showing ${count} assigned SLOs for ${act.label}, ${act.chaptersLabel}.`
                );
              }}
              className={`px-4 py-2.5 min-h-[44px] rounded-lg border text-sm font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                isActive
                  ? 'lsc-tab-active'
                  : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
              }`}
            >
              {act.shortLabel} · {act.chaptersLabel} ({count})
            </button>
          );
        })}
      </div>

      {/* Active NLM Context Summary */}
      {activeNlmMeta && (
        <div className="mt-4 px-5 py-3.5 rounded-xl bg-[var(--paper-3)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <strong className="font-display text-sm font-extrabold text-[var(--lsc-blue)]">
              {activeNlmMeta.label} ({activeNlmMeta.examLabel})
            </strong>
            <span className="text-sm text-[var(--ink)] ml-2">
              {activeNlmMeta.summary}
            </span>
          </div>
          <span className="font-mono text-xs font-bold text-[var(--lsc-blue)] whitespace-nowrap tabular-nums">
            27 Assigned (1/student) ·{' '}
            {distribution.stats.nlmCatalogCounts[activeNlmMeta.id]} in Catalog
          </span>
        </div>
      )}

      {/* Filter Toolbar & View Switcher */}
      <div className="no-print mt-5 p-4 rounded-xl bg-[var(--paper)] border border-[var(--border)] flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <label htmlFor="matrix-search" className="sr-only">
            Search by Student_X, last 4 digits, chapter, topic, or SLO
          </label>
          <Search
            className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="matrix-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by Student_X, last 4 ID, topic, or SLO wording..."
            className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-sm text-[var(--ink)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            id="chapter-filter"
            aria-label="Filter by chapter"
            value={chapterFilter}
            onChange={(e) => setChapterFilter(e.target.value)}
            className="min-h-[42px] px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-xs font-bold text-[var(--ink)]"
          >
            <option value="ALL">All Chapters</option>
            {availableChapters.map(([num, title]) => (
              <option key={num} value={String(num)}>
                Ch {String(num).padStart(2, '0')}: {title}
              </option>
            ))}
          </select>

          <select
            id="blooms-filter"
            aria-label="Filter by Bloom's taxonomy level"
            value={bloomsFilter}
            onChange={(e) => setBloomsFilter(e.target.value)}
            className="min-h-[42px] px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-xs font-bold text-[var(--ink)]"
          >
            <option value="ALL">All Bloom&apos;s Levels</option>
            {BLOOMS_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setChapterFilter('ALL');
                setBloomsFilter('ALL');
                setSearchQuery('');
                onAnnounce('Cleared distribution filters.');
              }}
              className="min-h-[42px] px-3 py-2 text-xs font-bold text-[var(--lsc-red)] hover:underline cursor-pointer whitespace-nowrap"
            >
              Reset Filters
            </button>
          )}

          {/* View Mode Segmented Control */}
          <div
            className="inline-flex rounded-lg border border-[var(--border-strong)] overflow-hidden"
            role="group"
            aria-label="Choose display layout"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'roster'}
              onClick={() => setViewMode('roster')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'roster'
                  ? 'lsc-tab-active'
                  : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-2)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>By Student</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] text-xs font-bold border-l border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'table'
                  ? 'lsc-tab-active'
                  : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-2)]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>SLO Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Result Summary */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)] font-semibold tabular-nums">
        <span>
          Showing{' '}
          <strong className="text-[var(--ink)]">
            {filteredAssignments.length}
          </strong>{' '}
          of{' '}
          {activeNlm === 'ALL'
            ? distribution.stats.totalAssignedSlos
            : distribution.stats.nlmAssignedCounts[activeNlm]}{' '}
          assigned SLOs across{' '}
          <strong className="text-[var(--ink)]">{filteredRoster.length}</strong>{' '}
          students
        </span>
        <span className="font-mono">Active Seed: {distribution.seed}</span>
      </div>

      {/* Empty Filter State */}
      {filteredAssignments.length === 0 ? (
        <div className="mt-6 p-10 rounded-2xl bg-[var(--paper)] border border-[var(--border)] text-center">
          <p className="font-display text-lg font-bold text-[var(--lsc-blue)] m-0">
            No matching SLO assignments found
          </p>
          <p className="text-sm text-[var(--muted)] mt-1 mb-4">
            Try clearing your search term or switching back to All Chapters / All
            Bloom&apos;s Levels.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveNlm('ALL');
              setChapterFilter('ALL');
              setBloomsFilter('ALL');
              setSearchQuery('');
            }}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[var(--lsc-blue)] text-white text-sm font-bold cursor-pointer"
          >
            Show All 108 Assigned SLOs
          </button>
        </div>
      ) : viewMode === 'roster' ? (
        /* Roster Cards View (27 Anonymized Students, 1 SLO per NLM) */
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRoster.map(({student, items}) => {
            const isSelected = selectedStudentCode === student.code;
            const publishedForStudent = items.filter((it) =>
              Boolean(notebooksById[it.notebookKey])
            ).length;

            return (
              <article
                key={student.code}
                className={`rounded-xl bg-[var(--paper)] border transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'border-2 border-[var(--lsc-blue)] shadow-sm'
                    : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="p-4 border-b border-[var(--border)] flex items-baseline justify-between gap-2 bg-[var(--paper-2)] rounded-t-xl">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[var(--lsc-blue)] m-0">
                      {student.code}{' '}
                      <span className="font-mono text-sm font-bold text-[var(--lsc-red)]">
                        · {student.last4}
                      </span>
                    </h3>
                    <div className="text-xs text-[var(--muted)] mt-0.5 tabular-nums">
                      1 SLO per NLM · {publishedForStudent}/{items.length}{' '}
                      Notebooks published
                    </div>
                  </div>
                </div>

                <ul className="list-none m-0 p-4 divide-y divide-[var(--border)] flex-1">
                  {items.map((assignment) => {
                    const {slo, nlmId, notebookKey} = assignment;
                    const record = notebooksById[notebookKey];
                    return (
                      <li key={slo.id} className="py-2.5 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold text-[var(--muted)]">
                          <span>
                            <span className="text-[var(--lsc-blue)]">{nlmId}</span>{' '}
                            · CH {slo.chapterCode} · SLO {slo.sloNumber}
                          </span>
                          <span className="font-sans font-semibold">
                            {slo.bloomsLevel}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[var(--ink)] mt-0.5 mb-0 leading-snug">
                          {slo.statement}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          {record ? (
                            <a
                              href={record.notebookUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
                            >
                              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Open NotebookLM</span>
                              <ExternalLink
                                className="w-3 h-3"
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenSubmitModal(assignment)}
                              className="no-print inline-flex items-center gap-1 font-bold text-[var(--lsc-red)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Publish Link</span>
                            </button>
                          )}

                          <a
                            href={slo.outcomeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--lsc-blue)] font-semibold hover:underline inline-flex items-center gap-1 shrink-0"
                          >
                            <span>Outcome</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="no-print px-4 py-3 border-t border-[var(--border)] bg-[var(--paper)] rounded-b-xl">
                  <button
                    type="button"
                    onClick={() => handleSelectStudentCard(student.code)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--paper-2)] hover:bg-[var(--lsc-blue)] hover:text-white hover:border-[var(--lsc-blue)] text-xs font-bold text-[var(--lsc-blue)] transition-colors cursor-pointer"
                  >
                    Open Personal Sheet ({student.identifier})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Complete Auditable Assigned SLO Table View */
        <div
          id="all-slos-table"
          className="mt-5 bg-[var(--paper)] border border-[var(--border)] rounded-xl overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[var(--lsc-blue)] text-white text-xs font-mono">
                  <th scope="col" className="py-3.5 px-4 font-bold whitespace-nowrap">
                    NLM
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-bold whitespace-nowrap">
                    Chapter / SLO
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-bold whitespace-nowrap">
                    Assigned Student
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-bold whitespace-nowrap">
                    Bloom&apos;s
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-bold">
                    Student Learning Outcome
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-bold whitespace-nowrap">
                    NotebookLM Link
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredAssignments.map((assignment) => {
                  const {slo, student, nlmId, notebookKey} = assignment;
                  const record = notebooksById[notebookKey];
                  return (
                    <tr
                      key={slo.id}
                      className="hover:bg-[var(--paper-2)] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[var(--lsc-blue)] whitespace-nowrap">
                        {nlmId}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[var(--ink)] whitespace-nowrap tabular-nums">
                        CH {slo.chapterCode} · SLO {slo.sloNumber}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSelectStudentCard(student.code)}
                          className="font-mono text-xs font-bold text-[var(--lsc-red)] hover:underline cursor-pointer bg-transparent border-0 p-0"
                        >
                          {student.code} · {student.last4}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-[var(--muted)] whitespace-nowrap">
                        {slo.bloomsLevel}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[var(--ink)]">
                          {slo.statement}
                        </div>
                        <div className="text-xs text-[var(--muted)] mt-0.5">
                          Ch {slo.chapterNumber}: {slo.chapterTitle} · {slo.topic}{' '}
                          ·{' '}
                          <a
                            href={slo.outcomeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--lsc-blue)] font-semibold hover:underline"
                          >
                            Outcome URL
                          </a>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {record ? (
                          <a
                            href={record.notebookUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                          >
                            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open Notebook</span>
                            <ExternalLink
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenSubmitModal(assignment)}
                            className="no-print inline-flex items-center gap-1 text-xs font-bold text-[var(--lsc-red)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Publish Link</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Optional Expandable Reserve Pool (Remaining 63 Unassigned SLOs out of 171) */}
      <div className="no-print mt-6">
        <button
          type="button"
          aria-expanded={showUnassigned}
          onClick={() => setShowUnassigned((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-bold text-[var(--lsc-blue)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
        >
          {showUnassigned ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
          <span>
            {showUnassigned ? 'Hide' : 'View'} Unassigned Reserve Pool (
            {unassignedForActiveNlm.length} remaining SLOs from the 171-SLO
            course catalog)
          </span>
        </button>

        {showUnassigned && (
          <div className="mt-3 p-4 rounded-xl bg-[var(--paper)] border border-[var(--border)]">
            <p className="text-xs text-[var(--muted)] mt-0 mb-3">
              Because Section 1X01 has 27 students and assigns 1 SLO per student
              per NLM period, the following SLOs are kept in the reserve catalog
              for self-study or extra credit:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {unassignedForActiveNlm.map((slo) => (
                <div
                  key={slo.id}
                  className="p-3 rounded-lg bg-[var(--paper-2)] border border-[var(--border)] text-xs"
                >
                  <div className="font-mono font-bold text-[var(--muted)]">
                    {slo.nlmId} · CH {slo.chapterCode} · SLO {slo.sloNumber} ·{' '}
                    {slo.bloomsLevel}
                  </div>
                  <div className="font-semibold text-[var(--ink)] mt-0.5">
                    {slo.statement}
                  </div>
                  <a
                    href={slo.outcomeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--lsc-blue)] font-semibold hover:underline mt-1"
                  >
                    <span>Study Resource</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
