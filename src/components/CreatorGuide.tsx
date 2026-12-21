import {Check, CheckSquare, Copy, Square} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {SLOS} from '../data/slos';
import {
  NOTEBOOK_LM_TOOLS,
  buildNotebookPrompt,
  type DistributionResult,
  type NotebookLmTool,
} from '../utils/distribution';

interface CreatorGuideProps {
  distribution: DistributionResult;
  selectedStudentKey: string | null;
  onAnnounce: (msg: string) => void;
}

const CHECKLIST_STORAGE_KEY = 'biol2401-4sec-nlm-steps-v1';

interface GuideStep {
  step: number;
  phase: 1 | 2 | 3;
  title: string;
  detail: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    step: 1,
    phase: 1,
    title: 'Find Your LO',
    detail:
      'Locate your assigned Student Learning Outcome (SLO for Lecture Exam 1, 2, 3, or 4) using your Student_X code and last 4 Student ID digits above.',
  },
  {
    step: 2,
    phase: 1,
    title: 'Create & Rename NotebookLM',
    detail:
      'Create a new NotebookLM project and rename it directly with your specific SLO. Use the one-click Copy Notebook Name button from your personal sheet.',
  },
  {
    step: 3,
    phase: 2,
    title: 'Upload Course Materials',
    detail:
      'Upload files from "BIOL 240X material" that match your assigned SLO.',
  },
  {
    step: 4,
    phase: 2,
    title: 'Add 2–3 Reliable YouTube Video Links',
    detail:
      'Add 2–3 public reliable YouTube video links — strictly from Khan Academy, Amoeba Sisters, or Crash Course.',
  },
  {
    step: 5,
    phase: 2,
    title: 'Select Each Studio Tool',
    detail:
      'Prepare your custom prompt for each of the five required tools: Presentation, Flashcards, Video, Audio, and Infographic.',
  },
  {
    step: 6,
    phase: 2,
    title: 'Paste the Exact AI Prompt',
    detail:
      'Paste the standardized prompt below into NotebookLM for each tool so every deliverable stays focused strictly on your SLO.',
  },
  {
    step: 7,
    phase: 3,
    title: 'Generate the "Shorter Version"',
    detail:
      'Select the "shorter version" to generate your presentation, flashcards, audio podcast, infographic, and short video strictly focused on your SLO.',
  },
  {
    step: 8,
    phase: 3,
    title: 'Share Public Link',
    detail:
      'Set your NotebookLM sharing permissions and copy your public link for submission.',
  },
  {
    step: 9,
    phase: 3,
    title: 'Upload to Dropbox',
    detail:
      'Submit your public NotebookLM link and deliverables to the course Dropbox before the activity deadline.',
  },
];

