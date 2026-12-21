import {ExternalLink} from 'lucide-react';
import {SECTION_INFO} from '../data/students';

interface FooterProps {
  onOpenAccessibility: () => void;
}

export function Footer({onOpenAccessibility}: FooterProps) {
  return (
    <footer
      id="footer-credits"
      className="mt-12 bg-[var(--paper)] border-t border-[var(--border-strong)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Institutional Credit Row (Matching dr-garcia-biol2401-resources.netlify.app) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-[var(--border)]">
          <div className="flex items-center gap-4 sm:gap-5">
            <img
              src="/assets/aistudio/victor-garcia_dd22c431.jpg"
              alt="Dr. Victor Garcia Martinez"
              width={80}
              height={80}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-full object-cover object-[center_25%] border-4 border-[var(--lsc-light-blue)] shrink-0 shadow-sm"
            />
            <div>
              <p className="text-xs font-mono font-bold text-[var(--muted)] m-0">
                Created by · {SECTION_INFO.courseCode} · Section{' '}
                {SECTION_INFO.section} ({SECTION_INFO.termSession})
              </p>
              <p className="font-display text-xl font-extrabold text-[var(--lsc-blue)] mt-0.5 mb-0">
                {SECTION_INFO.instructorName}
              </p>
              <p className="text-sm text-[var(--muted)] mt-0.5 mb-0">
                {SECTION_INFO.instructorRole}
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-4 text-sm font-semibold">
            <a
              href="https://dr-garcia-biol2401-resources.netlify.app/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--lsc-blue)] hover:underline"
            >
              <span>BIOL 2401 Resource Guide</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <a
              href="https://dr-garcia-anatomy-and-physiology-1.netlify.app/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--lsc-blue)] hover:underline"
            >
              <span>Course Outcomes App</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <button
              type="button"
              onClick={onOpenAccessibility}
              className="text-[var(--lsc-blue)] font-semibold hover:underline bg-transparent border-0 p-0 cursor-pointer"
            >
              Accessibility Controls (Alt + A)
            </button>
          </div>
        </div>

        {/* Expandable ADA & Privacy Disclosures */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[var(--muted)]">
          <details className="group bg-[var(--paper-2)] border border-[var(--border)] rounded-xl p-4">
            <summary className="font-display font-bold text-[var(--lsc-blue)] cursor-pointer select-none">
              Accessibility &amp; ADA Support (WCAG 2.2 Level AA)
            </summary>
            <div className="mt-3 space-y-2 leading-relaxed">
              <p className="m-0">
                This teaching resource is designed to support equitable access,
                with WCAG 2.2 Level AA as its accessibility target. Use the
                Accessibility controls (shortcut{' '}
                <kbd className="font-mono">Alt + A</kbd>) to adjust text size,
                letter and word spacing, line spacing, hyperlegible font, high
                contrast, link emphasis, and motion.
              </p>
              <p className="m-0">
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
                .
              </p>
            </div>
          </details>

          <details className="group bg-[var(--paper-2)] border border-[var(--border)] rounded-xl p-4">
            <summary className="font-display font-bold text-[var(--lsc-blue)] cursor-pointer select-none">
              Student Privacy (FERPA), Repository &amp; Brand Standards
            </summary>
            <div className="mt-3 space-y-2 leading-relaxed">
              <p className="m-0">
                To protect student privacy under FERPA, first names, last names,
                emails, and full institutional ID numbers are never stored in
                the Notebook repository or displayed in this portal. Students
                are identified exclusively by their assigned{' '}
                <span className="font-mono font-semibold">Student_X</span>{' '}
                designation and the last 4 digits of their Student ID.
              </p>
              <p className="m-0">
                Visual identity follows the{' '}
                <a
                  href="https://www.lonestar.edu/college-departments/marketing-communications/brand-and-logo-styleguide.htm"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--lsc-blue)] underline font-semibold"
                >
                  Lone Star College Brand &amp; Logo Styleguide
                </a>
                . Published NotebookLM links are stored in Firebase Firestore
                for shared section study access.
              </p>
            </div>
          </details>
        </div>
      </div>
    </footer>
  );
}
