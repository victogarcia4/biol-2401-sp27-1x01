# Handoff Guide — BIOL 2401 4-Section NotebookLM SLO Distribution & Repository

**Course:** BIOL 2401 — Human Anatomy & Physiology I (Chapters 1–12, 171 SLOs)  
**Sections Included:** `1101`, `1201`, `1501`, `1X01`  
**Institution:** Lone Star College–North Harris  
**Instructor / Owner:** Dr. Victor Garcia Martinez, MSN-FNP, RN (`vhgarcia100@gmail.com`)  
**Live Netlify URL:** https://biol-2401-sp27-nlm.netlify.app/  
**Stack:** React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · Firebase Auth (Google) · Cloud Firestore · Netlify / GitHub  

---

## 1. Purpose & Core Guarantees

This application serves as both a **reproducible randomized SLO distributor** and a **shared 4-section NotebookLM study repository** across all four BIOL 2401 sections (`1101`, `1201`, `1501`, `1X01`):

1. **Strict Chapter 1–12 Scope (171 SLOs):**
   - `NLM1` (Chapters 1–3): **42 SLOs**
   - `NLM2` (Chapters 4–6): **33 SLOs**
   - `NLM3` (Chapters 7–9): **40 SLOs**
   - `NLM4` (Chapters 10–12): **56 SLOs**
   - **Total:** **171 unique SLOs** (BIOL 2402 Chapters 13–24 are intentionally excluded).
2. **Workload Rule:** Every student in every section receives **exactly 1 SLO per NLM period** (**4 total SLOs per student**).
3. **100% Catalog Coverage Across 4 Sections:**
   - Total seats: `28 (1101) + 28 (1201) + 28 (1501) + 27 (1X01) = 111 students` (`444 total assignments`).
   - Within any single section & NLM period, **0 duplicate SLOs** exist.
   - Across all 4 sections combined, the minimum-coverage-first seeded randomizer guarantees **171 / 171 (100%) unique SLOs covered** (`NLM1: 42/42`, `NLM2: 33/33`, `NLM3: 40/40`, `NLM4: 56/56`).
4. **FERPA Compliance (Zero PII):**
   - First names, last names, emails, and full Student IDs are **never** stored in `src/`, Firestore, GitHub, or Netlify `dist/`.
   - Students are identified exclusively by `Section` + `Student_X` + `Last 4 digits of Student ID`.
   - `.gitignore` excludes `*GradesExport*.csv`, and `vite.config.ts` includes a build plugin (`strip-private-csvs`) that deletes any `*GradesExport*.csv` from `dist/` during `npm run build`.
5. **Accessibility & Brand Standards:**
   - Lone Star College Brand & Logo Styleguide palette (`#003768`, `#b30838`, `#f1c585`, `#c7eafb`).
   - Official LSC–North Harris logo in header and Dr. Victor Garcia portrait in footer credits.
   - WCAG 2.2 Level AA Accessibility & ADA panel (`Alt + A`) with text size, spacing, Atkinson Hyperlegible font, high contrast, link emphasis, and pauseable animated marquee ribbons ("cintillos").

---

## 2. Project File Map

