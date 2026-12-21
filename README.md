# BIOL 2401 (Sections 1101, 1201, 1501 & 1X01) · NotebookLM SLO Distribution & Repository

**Live Portal:** https://biol-2401-sp27-nlm.netlify.app/

An English-language, WCAG 2.2 Level AA accessible web portal built for **Lone Star College–North Harris** (`BIOL 2401 — Human Anatomy & Physiology I`, **Chapters 1–12**).

## Key Features
- **4-Section Coverage (100% of 171 SLOs):** Supports Sections **1101** (28 placeholder slots), **1201** (28 placeholder slots), **1501** (28 placeholder slots), and **1X01** (27 active anonymized students). Every student receives **1 unique SLO per NLM period** (NLM 1–4, 4 total per student), while combined across all 4 sections **171 / 171 (100%)** Chapters 1–12 SLOs are covered with zero within-section duplicates.
- **FERPA Privacy by Design:** Zero student first/last names, emails, or full Student IDs are stored in source code, Firestore, GitHub, or Netlify builds. Students are identified solely by `Section`, `Student_X`, and the last 4 digits of their Student ID.
- **Shared Live NotebookLM Repository (Firebase Firestore):** Students sign in with Google to publish, edit, or browse public NotebookLM links across all 4 sections (`{sectionId}_{nlmId}_{sloId}`).
- **LSC Branding & WCAG 2.2 AA Accessibility (`Alt + A`):** Official Lone Star College–North Harris logo, Dr. Victor Garcia Martinez credits, pauseable animated course ribbons, text/spacing/contrast controls, and Atkinson Hyperlegible font toggle.
- **GitHub & Netlify Ready:** Pre-configured with `netlify.toml` and automated private CSV scrubbing during `npm run build`.

## Development & Deployment
```bash
npm install
npm run dev      # Local development server
npm run lint     # TypeScript type-check
npm run build    # Production build to dist/ (strips any *GradesExport*.csv)
```

For full migration instructions, Firebase details, and how to swap placeholder rosters (`1101`, `1201`, `1501`) with final anonymized D2L exports, see **[handoff.md](./handoff.md)**.
