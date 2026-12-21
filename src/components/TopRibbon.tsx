import {Pause, Play} from 'lucide-react';
import {useState} from 'react';

interface TopRibbonProps {
  reducedMotion: boolean;
}

const RIBBON_ITEMS = [
  'BIOL 2401 · Section 1X01 (8W4)',
  '1 Assigned SLO per Student per NLM Period (4 Total)',
  'NLM 1: Ch 1–3 (27 Assigned)',
  'NLM 2: Ch 4–6 (27 Assigned)',
  'NLM 3: Ch 7–9 (27 Assigned)',
  'NLM 4: Ch 10–12 (27 Assigned)',
  'Shared Class NotebookLM Study Repository',
  'Privacy Protected: Student_X + Last 4 ID Digits Only',
  'Lone Star College–North Harris',
];

export function TopRibbon({reducedMotion}: TopRibbonProps) {
  const [manualPause, setManualPause] = useState(false);
  const isPaused = reducedMotion || manualPause;

  return (
    <div
      className="no-print relative flex items-center bg-[var(--lsc-red)] text-white border-b border-black/15"
      role="region"
      aria-label="Course announcements ribbon"
    >
      <div className="flex-1 overflow-hidden">
        <div
          className="ribbon-track"
          data-paused={String(isPaused)}
          aria-live="off"
        >
          {[0, 1].map((copyIndex) => (
            <div
              key={copyIndex}
              className="flex shrink-0 items-center"
              aria-hidden={copyIndex === 1}
            >
              {RIBBON_ITEMS.map((item, idx) => (
                <span key={`${copyIndex}-${idx}`} className="ribbon-item">
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {!reducedMotion && (
        <button
          type="button"
          onClick={() => setManualPause((p) => !p)}
          aria-pressed={manualPause}
          aria-label={
            manualPause
              ? 'Resume scrolling course ribbon'
              : 'Pause scrolling course ribbon'
          }
          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] bg-[var(--lsc-red-deep)] hover:bg-black/25 text-white text-xs font-mono font-semibold border-l border-white/20 transition-colors cursor-pointer whitespace-nowrap"
        >
          {manualPause ? (
            <>
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Play</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Pause</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

interface SectionRibbonProps {
  items: string[];
  reducedMotion: boolean;
  label: string;
}

export function SectionRibbon({
  items,
  reducedMotion,
  label,
}: SectionRibbonProps) {
  return (
    <div
      className="no-print overflow-hidden bg-[var(--lsc-blue)] text-white border-y border-white/15"
      role="region"
      aria-label={label}
    >
      <div
        className="ribbon-track-secondary"
        data-paused={String(reducedMotion)}
      >
        {[0, 1].map((copyIndex) => (
          <div
            key={copyIndex}
            className="flex shrink-0 items-center"
            aria-hidden={copyIndex === 1}
          >
            {items.map((item, idx) => (
              <span key={`${copyIndex}-${idx}`} className="ribbon-item">
                {item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
