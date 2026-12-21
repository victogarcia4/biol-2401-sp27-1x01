import {Accessibility} from 'lucide-react';

interface HeaderProps {
  onOpenAccessibility: () => void;
  a11yOpen: boolean;
  a11yModified: boolean;
}

export function Header({
  onOpenAccessibility,
  a11yOpen,
  a11yModified,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 bg-[var(--paper)]/95 backdrop-blur-sm border-b border-[var(--border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-8">
        {/* Zone 1: Official Lone Star College–North Harris Logo Lockup */}
        <a
          href="#main-content"
          aria-label="Lone Star College–North Harris BIOL 2401 4-Section Portal home"
          className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 no-underline hover:opacity-95 transition-opacity"
        >
          <span className="inline-flex items-center bg-[#163667] rounded-md px-2 py-1 shrink-0">
            <img
              src="/assets/aistudio/lsc-north-harris_855c2d3a.png"
              alt="Lone Star College–North Harris"
              width={116}
              height={46}
              referrerPolicy="no-referrer"
              className="h-9 sm:h-10 w-auto object-contain block"
            />
          </span>
          <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-[var(--lsc-blue)]">
            BIOL 2401 · 4 Sections
          </span>
        </a>

        {/* Zone 2: 4 Concise Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-semibold text-[var(--ink)]"
        >
          <a
            href="#find-slos"
            className="whitespace-nowrap shrink-0 py-1 hover:text-[var(--lsc-blue)] hover:underline underline-offset-4 transition-colors"
          >
            My SLOs
          </a>
          <a
            href="#notebook-repository"
            className="whitespace-nowrap shrink-0 py-1 hover:text-[var(--lsc-blue)] hover:underline underline-offset-4 transition-colors"
          >
            Repository
          </a>
          <a
            href="#nlm-distribution"
            className="whitespace-nowrap shrink-0 py-1 hover:text-[var(--lsc-blue)] hover:underline underline-offset-4 transition-colors"
          >
            Distribution
          </a>
          <a
            href="#creator-guide"
            className="whitespace-nowrap shrink-0 py-1 hover:text-[var(--lsc-blue)] hover:underline underline-offset-4 transition-colors"
          >
            Creator Guide
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAccessibility}
            aria-haspopup="dialog"
            aria-expanded={a11yOpen}
            aria-controls="lsc-a11y-drawer"
            aria-keyshortcuts="Alt+A"
            data-active-control={a11yModified ? 'true' : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Accessibility</span>
          </button>
        </div>
      </div>
    </header>
  );
}
