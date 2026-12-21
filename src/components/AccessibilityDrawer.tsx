import {Accessibility, RotateCcw, X} from 'lucide-react';
import {useEffect, useRef} from 'react';
import type {
  AccessibilityPrefs,
  FontScale,
  LetterSpacingMode,
  LineSpacingMode,
} from '../hooks/useAccessibility';

interface AccessibilityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  prefs: AccessibilityPrefs;
  updatePref: <K extends keyof AccessibilityPrefs>(
    key: K,
    value: AccessibilityPrefs[K],
    announcement?: string
  ) => void;
  resetPrefs: () => void;
  isModified: boolean;
  effectiveReducedMotion: boolean;
}

const FONT_SCALES: {value: FontScale; label: string}[] = [
  {value: 100, label: '100%'},
  {value: 115, label: '115%'},
  {value: 130, label: '130%'},
  {value: 150, label: '150%'},
];

const LETTER_SPACINGS: {value: LetterSpacingMode; label: string}[] = [
  {value: 'normal', label: 'Normal'},
  {value: 'wide', label: 'Wide'},
  {value: 'extra', label: 'Extra wide'},
];

const LINE_SPACINGS: {value: LineSpacingMode; label: string}[] = [
  {value: 'normal', label: 'Standard (1.6×)'},
  {value: 'relaxed', label: 'Relaxed (1.85×)'},
];

