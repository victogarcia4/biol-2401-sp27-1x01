import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  Printer,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {NLM_ACTIVITIES} from '../data/slos';
import {
  COURSE_INFO,
  SECTIONS,
  SECTION_BY_ID,
  type SectionId,
} from '../data/students';
import type {NotebookRecord} from '../hooks/useNotebookRepository';
import {
  NOTEBOOK_LM_TOOLS,
  buildNotebookPrompt,
  buildNotebookTitle,
  getNotebookKey,
  type DistributionResult,
  type NotebookLmTool,
  type SloAssignment,
} from '../utils/distribution';

interface StudentSpotlightProps {
  distribution: DistributionResult;
  notebooksById: Record<string, NotebookRecord>;
  totalPublishedCount: number;
  activeSection: SectionId;
  onChangeSection: (sectionId: SectionId) => void;
  selectedStudentKey: string | null;
  onSelectStudent: (studentKey: string | null) => void;
  onOpenSubmitModal: (assignment: SloAssignment) => void;
  onAnnounce: (msg: string) => void;
}

export function StudentSpotlight({
  distribution,
  notebooksById,
  totalPublishedCount,
  activeSection,
  onChangeSection,
  selectedStudentKey,
  onSelectStudent,
  onOpenSubmitModal,
  onAnnounce,
}: StudentSpotlightProps) {
  const [lookupInput, setLookupInput] = useState('');
  const [selectedTool, setSelectedTool] = useState<NotebookLmTool>('presentation');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const sectionMeta = SECTION_BY_ID[activeSection];
  const sectionStudents = sectionMeta.students;

  const matchingStudents = useMemo(() => {
    const q = lookupInput.trim().toLowerCase();
    if (!q) return sectionStudents;
    return sectionStudents.filter((s) => {
      const normalized = q.replace(/^student[_\s-]*/i, '');
      return (
        s.code.toLowerCase().includes(q) ||
        s.last4.includes(q) ||
        String(s.index) === normalized
      );
    });
  }, [lookupInput, sectionStudents]);

  const activeAllocation = selectedStudentKey
    ? distribution.byStudentKey[selectedStudentKey] ?? null
    : null;

  const selectedDropdownValue =
    activeAllocation && activeAllocation.student.sectionId === activeSection
      ? activeAllocation.student.key
      : '';

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onAnnounce(`${label} copied to clipboard.`);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2200);
    } catch {
      onAnnounce('Unable to copy automatically. Please select and copy manually.');
    }
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchingStudents.length > 0) {
      const first = matchingStudents[0];
      onSelectStudent(first.key);
      onAnnounce(
        `Showing 4 assigned learning outcomes (1 per NLM period) for Section ${first.sectionId} ${first.identifier}.`
      );
    } else {
      onAnnounce(
        `No student in Section ${activeSection} matched that Student_X code or last 4 digits.`
      );
    }
  };

  const copyAllStudentSlos = () => {
    if (!activeAllocation) return;
    const st = activeAllocation.student;
    const lines = [
      `${COURSE_INFO.courseCode} · Section ${st.sectionId} (${COURSE_INFO.chaptersRange}) — Assigned SLOs (1 per NLM)`,
      `Student Identifier: ${st.identifier}${st.isPlaceholder ? ' [Placeholder Slot]' : ''}`,
      `Distribution Seed: ${distribution.seed}`,
      '',
    ];
    for (const activity of NLM_ACTIVITIES) {
      const slo = activeAllocation.byNlm[activity.id];
      if (!slo) continue;
      const key = getNotebookKey(st.sectionId, activity.id, slo.id);
      const publishedUrl = notebooksById[key]?.notebookUrl;
      lines.push(`${activity.label} (${activity.chaptersLabel}):`);
      lines.push(
        `  - CH${slo.chapterCode}-SLO${slo.sloNumber} [${slo.bloomsLevel}]: ${slo.statement}`
      );
      lines.push(`    Outcome Resource: ${slo.outcomeUrl}`);
      if (publishedUrl) {
        lines.push(`    Published NotebookLM: ${publishedUrl}`);
      }
      lines.push('');
    }
    copyText('copy-all', lines.join('\n'), 'Complete personal SLO summary');
  };

  return (
    <section
      id="find-slos"
      aria-labelledby="hero-title"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12"
    >
      {/* Hero Split + KPI Strip */}
      <div className="bg-[var(--paper)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Hero Narrative & Institutional Identity */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between bg-[var(--lsc-blue)] text-white">
            <div>
              <p className="font-mono text-xs font-bold tracking-wide text-[var(--lsc-tan)] m-0">
                {COURSE_INFO.institution} · {COURSE_INFO.courseCode} · Sections
                1101, 1201, 1501 &amp; 1X01
              </p>
              <h1
                id="hero-title"
                className="font-display text-3xl sm:text-4xl lg:text-[2.55rem] font-extrabold leading-[1.12] tracking-tight text-white mt-3 mb-4"
              >
                NotebookLM SLO Distribution &amp; 4-Section Study Repository
              </h1>
              <p className="text-base text-white/90 max-w-2xl leading-relaxed m-0">
                Across all four BIOL 2401 sections ({COURSE_INFO.chaptersRange}),
                every student is randomly assigned{' '}
                <strong className="text-[var(--lsc-tan)]">
                  1 unique Student Learning Outcome per NLM period
                </strong>{' '}
                (NLM 1–4, 4 total per student) while guaranteeing{' '}
                <strong className="text-[var(--lsc-tan)]">
                  100% coverage of all 171 SLOs
                </strong>
                . Select your section, locate your{' '}
                <strong className="text-[var(--lsc-tan)]">Student_X</strong> +{' '}
                <strong className="text-[var(--lsc-tan)]">
                  last 4 Student ID digits
                </strong>
                , and publish your NotebookLM links to our shared repository.
              </p>
            </div>

            {/* 4-Column Quantitative Coverage Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-white/20">
              <div>
                <div className="font-mono text-2xl font-bold text-[var(--lsc-tan)] tabular-nums">
                  {distribution.stats.uniqueCoveredSlos}/
                  {distribution.stats.totalCatalogSlos}
                </div>
                <div className="text-xs text-white/80 mt-0.5">
                  100% SLO Coverage (Ch 1–12)
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums">
                  4
                </div>
                <div className="text-xs text-white/80 mt-0.5">
                  Sections · {distribution.stats.totalStudents} Students
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums">
                  1 / NLM
                </div>
                <div className="text-xs text-white/80 mt-0.5">
                  4 SLOs / Student ({distribution.stats.totalAssignments} Total)
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[var(--lsc-tan)] tabular-nums">
                  {totalPublishedCount}/{distribution.stats.totalAssignments}
                </div>
                <div className="text-xs text-white/80 mt-0.5">
                  Published Notebooks
                </div>
              </div>
            </div>
          </div>

          {/* Right Interactive Section + Student Lookup Deck */}
          <div className="lg:col-span-5 p-6 sm:p-8 bg-[var(--paper)] flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[var(--border)]">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[var(--lsc-blue)] m-0">
                Find Your 4 Assigned SLOs
              </h2>
              <p className="text-sm text-[var(--muted)] mt-1 mb-4">
                Choose your BIOL 2401 section, then search by{' '}
                <span className="font-mono font-semibold">Student_X</span> or
                the last 4 digits of your Student ID.
              </p>

              {/* Section Selector */}
              <div className="mb-4">
                <span className="block text-xs font-bold text-[var(--ink)] mb-1.5">
                  1. Select Your BIOL 2401 Section
                </span>
                <div
                  className="grid grid-cols-4 gap-1.5"
                  role="tablist"
                  aria-label="Choose BIOL 2401 section"
                >
                  {SECTIONS.map((sec) => {
                    const isActive = activeSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-pressed={isActive}
                        onClick={() => {
                          onChangeSection(sec.id);
                          setLookupInput('');
                          onAnnounce(
                            `Switched lookup to ${sec.label} (${sec.students.length} students).`
                          );
                        }}
                        className={`px-2 py-2 min-h-[42px] rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer tabular-nums ${
                          isActive
                            ? 'lsc-tab-active'
                            : 'bg-[var(--paper-2)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                        }`}
                      >
                        {sec.id}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[var(--muted)] mt-1.5 mb-0">
                  <strong className="text-[var(--ink)]">
                    {sectionMeta.label}:
                  </strong>{' '}
                  {sectionMeta.rosterNote}
                </p>
              </div>

              <form onSubmit={handleLookupSubmit} className="space-y-3" role="search">
                <label
                  htmlFor="student-lookup-input"
                  className="block text-xs font-bold text-[var(--ink)]"
                >
                  2. Student_X or Last 4 Student ID Digits (Sec {activeSection})
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search
                      className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="student-lookup-input"
                      type="search"
                      value={lookupInput}
                      onChange={(e) => setLookupInput(e.target.value)}
                      placeholder={
                        sectionMeta.isPlaceholder
                          ? `e.g. Student_7 or ${activeSection.slice(0, 2)}07`
                          : 'e.g. Student_7 or 4379'
                      }
                      autoComplete="off"
                      className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-[var(--ink)] font-mono text-sm placeholder:font-sans placeholder:text-[var(--muted)]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-[var(--lsc-red)] hover:bg-[var(--lsc-red-deep)] text-white text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    Lookup
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="student-select-dropdown"
                    className="block text-xs font-bold text-[var(--ink)] mb-1.5"
                  >
                    Or select from Section {activeSection} roster
                  </label>
                  <select
                    id="student-select-dropdown"
                    value={selectedDropdownValue}
                    onChange={(e) => {
                      const key = e.target.value || null;
                      onSelectStudent(key);
                      if (key) {
                        const alloc = distribution.byStudentKey[key];
                        if (alloc) {
                          onAnnounce(
                            `Selected Section ${alloc.student.sectionId} ${alloc.student.identifier} with 4 assigned learning outcomes (1 per NLM).`
                          );
                        }
                      }
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-[var(--ink)] font-mono text-sm"
                  >
                    <option value="">
                      Choose Sec {activeSection} Student_X · Last 4 ID...
                    </option>
                    {sectionStudents.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.identifier} (4 SLOs · 1 per NLM)
                      </option>
                    ))}
                  </select>
                </div>
              </form>
            </div>

            {/* Filtered Quick-Pick Matches */}
            <div className="mt-5 pt-4 border-t border-[var(--border)]">
              <div className="flex items-center justify-between text-xs text-[var(--muted)] mb-2">
                <span className="font-semibold">
                  {lookupInput.trim()
                    ? `Sec ${activeSection} matches (${matchingStudents.length})`
                    : `Quick pick · Sec ${activeSection} (${sectionStudents.length} ${
                        sectionMeta.isPlaceholder ? 'placeholder' : 'anonymized'
                      } students)`}
                </span>
                {lookupInput && (
                  <button
                    type="button"
                    onClick={() => setLookupInput('')}
                    className="text-[var(--lsc-blue)] font-semibold hover:underline cursor-pointer"
                  >
                    Clear search
                  </button>
                )}
              </div>

              {matchingStudents.length === 0 ? (
                <p className="text-sm text-[var(--lsc-red)] font-semibold m-0 py-2">
                  No match in Section {activeSection}. Try 1–{sectionStudents.length}{' '}
                  or your last 4 Student ID digits.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {matchingStudents.map((student) => {
                    const isSelected = selectedStudentKey === student.key;
                    return (
                      <button
                        key={student.key}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          onSelectStudent(student.key);
                          onAnnounce(
                            `Showing 4 NLM assignments for Section ${student.sectionId} ${student.identifier}.`
                          );
                        }}
                        className={`px-2 py-2 min-h-[40px] rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer truncate ${
                          isSelected
                            ? 'lsc-tab-active'
                            : 'bg-[var(--paper-2)] text-[var(--ink)] border-[var(--border)] hover:bg-[var(--paper-3)] hover:border-[var(--lsc-blue)]'
                        }`}
                        title={`Section ${student.sectionId} · ${student.code} · Last 4 ID: ${student.last4}`}
                      >
                        {student.code.replace('Student_', 'S')} · {student.last4}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Personal Student 4-NLM Assignment Sheet */}
      {activeAllocation && (
        <div
          aria-live="polite"
          className="animate-rise mt-6 bg-[var(--paper)] border-2 border-[var(--lsc-blue)] rounded-2xl overflow-hidden shadow-sm"
        >
          {/* Student Banner */}
          <div className="px-6 py-5 bg-[var(--paper-2)] border-b border-[var(--border)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--muted)]">
                <UserCheck
                  className="w-4 h-4 text-[var(--lsc-blue)] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Section {activeAllocation.student.sectionId} · Personal
                  Assignment Sheet (1 SLO per NLM)
                </span>
                {activeAllocation.student.isPlaceholder && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--lsc-red)] font-bold">
                      Placeholder Slot (Pending Final D2L Roster)
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono">Seed: {distribution.seed}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--lsc-blue)] mt-1 mb-0">
                Sec {activeAllocation.student.sectionId} ·{' '}
                {activeAllocation.student.code}{' '}
                <span className="font-mono text-xl sm:text-2xl text-[var(--lsc-red)]">
                  · ID ****{activeAllocation.student.last4}
                </span>
              </h2>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 mr-1">
                <label
                  htmlFor="personal-tool-select"
                  className="text-xs font-bold text-[var(--muted)] whitespace-nowrap"
                >
                  Prompt Tool:
                </label>
                <select
                  id="personal-tool-select"
                  value={selectedTool}
                  onChange={(e) =>
                    setSelectedTool(e.target.value as NotebookLmTool)
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-xs font-bold text-[var(--ink)]"
                >
                  {NOTEBOOK_LM_TOOLS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={copyAllStudentSlos}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-3)] text-sm font-bold text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedKey === 'copy-all' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Copied Summary</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy All 4 SLOs</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print Card</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectStudent(null);
                  onAnnounce('Closed personal assignment sheet.');
                }}
                aria-label="Close personal assignment sheet"
                className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-3)] text-[var(--ink)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 2x2 Grid: Exactly 1 Assigned SLO per NLM Period */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {NLM_ACTIVITIES.map((activity) => {
              const slo = activeAllocation.byNlm[activity.id];
              if (!slo) return null;

              const st = activeAllocation.student;
              const notebookKey = getNotebookKey(st.sectionId, activity.id, slo.id);
              const existingRecord = notebooksById[notebookKey] ?? null;
              const assignment: SloAssignment = {
                notebookKey,
                sectionId: st.sectionId,
                slo,
                student: st,
                nlmId: activity.id,
              };

              const titleKey = `title-${notebookKey}`;
              const promptKey = `prompt-${notebookKey}-${selectedTool}`;
              const promptText = buildNotebookPrompt(selectedTool, slo.statement);

              return (
                <article
                  key={activity.id}
                  className="print-break-avoid p-5 rounded-xl bg-[var(--paper-2)] border border-[var(--border)] flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
                      <span className="font-display text-base font-extrabold text-[var(--lsc-blue)]">
                        {activity.shortLabel} · {activity.chaptersLabel}
                      </span>
                      <span className="font-mono text-xs font-bold text-[var(--muted)]">
                        {activity.examLabel}
                      </span>
                    </div>

                    <div className="mt-3 text-xs font-mono font-bold text-[var(--lsc-red)]">
                      CH {slo.chapterCode} · SLO {slo.sloNumber}{' '}
                      <span className="text-[var(--muted)] font-sans font-semibold">
                        · Bloom&apos;s: {slo.bloomsLevel}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-extrabold text-[var(--ink)] mt-1 mb-1 leading-snug">
                      {slo.statement}
                    </h3>

                    <p className="text-xs text-[var(--muted)] m-0">
                      Chapter {slo.chapterNumber}: {slo.chapterTitle} · Topic:{' '}
                      {slo.topic}
                    </p>
                  </div>

                  {/* Repository Link Status & Actions */}
                  <div className="space-y-3 pt-3 border-t border-[var(--border)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {existingRecord ? (
                        <div className="flex flex-wrap items-center gap-2 w-full">
                          <a
                            href={existingRecord.notebookUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold no-underline transition-colors"
                          >
                            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open Published NotebookLM</span>
                            <ExternalLink
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          </a>
                          <button
                            type="button"
                            onClick={() => onOpenSubmitModal(assignment)}
                            className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-3)] text-xs font-bold text-[var(--ink)] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit Link</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenSubmitModal(assignment)}
                          className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[var(--lsc-red)] hover:bg-[var(--lsc-red-deep)] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                          <span>Publish NotebookLM Link to Repository</span>
                        </button>
                      )}
                    </div>

                    <div className="no-print flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            promptKey,
                            promptText,
                            `NotebookLM ${selectedTool} prompt for ${slo.id}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        {copiedKey === promptKey ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Prompt Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy {selectedTool} Prompt</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            titleKey,
                            buildNotebookTitle(slo),
                            `Notebook title for ${slo.id}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-3)] text-xs font-bold text-[var(--ink)] transition-colors cursor-pointer"
                      >
                        {copiedKey === titleKey ? (
                          <>
                            <Check
                              className="w-3.5 h-3.5 text-emerald-700"
                              aria-hidden="true"
                            />
                            <span>Title Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy Name</span>
                          </>
                        )}
                      </button>

                      <a
                        href={slo.outcomeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1.5 min-h-[36px] text-xs font-bold text-[var(--lsc-blue)] hover:underline ml-auto"
                      >
                        <span>Study Resource</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
