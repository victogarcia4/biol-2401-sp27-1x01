# BIOL 2401 Section 1X01 · NotebookLM SLO Distribution & Repository

An accessible, privacy-protected web portal and shared NotebookLM repository for **Lone Star College–North Harris · BIOL 2401 (Human Anatomy & Physiology I, Section 1X01 – 8W4)**.

## Key Features

- **1 SLO per Student per NLM Period**: Each of the 27 students is randomly assigned **1 unique SLO per NLM period** (NLM 1: Ch 1–3, NLM 2: Ch 4–6, NLM 3: Ch 7–9, NLM 4: Ch 10–12 = **4 SLOs total per student**, 108 assigned SLOs drawn from the 171-SLO catalog).
- **Shared Firebase Firestore NotebookLM Repository**: Students sign in with Google to publish, update, or manage their public NotebookLM URLs for each assigned SLO. Everyone in Section 1X01 can browse, search, filter, and open classmates' published notebooks as a shared exam study repository.
- **FERPA Privacy by Design**: Student first names, last names, emails, and full Student IDs are never stored in Firestore or shown in the interface. Entries are attributed exclusively to `Student_X` and the last 4 digits of the Student ID.
- **Lone Star College Identity & WCAG 2.2 Level AA Accessibility**: Official Lone Star College–North Harris logo, Dr. Victor Garcia credit band, scrolling course ribbons with Pause/Play and reduced-motion compliance, and full Accessibility & ADA drawer (`Alt + A`).

## Local Development & Netlify Deployment

```bash
npm install
npm run dev
```

Build for production (Netlify uses `netlify.toml` automatically):

```bash
npm run build
```