export function AccessibilityDrawer({
  isOpen,
  onClose,
  onOpen,
  prefs,
  updatePref,
  resetPrefs,
  isModified,
  effectiveReducedMotion,
}: AccessibilityDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      // Focus close button on open for immediate keyboard navigation
      requestAnimationFrame(() => closeButtonRef.current?.focus());
    } else if (previousFocusRef.current?.isConnected) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Discreet Floating ADA Accessibility Launcher (Matches dr-garcia-biol2401-resources.netlify.app) */}
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="lsc-a11y-drawer"
        aria-keyshortcuts="Alt+A"
        className="no-print fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-sm font-bold border-2 border-white shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
      >
        <Accessibility className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">ADA Accessibility</span>
        <span className="sr-only sm:hidden">Open ADA Accessibility panel</span>
      </button>

      {/* Slide-Over Accessible Modal Drawer */}
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-[#0f1d2b]/60 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div
            id="lsc-a11y-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lsc-a11y-title"
            aria-describedby="lsc-a11y-hint"
            className="w-full max-w-[30rem] h-full bg-[var(--paper)] text-[var(--ink)] border-l-2 border-[var(--border-strong)] shadow-2xl overflow-y-auto flex flex-col"
          >
            {/* Drawer Header */}
            <div className="bg-[var(--lsc-blue)] text-white px-5 py-4 flex items-start justify-between gap-4 border-b-4 border-[var(--lsc-tan)]">
              <div>
                <h2
                  id="lsc-a11y-title"
                  className="font-display text-xl font-extrabold text-white m-0"
                >
                  Accessibility &amp; ADA Support
                </h2>
                <p id="lsc-a11y-hint" className="text-sm text-white/90 mt-1 mb-0">
                  Customize reading comfort. Keyboard shortcut:{' '}
                  <kbd className="font-mono font-bold px-1.5 py-0.5 rounded bg-white/15">
                    Alt + A
                  </kbd>
                </p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close accessibility panel"
                className="min-w-[44px] min-h-[44px] grid place-items-center rounded-lg border border-white/60 text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Controls Body */}
            <div className="p-5 flex flex-col gap-6 flex-1">
              {/* Text Size */}
              <fieldset className="border-0 p-0 m-0">
                <legend className="text-sm font-bold text-[var(--lsc-blue)] mb-2.5">
                  Text size
                </legend>
                <div className="grid grid-cols-4 gap-2">
                  {FONT_SCALES.map(({value, label}) => {
                    const active = prefs.fontScale === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updatePref('fontScale', value, `Text size set to ${label}.`)
                        }
                        className={`min-h-[44px] px-2 py-2 rounded-lg text-sm font-bold border transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'lsc-tab-active'
                            : 'bg-[var(--paper-2)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Letter & Word Separation */}
              <fieldset className="border-0 p-0 m-0">
                <legend className="text-sm font-bold text-[var(--lsc-blue)] mb-2.5">
                  Letter &amp; word separation
                </legend>
                <div className="grid grid-cols-3 gap-2">
                  {LETTER_SPACINGS.map(({value, label}) => {
                    const active = prefs.letterSpacing === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updatePref(
                            'letterSpacing',
                            value,
                            `Letter and word spacing set to ${label}.`
                          )
                        }
                        className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'lsc-tab-active'
                            : 'bg-[var(--paper-2)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Line Spacing */}
              <fieldset className="border-0 p-0 m-0">
                <legend className="text-sm font-bold text-[var(--lsc-blue)] mb-2.5">
                  Line spacing
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {LINE_SPACINGS.map(({value, label}) => {
                    const active = prefs.lineSpacing === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updatePref(
                            'lineSpacing',
                            value,
                            `Line spacing set to ${label}.`
                          )
                        }
                        className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'lsc-tab-active'
                            : 'bg-[var(--paper-2)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Toggle Switches */}
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.readableFont}
                  onClick={() =>
                    updatePref(
                      'readableFont',
                      !prefs.readableFont,
                      `Hyperlegible reading font ${!prefs.readableFont ? 'enabled' : 'disabled'}.`
                    )
                  }
                  className={`flex items-center justify-between gap-4 text-left px-4 py-3 min-h-[54px] rounded-xl border transition-colors cursor-pointer ${
                    prefs.readableFont
                      ? 'bg-[var(--paper-3)] border-2 border-[var(--lsc-blue)]'
                      : 'bg-[var(--paper-2)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                  }`}
                >
                  <div>
                    <strong className="block text-sm font-bold text-[var(--ink)]">
                      Hyperlegible reading font
                    </strong>
                    <span className="block text-xs text-[var(--muted)] mt-0.5">
                      Switches text to Atkinson Hyperlegible for easier letter recognition
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-1 rounded border border-current shrink-0">
                    {prefs.readableFont ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.highContrast}
                  onClick={() =>
                    updatePref(
                      'highContrast',
                      !prefs.highContrast,
                      `High contrast mode ${!prefs.highContrast ? 'enabled' : 'disabled'}.`
                    )
                  }
                  className={`flex items-center justify-between gap-4 text-left px-4 py-3 min-h-[54px] rounded-xl border transition-colors cursor-pointer ${
                    prefs.highContrast
                      ? 'bg-[var(--paper-3)] border-2 border-[var(--lsc-blue)]'
                      : 'bg-[var(--paper-2)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                  }`}
                >
                  <div>
                    <strong className="block text-sm font-bold text-[var(--ink)]">
                      High contrast
                    </strong>
                    <span className="block text-xs text-[var(--muted)] mt-0.5">
                      Pure black text on white surfaces with bold control outlines
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-1 rounded border border-current shrink-0">
                    {prefs.highContrast ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.highlightLinks}
                  onClick={() =>
                    updatePref(
                      'highlightLinks',
                      !prefs.highlightLinks,
                      `Highlight links and focus ${!prefs.highlightLinks ? 'enabled' : 'disabled'}.`
                    )
                  }
                  className={`flex items-center justify-between gap-4 text-left px-4 py-3 min-h-[54px] rounded-xl border transition-colors cursor-pointer ${
                    prefs.highlightLinks
                      ? 'bg-[var(--paper-3)] border-2 border-[var(--lsc-blue)]'
                      : 'bg-[var(--paper-2)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                  }`}
                >
                  <div>
                    <strong className="block text-sm font-bold text-[var(--ink)]">
                      Highlight links &amp; focus
                    </strong>
                    <span className="block text-xs text-[var(--muted)] mt-0.5">
                      Emphasizes all clickable links and enlarges keyboard focus outlines
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-1 rounded border border-current shrink-0">
                    {prefs.highlightLinks ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={effectiveReducedMotion}
                  onClick={() =>
                    updatePref(
                      'reduceMotion',
                      !prefs.reduceMotion,
                      `Reduce motion ${!prefs.reduceMotion ? 'enabled' : 'disabled'}.`
                    )
                  }
                  className={`flex items-center justify-between gap-4 text-left px-4 py-3 min-h-[54px] rounded-xl border transition-colors cursor-pointer ${
                    effectiveReducedMotion
                      ? 'bg-[var(--paper-3)] border-2 border-[var(--lsc-blue)]'
                      : 'bg-[var(--paper-2)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                  }`}
                >
                  <div>
                    <strong className="block text-sm font-bold text-[var(--ink)]">
                      Reduce motion
                    </strong>
                    <span className="block text-xs text-[var(--muted)] mt-0.5">
                      Pauses scrolling ribbons and disables animations and transitions
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-1 rounded border border-current shrink-0">
                    {effectiveReducedMotion ? 'On' : 'Off'}
                  </span>
                </button>
              </div>

              {/* Reset Button */}
              <button
                type="button"
                onClick={resetPrefs}
                disabled={!isModified}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-2)] text-sm font-bold text-[var(--ink)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset preferences</span>
              </button>

              {/* WCAG 2.2 AA & LSC ADA Statement */}
              <section
                aria-labelledby="lsc-drawer-statement-title"
                className="p-4 rounded-xl bg-[var(--paper-2)] border border-[var(--border)] text-sm text-[var(--ink)]"
              >
                <h3
                  id="lsc-drawer-statement-title"
                  className="font-display text-base font-bold text-[var(--lsc-blue)] m-0"
                >
                  Accessibility &amp; ADA Statement
                </h3>
                <p className="mt-2 mb-0 text-[var(--muted)] leading-relaxed">
                  This teaching resource is designed to support equitable access,
                  targeting WCAG 2.2 Level AA compliance. These controls adjust text
                  size, spacing, typography, contrast, link emphasis, and motion.
                  Browser zoom, keyboard navigation, and screen readers are fully
                  supported.
                </p>
                <p className="mt-2.5 mb-0 text-[var(--muted)] leading-relaxed">
                  If you encounter a barrier or need an alternative format, notify
                  your instructor and identify the affected section. For formal
                  accommodations under the ADA or Section 504, contact{' '}
                  <a
                    href="https://www.lonestar.edu/accessibility-services-resources.htm"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--lsc-blue)] underline font-semibold"
                  >
                    Lone Star College Accessibility Services and Resources
                  </a>
                  . These preferences do not replace approved academic accommodations.
                </p>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
