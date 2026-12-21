import {
  CheckCircle2,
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
import {
  ALL_STUDENTS,
  SECTIONS,
  SECTION_BY_ID,
  type SectionId,
} from '../data/students';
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
  selectedStudentKey: string | null;
  onSelectStudentFromMatrix: (sectionId: SectionId, studentKey: string) => void;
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
  selectedStudentKey,
  onSelectStudentFromMatrix,
  onOpenSubmitModal,
  onAnnounce,
}: DistributionExplorerProps) {
  const [sectionFilter, setSectionFilter] = useState<'ALL' | SectionId>('1X01');
  const [activeNlm, setActiveNlm] = useState<'ALL' | NlmActivityId>('ALL');
  const [viewMode, setViewMode] = useState<'roster' | 'table' | 'coverage'>(
    'roster'
  );
  const [chapterFilter, setChapterFilter] = useState<string>('ALL');
  const [bloomsFilter, setBloomsFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showControls, setShowControls] = useState(false);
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

  const scopedStudents = useMemo(() => {
    if (sectionFilter === 'ALL') return ALL_STUDENTS;
    return SECTION_BY_ID[sectionFilter].students;
  }, [sectionFilter]);

  const scopedAssignments = useMemo(() => {
    if (sectionFilter === 'ALL') return distribution.assignments;
    return distribution.bySection[sectionFilter].assignments;
  }, [distribution, sectionFilter]);

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedAssignments.filter((entry) => {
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
          entry.sectionId,
          `section ${entry.sectionId}`,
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
  }, [scopedAssignments, activeNlm, chapterFilter, bloomsFilter, searchQuery]);

  const filteredRoster = useMemo(() => {
    const map = new Map<string, typeof filteredAssignments>();
    for (const student of scopedStudents) {
      map.set(student.key, []);
    }
    for (const item of filteredAssignments) {
      map.get(item.student.key)?.push(item);
    }
    return scopedStudents
      .map((student) => ({
        student,
        items: map.get(student.key) ?? [],
      }))
      .filter(
        (group) =>
          group.items.length > 0 ||
          (!searchQuery.trim() &&
            chapterFilter === 'ALL' &&
            bloomsFilter === 'ALL')
      );
  }, [scopedStudents, filteredAssignments, searchQuery, chapterFilter, bloomsFilter]);

  // 171-SLO 100% Coverage Audit Rows (across all 4 sections)
  const filteredCoverageRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SLOS.filter((slo) => {
      if (activeNlm !== 'ALL' && slo.nlmId !== activeNlm) return false;
      if (
        chapterFilter !== 'ALL' &&
        String(slo.chapterNumber) !== chapterFilter
      ) {
        return false;
      }
      if (bloomsFilter !== 'ALL' && slo.bloomsLevel !== bloomsFilter) {
        return false;
      }
      if (q) {
        const holders = distribution.coverageBySloId[slo.id] ?? [];
        const hay = [
          slo.id,
          slo.nlmId,
          slo.chapterTitle,
          slo.topic,
          slo.statement,
          slo.bloomsLevel,
          ...holders.map(
            (h) => `${h.sectionId} ${h.student.code} ${h.student.last4}`
          ),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    }).map((slo) => ({
      slo,
      holders: distribution.coverageBySloId[slo.id] ?? [],
    }));
  }, [distribution, activeNlm, chapterFilter, bloomsFilter, searchQuery]);

  const handleExportCsv = (scope: 'active' | 'all') => {
    const targetList =
      scope === 'all' || sectionFilter === 'ALL'
        ? distribution.assignments
        : distribution.bySection[sectionFilter].assignments;
    const csv = buildAnonymizedCsv(
      targetList,
      distribution.seed,
      notebookLinksMap
    );
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const suffix =
      scope === 'all' || sectionFilter === 'ALL'
        ? 'All4Sections'
        : `Sec${sectionFilter}`;
    link.download = `BIOL2401_${suffix}_SLO_Repository_${distribution.seed}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onAnnounce(
      `Downloaded anonymized CSV for ${
        scope === 'all' || sectionFilter === 'ALL'
          ? 'all 4 sections (444 rows)'
          : `Section ${sectionFilter}`
      }.`
    );
  };

  const handleApplySeed = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customSeedInput.trim();
    if (!cleaned) return;
    onChangeSeed(cleaned);
    onAnnounce(`Applied 4-section distribution seed ${cleaned}.`);
  };

  const handlePublishSeed = async () => {
    setPublishingSeed(true);
    try {
      await onPublishOfficialSeed(seed);
    } finally {
      setPublishingSeed(false);
    }
  };

  const handleSelectStudentCard = (sectionId: SectionId, studentKey: string) => {
    onSelectStudentFromMatrix(sectionId, studentKey);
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
            4-Section Balanced Randomization · 171 / 171 SLOs Covered (Chapters
            1–12)
          </p>
          <h2
            id="distribution-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--lsc-blue)] mt-1 mb-1"
          >
            NLM 1–4 SLO Assignment Matrix ({distribution.stats.totalAssignments}{' '}
            Assignments)
          </h2>
          <p className="text-sm text-[var(--muted)] m-0 max-w-2xl">
            Every student across Sections 1101 (28), 1201 (28), 1501 (28), and
            1X01 (27) receives exactly <strong>1 unique SLO per NLM period</strong>.
            Combined across all 4 sections,{' '}
            <strong>100% of the 171 Chapters 1–12 SLOs</strong> are assigned with
            zero within-section duplicates.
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
            onClick={() => handleExportCsv('all')}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export All 4 Sections CSV</span>
          </button>
        </div>
      </div>

      {/* Collapsible Instructor Randomization & Audit Drawer */}
      {showControls && (
        <div className="no-print mt-5 p-5 rounded-xl bg-[var(--paper)] border border-[var(--border-strong)] animate-rise">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-extrabold text-[var(--lsc-blue)] m-0">
                Reproducible 4-Section Seeded Randomization (100% 171-SLO
                Coverage)
              </h3>
              <p className="text-xs text-[var(--muted)] mt-1 mb-0 max-w-2xl">
                Every student across all 4 sections sees the same official
                distribution (
                <span className="font-mono font-bold">{publishedSeed}</span>).
                Minimum-coverage-first shuffling ensures every one of the 171
                Chapters 1–12 SLOs is assigned across the four sections.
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

              {sectionFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => handleExportCsv('active')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-3)] text-xs font-bold text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Sec {sectionFilter} Only</span>
                </button>
              )}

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
              · {distribution.stats.uniqueCoveredSlos}/171 SLOs (100%)
            </div>
          </form>
        </div>
      )}

      {/* Row 1: Section Selector Bar */}
      <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filter assignment matrix by section"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sectionFilter === 'ALL'}
            aria-pressed={sectionFilter === 'ALL'}
            onClick={() => {
              setSectionFilter('ALL');
              onAnnounce('Showing all 4 sections (111 students, 171/171 SLOs).');
            }}
            className={`px-3.5 py-2 min-h-[42px] rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              sectionFilter === 'ALL'
                ? 'lsc-tab-active'
                : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
            }`}
          >
            All 4 Sections ({distribution.stats.totalStudents})
          </button>

          {SECTIONS.map((sec) => {
            const isActive = sectionFilter === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-pressed={isActive}
                onClick={() => {
                  setSectionFilter(sec.id);
                  onAnnounce(
                    `Filtered matrix to ${sec.label} (${sec.students.length} students).`
                  );
                }}
                className={`px-3.5 py-2 min-h-[42px] rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  isActive
                    ? 'lsc-tab-active'
                    : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                }`}
              >
                Sec {sec.id} ({sec.students.length}
                {sec.isPlaceholder ? ' · Placeholder' : ' · Live'})
              </button>
            );
          })}
        </div>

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
          <button
            type="button"
            aria-pressed={viewMode === 'coverage'}
            onClick={() => setViewMode('coverage')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] text-xs font-bold border-l border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'coverage'
                ? 'lsc-tab-active'
                : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-2)]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>171-SLO Coverage</span>
          </button>
        </div>
      </div>

      {/* Row 2: NLM Activity Segmented Tabs */}
      <div
        className="no-print mt-3 flex flex-wrap items-center gap-2"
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
            onAnnounce('Showing all NLM periods (Chapters 1–12).');
          }}
          className={`px-3.5 py-2 min-h-[42px] rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            activeNlm === 'ALL'
              ? 'lsc-tab-active'
              : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
          }`}
        >
          All 4 NLMs (171/171 SLOs)
        </button>

        {NLM_ACTIVITIES.map((act) => {
          const isActive = activeNlm === act.id;
          const covered = distribution.stats.nlmCoveredCounts[act.id];
          const catalog = distribution.stats.nlmCatalogCounts[act.id];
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
                  `Showing ${act.label} (${act.chaptersLabel}): ${covered} of ${catalog} SLOs covered across 4 sections.`
                );
              }}
              className={`px-3.5 py-2 min-h-[42px] rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                isActive
                  ? 'lsc-tab-active'
                  : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
              }`}
            >
              {act.shortLabel} · {act.chaptersLabel} ({covered}/{catalog})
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
            {distribution.stats.nlmCoveredCounts[activeNlmMeta.id]}/
            {distribution.stats.nlmCatalogCounts[activeNlmMeta.id]} SLOs Covered
            (100%)
          </span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="no-print mt-4 p-4 rounded-xl bg-[var(--paper)] border border-[var(--border)] flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <label htmlFor="matrix-search" className="sr-only">
            Search by section, Student_X, last 4 digits, chapter, topic, or SLO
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
            placeholder="Filter by section, Student_X, last 4 ID, topic, or SLO wording..."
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
            <option value="ALL">All Chapters (1–12)</option>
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
        </div>
      </div>

      {/* Live Result Summary */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)] font-semibold tabular-nums">
        {viewMode === 'coverage' ? (
          <span>
            Showing{' '}
            <strong className="text-[var(--ink)]">
              {filteredCoverageRows.length}
            </strong>{' '}
            of 171 unique BIOL 2401 SLOs (100% covered across Sections 1101,
            1201, 1501 &amp; 1X01)
          </span>
        ) : (
          <span>
            Showing{' '}
            <strong className="text-[var(--ink)]">
              {filteredAssignments.length}
            </strong>{' '}
            assignments across{' '}
            <strong className="text-[var(--ink)]">
              {filteredRoster.length}
            </strong>{' '}
            students ({sectionFilter === 'ALL' ? 'All 4 Sections' : `Section ${sectionFilter}`})
          </span>
        )}
        <span className="font-mono">Active Seed: {distribution.seed}</span>
      </div>

      {/* Content Views */}
      {viewMode === 'coverage' ? (
        /* 171-SLO 100% Coverage Audit View */
        filteredCoverageRows.length === 0 ? (
          <div className="mt-6 p-10 rounded-2xl bg-[var(--paper)] border border-[var(--border)] text-center">
            <p className="font-display text-lg font-bold text-[var(--lsc-blue)] m-0">
              No matching SLOs found
            </p>
          </div>
        ) : (
          <div className="mt-5 bg-[var(--paper)] border border-[var(--border)] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[var(--lsc-blue)] text-white text-xs font-mono">
                    <th scope="col" className="py-3.5 px-4 font-bold whitespace-nowrap">
                      NLM / SLO
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-bold whitespace-nowrap">
                      Bloom&apos;s
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-bold">
                      Student Learning Outcome (Chapters 1–12)
                    </th>
                    <th scope="col" className="py-3.5 px-4 font-bold whitespace-nowrap">
                      Assigned Across Sections (100% Covered)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredCoverageRows.map(({slo, holders}) => (
                    <tr
                      key={slo.id}
                      className="hover:bg-[var(--paper-2)] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs whitespace-nowrap tabular-nums">
                        <div className="font-bold text-[var(--lsc-blue)]">
                          {slo.nlmId}
                        </div>
                        <div className="text-[var(--ink)]">
                          CH {slo.chapterCode} · SLO {slo.sloNumber}
                        </div>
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
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1.5">
                          {holders.map((h) => {
                            const rec = notebooksById[h.notebookKey];
                            return (
                              <div
                                key={h.notebookKey}
                                className="flex items-center justify-between gap-3 text-xs font-mono whitespace-nowrap"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSelectStudentCard(
                                      h.sectionId,
                                      h.student.key
                                    )
                                  }
                                  className="font-bold text-[var(--lsc-red)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                                >
                                  Sec {h.sectionId} · {h.student.code} ·{' '}
                                  {h.student.last4}
                                </button>
                                {rec ? (
                                  <a
                                    href={rec.notebookUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-sans font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
                                  >
                                    <Link2
                                      className="w-3 h-3"
                                      aria-hidden="true"
                                    />
                                    <span>Notebook</span>
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onOpenSubmitModal(h)}
                                    className="no-print font-sans font-bold text-[var(--lsc-blue)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                                  >
                                    + Publish
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredAssignments.length === 0 ? (
        <div className="mt-6 p-10 rounded-2xl bg-[var(--paper)] border border-[var(--border)] text-center">
          <p className="font-display text-lg font-bold text-[var(--lsc-blue)] m-0">
            No matching SLO assignments found
          </p>
          <p className="text-sm text-[var(--muted)] mt-1 mb-4">
            Try clearing your search term or switching back to All 4 Sections /
            All Chapters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSectionFilter('ALL');
              setActiveNlm('ALL');
              setChapterFilter('ALL');
              setBloomsFilter('ALL');
              setSearchQuery('');
            }}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[var(--lsc-blue)] text-white text-sm font-bold cursor-pointer"
          >
            Show All {distribution.stats.totalAssignments} Assignments
          </button>
        </div>
      ) : viewMode === 'roster' ? (
        /* Roster Cards View (1 SLO per NLM per Student) */
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRoster.map(({student, items}) => {
            const isSelected = selectedStudentKey === student.key;
            const publishedForStudent = items.filter((it) =>
              Boolean(notebooksById[it.notebookKey])
            ).length;

            return (
              <article
                key={student.key}
                className={`rounded-xl bg-[var(--paper)] border transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'border-2 border-[var(--lsc-blue)] shadow-sm'
                    : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="p-4 border-b border-[var(--border)] flex items-baseline justify-between gap-2 bg-[var(--paper-2)] rounded-t-xl">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[var(--lsc-blue)] m-0">
                      Sec {student.sectionId} · {student.code}{' '}
                      <span className="font-mono text-sm font-bold text-[var(--lsc-red)]">
                        · {student.last4}
                      </span>
                    </h3>
                    <div className="text-xs text-[var(--muted)] mt-0.5 tabular-nums">
                      {student.isPlaceholder ? 'Placeholder slot · ' : ''}
                      1 SLO/NLM · {publishedForStudent}/{items.length} published
                    </div>
                  </div>
                </div>

                <ul className="list-none m-0 p-4 divide-y divide-[var(--border)] flex-1">
                  {items.map((assignment) => {
                    const {slo, nlmId, notebookKey} = assignment;
                    const record = notebooksById[notebookKey];
                    return (
                      <li
                        key={notebookKey}
                        className="py-2.5 first:pt-0 last:pb-0"
                      >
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
                    onClick={() =>
                      handleSelectStudentCard(student.sectionId, student.key)
                    }
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--paper-2)] hover:bg-[var(--lsc-blue)] hover:text-white hover:border-[var(--lsc-blue)] text-xs font-bold text-[var(--lsc-blue)] transition-colors cursor-pointer"
                  >
                    Open Personal Sheet (Sec {student.sectionId} ·{' '}
                    {student.identifier})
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
                    Section / NLM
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
                  const {sectionId, slo, student, nlmId, notebookKey} =
                    assignment;
                  const record = notebooksById[notebookKey];
                  return (
                    <tr
                      key={notebookKey}
                      className="hover:bg-[var(--paper-2)] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[var(--lsc-blue)] whitespace-nowrap">
                        Sec {sectionId} · {nlmId}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[var(--ink)] whitespace-nowrap tabular-nums">
                        CH {slo.chapterCode} · SLO {slo.sloNumber}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectStudentCard(sectionId, student.key)
                          }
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
    </section>
  );
}
