/**
 * Reference Firestore security rules test matrix for BIOL 2401 4-Section NotebookLM Repository.
 * Validate locally with Firebase Emulator Suite (`@firebase/rules-unit-testing`) when desired.
 */

export const FIRESTORE_RULES_TEST_CASES = [
  {
    name: 'Allows unauthenticated read of public_course notebook across all 4 sections',
    path: 'notebooks/1X01_NLM1_CH01-SLO01',
    operation: 'get',
    expected: 'ALLOW',
  },
  {
    name: 'Allows verified student to create valid Section 1101 notebook entry',
    path: 'notebooks/1101_NLM2_CH04-SLO02',
    operation: 'create',
    payload: {
      sectionId: '1101',
      nlmId: 'NLM2',
      sloId: 'CH04-SLO02',
      chapterNumber: 4,
      studentCode: 'Student_3',
      studentLast4: '1103',
      notebookUrl: 'https://notebooklm.google.com/notebook/example',
      deliverables: ['presentation', 'flashcards'],
      notes: 'Includes Khan Academy histology summary.',
      visibility: 'public_course',
    },
    expected: 'ALLOW',
  },
  {
    name: 'Denies create with mismatched document ID or invalid sectionId',
    path: 'notebooks/9999_NLM1_CH01-SLO01',
    operation: 'create',
    expected: 'DENY',
  },
  {
    name: 'Denies create for Chapters > 12 (BIOL 2402 out of scope)',
    path: 'notebooks/1201_NLM4_CH13-SLO01',
    operation: 'create',
    expected: 'DENY',
  },
  {
    name: 'Denies create with non-HTTPS notebookUrl (javascript: or http:)',
    path: 'notebooks/1501_NLM3_CH07-SLO04',
    operation: 'create',
    expected: 'DENY',
  },
  {
    name: 'Denies update by a different non-admin student',
    path: 'notebooks/1X01_NLM1_CH01-SLO01',
    operation: 'update',
    expected: 'DENY',
  },
  {
    name: 'Allows admin (vhgarcia100@gmail.com) to update settings/courseConfig officialSeed',
    path: 'settings/courseConfig',
    operation: 'update',
    expected: 'ALLOW',
  },
] as const;