| Path | Role |
| --- | --- |
| `src/data/slos.ts` | Canonical catalog of all **171 BIOL 2401 SLOs** (Chapters 1–12), NLM1–NLM4 mappings, Bloom's levels, and outcome URLs. |
| `src/data/students.ts` | Anonymized rosters for Sections `1101`, `1201`, `1501` (28 placeholder slots each) and `1X01` (27 active anonymized students). |
| `src/utils/distribution.ts` | Deterministic FNV-1a + Mulberry32 seeded randomizer with minimum-coverage-first 4-section balancing, prompt builders, and anonymized CSV export. |
| `src/firebase.ts` | Firebase App, Auth (Google), and named Firestore database initialization (`firebase-applet-config.json`). |
| `src/hooks/useNotebookRepository.ts` | Live Firestore repository subscription (`limit(500)`), CRUD for `/notebooks/{sectionId}_{nlmId}_{sloId}`, and instructor seed publishing (`settings/courseConfig`). |
| `src/hooks/useAccessibility.ts` | Persisted WCAG 2.2 AA preference state + `Alt + A` shortcut + OS reduced-motion detection. |
| `src/components/StudentSpotlight.tsx` | Hero KPI bar + Section switcher (`1101`, `1201`, `1501`, `1X01`) + `Student_X`/Last-4 lookup + printable 4-NLM Personal Sheet. |
| `src/components/NotebookRepository.tsx` | Live 4-section shared NotebookLM study library with Section, NLM, and Deliverable filters + quick submit. |
| `src/components/NotebookSubmissionModal.tsx` | Google-authenticated submission/edit/delete dialog for public NotebookLM links. |
| `src/components/DistributionExplorer.tsx` | Interactive 4-section matrix with **By Student**, **SLO Table**, and **171-SLO Coverage** audit views + CSV export + Seed controls. |
| `src/components/CreatorGuide.tsx` | 3-phase / 9-step student checklist + live NotebookLM prompt builder. |
| `src/components/AccessibilityDrawer.tsx` | Slide-over WCAG 2.2 AA controls + floating launcher. |
| `src/components/Header.tsx`, `TopRibbon.tsx`, `Footer.tsx` | LSC–North Harris header lockup, animated pauseable ribbons, and Dr. Garcia footer credits + ADA/FERPA disclosures. |
| `firestore.rules` & `firebase-blueprint.json` | Deployed Firestore security rules & data model blueprint. |
| `netlify.toml` & `vite.config.ts` | Netlify build settings (`dist`, SPA redirect, security headers) and private CSV build scrubber. |

---

## 3. How to Replace Placeholder Rosters (`1101`, `1201`, `1501`) with Final D2L Exports

Currently:
- **`1X01`** has the real anonymized 27-student roster (`isPlaceholder: false`).
- **`1101`**, **`1201`**, and **`1501`** each have **28 placeholder slots** (`Student_1`..`Student_28`, placeholder last-4 digits `1101`–`1128`, `1201`–`1228`, `1501`–`1528`, `isPlaceholder: true`).

When final D2L `GradesExport` CSVs are ready for `1101`, `1201`, or `1501`:

### Step A — Extract ONLY `Student_X` and Last 4 Digits Locally (Never Commit the Raw CSV!)
Place the downloaded D2L CSV in a temporary folder **outside** `public/` (or verify `.gitignore` ignores `*GradesExport*.csv`), then run this one-liner from your terminal to print a FERPA-safe TypeScript array:

```bash
node -e '
const fs = require("fs");
const csv = fs.readFileSync("PATH_TO_SECTION_1101_GradesExport.csv", "utf8").trim().split(/\r?\n/);
const header = csv[0].split(",").map(h => h.replace(/^"|"$/g, "").trim());
// Expect columns containing OrgDefinedId (or Student ID) and Student_X label
const rows = csv.slice(1).filter(Boolean).map((line, i) => {
  const cols = line.split(",").map(c => c.replace(/^"|"$/g, "").trim());
  const rawId = cols[0].replace(/^#/, ""); // adjust column index if needed
  const last4 = rawId.slice(-4);
  const code = `Student_${i + 1}`;
  return `  {index: ${i + 1}, code: \x27${code}\x27, last4: \x27${last4}\x27},`;
});
console.log("[\n" + rows.join("\n") + "\n]");
'
```

*(Double-check the printed output contains ONLY `{index, code, last4}` — zero names, zero emails, zero full IDs.)*

### Step B — Update `src/data/students.ts`
1. Replace the placeholder generator call for that section (`buildPlaceholderRoster('1101', '11', 28)`) with the new real anonymized array mapped exactly like `SECTION_1X01_STUDENTS`.
2. Change `isPlaceholder: false` and update `rosterNote` (e.g., `'Active anonymized roster (28 students from D2L export — zero names stored).'`).
3. Keep `COURSE_INFO.officialSeed = 'BIOL2401-4SEC-171SLO-2026'` (or publish a new official seed via **Randomization & Seed → Lock & Publish Seed** while signed in as `vhgarcia100@gmail.com`).
4. **Important:** As long as the combined student count across the 4 sections is at least **56 students** (the size of NLM4, the largest NLM group), `buildDistribution()` will **automatically continue to guarantee 100% coverage of all 171 SLOs**.