export function CreatorGuide({
  distribution,
  selectedStudentKey,
  onAnnounce,
}: CreatorGuideProps) {
  const [completedSteps, setCompletedSteps] = useState<number[]>(() => {
    try {
      const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [promptTool, setPromptTool] = useState<NotebookLmTool>('presentation');
  const [selectedSloId, setSelectedSloId] = useState<string>(SLOS[0].id);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const selectedAlloc = selectedStudentKey
    ? distribution.byStudentKey[selectedStudentKey] ?? null
    : null;

  const studentSlos = useMemo(() => {
    if (!selectedAlloc) return SLOS;
    return selectedAlloc.all;
  }, [selectedAlloc]);

  // Keep selected SLO synced when user switches selected student
  useEffect(() => {
    if (studentSlos.length > 0 && !studentSlos.some((s) => s.id === selectedSloId)) {
      setSelectedSloId(studentSlos[0].id);
    }
  }, [studentSlos, selectedSloId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CHECKLIST_STORAGE_KEY,
        JSON.stringify(completedSteps)
      );
    } catch {
      // Ignore storage errors
    }
  }, [completedSteps]);

  const activeSlo =
    studentSlos.find((s) => s.id === selectedSloId) ?? studentSlos[0] ?? SLOS[0];

  const livePrompt = buildNotebookPrompt(promptTool, activeSlo.statement);

  const toggleStep = (stepNumber: number) => {
    setCompletedSteps((prev) => {
      const exists = prev.includes(stepNumber);
      const next = exists
        ? prev.filter((n) => n !== stepNumber)
        : [...prev, stepNumber].sort((a, b) => a - b);
      onAnnounce(
        `Step ${stepNumber} marked as ${exists ? 'incomplete' : 'complete'}. ${next.length} of 9 steps completed.`
      );
      return next;
    });
  };

  const copyLivePrompt = async () => {
    try {
      await navigator.clipboard.writeText(livePrompt);
      setCopiedPrompt(true);
      onAnnounce(`NotebookLM ${promptTool} prompt copied to clipboard.`);
      window.setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {
      onAnnounce('Could not copy automatically. Please copy the prompt text manually.');
    }
  };

  const phases: {phase: 1 | 2 | 3; heading: string; subtitle: string}[] = [
    {
      phase: 1,
      heading: '01. Phase 1: The Setup',
      subtitle: 'Locate your assigned outcome and name your NotebookLM workspace.',
    },
    {
      phase: 2,
      heading: '02. Phase 2: Add Sources & Script',
      subtitle:
        'Attach BIOL 240X course files, vetted YouTube sources, and your exact tool prompts.',
    },
    {
      phase: 3,
      heading: '03. Phase 3: Generate & Submit',
      subtitle:
        'Produce all five shorter-version study tools, publish your link, and upload to Dropbox.',
    },
  ];

  return (
    <section
      id="creator-guide"
      aria-labelledby="guide-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="font-mono text-xs font-bold text-[var(--lsc-red)] m-0">
            Assignment Instructions · 3 Phases · 9 Steps
          </p>
          <h2
            id="guide-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--lsc-blue)] mt-1 mb-1"
          >
            NotebookLM Creator Guide
          </h2>
          <p className="text-sm text-[var(--muted)] m-0 max-w-2xl">
            Turn your assigned Student Learning Outcomes into a Presentation,
            Flashcards, Audio Podcast, Infographic, and Short Video. Check off
            steps as you progress — your checklist saves locally on this device.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-sm font-mono font-bold text-[var(--lsc-blue)] tabular-nums">
            Progress: {completedSteps.length} / 9 Steps
          </div>
          {completedSteps.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setCompletedSteps([]);
                onAnnounce('Checklist progress cleared.');
              }}
              className="text-xs font-bold text-[var(--lsc-red)] hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Three-Phase Step Roadmap */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {phases.map(({phase, heading, subtitle}) => {
          const phaseSteps = GUIDE_STEPS.filter((s) => s.phase === phase);
          return (
            <div
              key={phase}
              className="bg-[var(--paper)] border border-[var(--border)] rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <h3 className="font-display text-lg font-extrabold text-[var(--lsc-blue)] m-0">
                  {heading}
                </h3>
                <p className="text-xs text-[var(--muted)] mt-1 mb-5">
                  {subtitle}
                </p>

                <ol className="list-none m-0 p-0 space-y-4">
                  {phaseSteps.map((item) => {
                    const checked = completedSteps.includes(item.step);
                    return (
                      <li
                        key={item.step}
                        className="pt-3 first:pt-0 border-t first:border-t-0 border-[var(--border)]"
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggleStep(item.step)}
                          className="w-full text-left flex items-start gap-3 bg-transparent border-0 p-1 -m-1 rounded-lg hover:bg-[var(--paper-2)] transition-colors cursor-pointer"
                        >
                          {checked ? (
                            <CheckSquare
                              className="w-5 h-5 text-[var(--lsc-blue)] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Square
                              className="w-5 h-5 text-[var(--border-strong)] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <div className="text-xs font-mono font-bold text-[var(--lsc-red)]">
                              Step {item.step}
                            </div>
                            <div
                              className={`text-sm font-bold text-[var(--ink)] mt-0.5 ${
                                checked ? 'line-through opacity-70' : ''
                              }`}
                            >
                              {item.title}
                            </div>
                            <p className="text-xs text-[var(--muted)] mt-1 mb-0 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive NotebookLM Prompt Customizer (Steps 5 & 6) */}
      <div className="mt-6 bg-[var(--paper)] border border-[var(--border-strong)] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[var(--border)]">
          <div>
            <p className="font-mono text-xs font-bold text-[var(--lsc-red)] m-0">
              Steps 5 &amp; 6 · Customize the AI Prompt for Each Tool
            </p>
            <h3 className="font-display text-xl font-extrabold text-[var(--lsc-blue)] mt-1 mb-0">
              Interactive NotebookLM Prompt Builder
            </h3>
          </div>
          <p className="text-xs text-[var(--muted)] m-0">
            {selectedAlloc
              ? `Filtered to Section ${selectedAlloc.student.sectionId} · ${selectedAlloc.student.identifier}'s 4 assigned SLOs`
              : 'Select your Section & Student_X above to load only your 4 personal SLOs, or pick any of the 171 SLOs below.'}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-7">
            <label
              htmlFor="guide-slo-selector"
              className="block text-xs font-bold text-[var(--ink)] mb-1.5"
            >
              Choose Student Learning Outcome
            </label>
            <select
              id="guide-slo-selector"
              value={activeSlo.id}
              onChange={(e) => setSelectedSloId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            >
              {studentSlos.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.nlmId} · CH{s.chapterCode}-SLO{s.sloNumber}] {s.statement}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-5">
            <span className="block text-xs font-bold text-[var(--ink)] mb-1.5">
              Choose Deliverable Tool
            </span>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Choose NotebookLM tool"
            >
              {NOTEBOOK_LM_TOOLS.map((tool) => {
                const active = promptTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPromptTool(tool.id)}
                    className={`px-3 py-2 min-h-[42px] rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'lsc-tab-active'
                        : 'bg-[var(--paper-2)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                    }`}
                  >
                    {tool.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ready-to-Paste Prompt Output */}
        <div className="mt-5 p-4 sm:p-5 rounded-xl bg-[var(--paper-2)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <code className="text-sm sm:text-base font-mono font-semibold text-[var(--lsc-blue)] leading-relaxed break-words">
            &ldquo;{livePrompt}&rdquo;
          </code>
          <button
            type="button"
            onClick={copyLivePrompt}
            className="no-print inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[var(--lsc-red)] hover:bg-[var(--lsc-red-deep)] text-white text-sm font-bold shrink-0 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedPrompt ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copied Prompt</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy Prompt</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-[var(--muted)] mt-3 mb-0">
          Reminder: Always choose the <strong>shorter version</strong> in Step 7,
          include only reliable public YouTube sources (Khan Academy, Amoeba
          Sisters, or Crash Course), share your public NotebookLM link, and upload
          to Dropbox.
        </p>
      </div>
    </section>
  );
}
