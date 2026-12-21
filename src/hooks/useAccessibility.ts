import {useCallback, useEffect, useState} from 'react';

export type FontScale = 100 | 115 | 130 | 150;
export type LetterSpacingMode = 'normal' | 'wide' | 'extra';
export type LineSpacingMode = 'normal' | 'relaxed';

export interface AccessibilityPrefs {
  fontScale: FontScale;
  letterSpacing: LetterSpacingMode;
  lineSpacing: LineSpacingMode;
  readableFont: boolean;
  highContrast: boolean;
  highlightLinks: boolean;
  reduceMotion: boolean;
}

const STORAGE_KEY = 'biol2401-1x01-nlm-a11y-v1';

export const DEFAULT_A11Y_PREFS: AccessibilityPrefs = {
  fontScale: 100,
  letterSpacing: 'normal',
  lineSpacing: 'normal',
  readableFont: false,
  highContrast: false,
  highlightLinks: false,
  reduceMotion: false,
};

const VALID_SCALES: FontScale[] = [100, 115, 130, 150];
const VALID_LETTER_SPACING: LetterSpacingMode[] = ['normal', 'wide', 'extra'];
const VALID_LINE_SPACING: LineSpacingMode[] = ['normal', 'relaxed'];

function loadStoredPrefs(): AccessibilityPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_A11Y_PREFS;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPrefs>;
    return {
      fontScale: VALID_SCALES.includes(parsed.fontScale as FontScale)
        ? (parsed.fontScale as FontScale)
        : DEFAULT_A11Y_PREFS.fontScale,
      letterSpacing: VALID_LETTER_SPACING.includes(
        parsed.letterSpacing as LetterSpacingMode
      )
        ? (parsed.letterSpacing as LetterSpacingMode)
        : DEFAULT_A11Y_PREFS.letterSpacing,
      lineSpacing: VALID_LINE_SPACING.includes(
        parsed.lineSpacing as LineSpacingMode
      )
        ? (parsed.lineSpacing as LineSpacingMode)
        : DEFAULT_A11Y_PREFS.lineSpacing,
      readableFont: Boolean(parsed.readableFont),
      highContrast: Boolean(parsed.highContrast),
      highlightLinks: Boolean(parsed.highlightLinks),
      reduceMotion: Boolean(parsed.reduceMotion),
    };
  } catch {
    return DEFAULT_A11Y_PREFS;
  }
}

export function useAccessibility(onAnnounce?: (message: string) => void) {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(() => loadStoredPrefs());
  const [isOpen, setIsOpen] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const effectiveReducedMotion = prefs.reduceMotion || osReducedMotion;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (event: MediaQueryListEvent) => {
      setOsReducedMotion(event.matches);
    };
    media.addEventListener?.('change', handler);
    return () => media.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--lsc-text-scale', String(prefs.fontScale / 100));
    root.style.setProperty(
      '--lsc-letter-spacing',
      {normal: 'normal', wide: '0.05em', extra: '0.11em'}[prefs.letterSpacing]
    );
    root.style.setProperty(
      '--lsc-word-spacing',
      {normal: 'normal', wide: '0.12em', extra: '0.18em'}[prefs.letterSpacing]
    );
    root.style.setProperty(
      '--lsc-line-height',
      prefs.lineSpacing === 'relaxed' ? '1.85' : '1.6'
    );
    root.setAttribute('data-readable-font', String(prefs.readableFont));
    root.setAttribute('data-high-contrast', String(prefs.highContrast));
    root.setAttribute('data-highlight-links', String(prefs.highlightLinks));
    root.setAttribute('data-reduced-motion', String(effectiveReducedMotion));

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors in restricted iframe environments
    }
  }, [prefs, effectiveReducedMotion]);

  // Global Alt + A keyboard shortcut matching lsc-accessibility.js
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        target.closest(
          'input:not([type="radio"]), textarea, select, [contenteditable="true"]'
        )
      ) {
        return;
      }
      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        (event.code === 'KeyA' || event.key.toLowerCase() === 'a')
      ) {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const updatePref = useCallback(
    <K extends keyof AccessibilityPrefs>(
      key: K,
      value: AccessibilityPrefs[K],
      announcement?: string
    ) => {
      setPrefs((prev) => ({...prev, [key]: value}));
      if (announcement && onAnnounce) {
        onAnnounce(announcement);
      }
    },
    [onAnnounce]
  );

  const resetPrefs = useCallback(() => {
    setPrefs(DEFAULT_A11Y_PREFS);
    onAnnounce?.('Accessibility preferences reset to default.');
  }, [onAnnounce]);

  const isModified =
    prefs.fontScale !== DEFAULT_A11Y_PREFS.fontScale ||
    prefs.letterSpacing !== DEFAULT_A11Y_PREFS.letterSpacing ||
    prefs.lineSpacing !== DEFAULT_A11Y_PREFS.lineSpacing ||
    prefs.readableFont !== DEFAULT_A11Y_PREFS.readableFont ||
    prefs.highContrast !== DEFAULT_A11Y_PREFS.highContrast ||
    prefs.highlightLinks !== DEFAULT_A11Y_PREFS.highlightLinks ||
    prefs.reduceMotion !== DEFAULT_A11Y_PREFS.reduceMotion;

  return {
    prefs,
    isOpen,
    setIsOpen,
    updatePref,
    resetPrefs,
    isModified,
    effectiveReducedMotion,
  };
}