### Step C — Verify Zero PII & Deploy
```bash
npm run build
git status   # Confirm NO *GradesExport*.csv is staged or tracked
git add src/data/students.ts
git commit -m "Update anonymized roster for Section 1101"
git push
```

---

## 4. Firebase & Cloud Firestore Configuration

- **Firebase Project ID:** `gen-lang-client-0000247930`
- **Named Firestore Database ID:** `ai-studio-biol2401section1-24470ac0-f576-4349-a14d-0d12229a9ad1`
- **Client Config File:** `firebase-applet-config.json` (safe public Firebase web config; security is enforced server-side in `firestore.rules`).
- **Authorized Instructor Admin Email:** `vhgarcia100@gmail.com` (requires `email_verified == true`). Additional co-instructors can be added by creating a document `/admins/{uid}` in Firestore.

### Firestore Collections
1. **`/notebooks/{sectionId}_{nlmId}_{sloId}`** (example: `1X01_NLM1_CH01-SLO03`)
   - Publicly readable for course study when `visibility == 'public_course'`.
   - Any signed-in user with verified email can create a notebook link (storing only `sectionId`, `studentCode`, `studentLast4`, `notebookUrl` starting with `https://`, `deliverables`, optional `notes`, and `authorUid` — zero student names or emails).
   - Only the original `authorUid` or an admin (`vhgarcia100@gmail.com`) can update or delete the entry.
2. **`/settings/courseConfig`**
   - Stores instructor-published `officialSeed` so all 4 sections stay synced on the same seed.
   - Publicly readable; writable only by admin.
3. **`/admins/{uid}`**
   - Optional secondary admin registry; admin-only access.

### Critical Note for Netlify Production Domain (Firebase Auth)
Add `biol-2401-sp27-nlm.netlify.app` to **Firebase Console → Authentication → Settings → Authorized domains** (project `gen-lang-client-0000247930`) so Google Sign-In works seamlessly on `https://biol-2401-sp27-nlm.netlify.app/`.

### Re-deploying Firestore Rules (If Moving to a New Firebase Project)
If you ever migrate this repo to a different Firebase project:
1. Replace `firebase-applet-config.json` with your new Firebase web app config and Firestore database ID.
2. Update the admin email in both `src/firebase.ts` (`ADMIN_EMAIL`) and `firestore.rules` (`isAdmin()`).
3. Lint and deploy rules:
   ```bash
   npx eslint firestore.rules
   firebase deploy --only firestore:rules
   ```

---

## 5. GitHub & Netlify Deployment

1. **Local Development:**
   ```bash
   npm install
   npm run dev
   ```
2. **Production Build & Type Check:**
   ```bash
   npm run lint
   npm run build
   ```
3. **Netlify Settings** (already pre-configured in `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **SPA Redirect:** `/* -> /index.html (200)`
   - **Security Headers:** `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
4. **Static Assets Included in `public/assets/aistudio/`:**
   - `lsc-north-harris_855c2d3a.png` (LSC–North Harris header logo)
   - `victor-garcia_dd22c431.jpg` (Dr. Victor Garcia Martinez footer portrait)
   - *Note:* If migrating outside AI Studio, confirm no `*GradesExport*.csv` files are copied into `public/` or committed to Git.

---

## 6. Future Reuse for BIOL 2402 (Chapters 13–24)

This app is intentionally scoped strictly to **BIOL 2401 (Chapters 1–12, 171 SLOs)**. If you later clone this repository to create a separate **BIOL 2402** app:
1. Clone into a new GitHub repo and new Netlify site.
2. Replace `src/data/slos.ts` with the Chapters 13–24 rows from `BIOL2402_SLOs_Blooms_by_chapter.csv` (mapping NLM1–NLM4 to Chapters 13–15, 16–18, 19–21, 22–24).
3. Update `COURSE_INFO` and section IDs in `src/data/students.ts` (and matching `sectionId` regex/list in `firestore.rules` if using different section numbers).
4. Point `firebase-applet-config.json` to a separate Firestore database or collection prefix so BIOL 2401 and BIOL 2402 notebooks stay neatly separated.
