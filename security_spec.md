# Firestore Security Specification — BIOL 2401 4-Section NotebookLM Repository

## 1. Access Model
- **Public Read (Course Study Library):** Any student across Sections `1101`, `1201`, `1501`, and `1X01` can read `/notebooks/{notebookId}` where `visibility == 'public_course'` and `/settings/courseConfig`.
- **Authenticated Student Publish:** Any signed-in user with `email_verified == true` can create a notebook link document under `/notebooks/{sectionId}_{nlmId}_{sloId}`.
- **Owner / Instructor Modification:** Only the original submitter (`resource.data.authorUid == request.auth.uid`) or the course instructor admin (`vhgarcia100@gmail.com` with verified email, or UID in `/admins/{uid}`) may update or delete a notebook entry.
- **Instructor-Only Course Config:** Only admins may create, update, or delete `/settings/courseConfig` (official distribution seed) and `/admins/{uid}`.

## 2. FERPA & Data Validation Enforced in `firestore.rules`
- Allowed `sectionId` values: strictly `1101`, `1201`, `1501`, or `1X01`.
- Canonical document ID enforcement: `notebookId == sectionId + '_' + nlmId + '_' + sloId`.
- `studentCode` matches `^Student_[1-9][0-9]?$` and `studentLast4` matches `^[0-9]{4}$` (no student names, emails, or full IDs allowed).
- `notebookUrl` must start with `https://` and stay within `12..500` characters.
- `chapterNumber` must be an integer between `1` and `12` (strictly BIOL 2401).
- `deliverables` must be a non-empty list (max 5 items) drawn from `['presentation', 'flashcards', 'video', 'audio', 'infographic']`.
- Immutable ownership/identity fields on update (`authorUid`, `sectionId`, `nlmId`, `sloId`, `studentCode`, `studentLast4`, `visibility`, `createdAt`).
- Default deny-all fallback (`match /{document=**} { allow read, write: if false; }`).
