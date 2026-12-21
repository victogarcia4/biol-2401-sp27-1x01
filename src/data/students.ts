/**
 * Privacy-protected multi-section rosters for BIOL 2401 (Chapters 1–12).
 * FERPA compliance: First names, last names, emails, and full institutional IDs
 * are intentionally omitted. Every student is identified solely by Section,
 * Student_X, and the last 4 digits of their Student ID.
 *
 * Sections 1101, 1201, and 1501 currently use 28-student placeholder rosters
 * until final D2L grade exports are imported (see handoff.md).
 * Section 1X01 uses the real anonymized 27-student roster.
 */

export type SectionId = '1101' | '1201' | '1501' | '1X01';

export interface AnonymizedStudent {
  sectionId: SectionId;
  index: number;
  code: string;
  last4: string;
  identifier: string;
  key: string; // Globally unique key across sections: `${sectionId}:${code}`
  isPlaceholder: boolean;
}

export interface CourseSectionMeta {
  id: SectionId;
  label: string;
  termSession: string;
  capacity: number;
  isPlaceholder: boolean;
  rosterNote: string;
  students: AnonymizedStudent[];
}

export const COURSE_INFO = {
  courseCode: 'BIOL 2401',
  courseTitle: 'Human Anatomy & Physiology I',
  chaptersRange: 'Chapters 1–12',
  institution: 'Lone Star College–North Harris',
  instructorName: 'Dr. Victor Garcia Martinez, MSN-FNP, RN',
  instructorRole: 'Associate Professor · Lone Star College–North Harris',
  officialSeed: 'BIOL2401-4SEC-171SLO-2026',
} as const;

function buildPlaceholderRoster(
  sectionId: Exclude<SectionId, '1X01'>,
  prefix2: string,
  count: number = 28
): AnonymizedStudent[] {
  return Array.from({length: count}, (_, idx) => {
    const num = idx + 1;
    const code = `Student_${num}`;
    const last4 = `${prefix2}${String(num).padStart(2, '0')}`;
    return {
      sectionId,
      index: num,
      code,
      last4,
      identifier: `${code} · ${last4}`,
      key: `${sectionId}:${code}`,
      isPlaceholder: true,
    };
  });
}

const SECTION_1X01_RAW: Array<{index: number; code: string; last4: string}> = [
  {index: 1, code: 'Student_1', last4: '5612'},
  {index: 2, code: 'Student_2', last4: '2007'},
  {index: 3, code: 'Student_3', last4: '4178'},
  {index: 4, code: 'Student_4', last4: '6795'},
  {index: 5, code: 'Student_5', last4: '2835'},
  {index: 6, code: 'Student_6', last4: '3294'},
  {index: 7, code: 'Student_7', last4: '4379'},
  {index: 8, code: 'Student_8', last4: '1268'},
  {index: 9, code: 'Student_9', last4: '3953'},
  {index: 10, code: 'Student_10', last4: '5374'},
  {index: 11, code: 'Student_11', last4: '8850'},
  {index: 12, code: 'Student_12', last4: '5180'},
  {index: 13, code: 'Student_13', last4: '1964'},
  {index: 14, code: 'Student_14', last4: '9050'},
  {index: 15, code: 'Student_15', last4: '9765'},
  {index: 16, code: 'Student_16', last4: '7703'},
  {index: 17, code: 'Student_17', last4: '2214'},
  {index: 18, code: 'Student_18', last4: '8073'},
  {index: 19, code: 'Student_19', last4: '6749'},
  {index: 20, code: 'Student_20', last4: '8083'},
  {index: 21, code: 'Student_21', last4: '4475'},
  {index: 22, code: 'Student_22', last4: '2008'},
  {index: 23, code: 'Student_23', last4: '5673'},
  {index: 24, code: 'Student_24', last4: '6587'},
  {index: 25, code: 'Student_25', last4: '4888'},
  {index: 26, code: 'Student_26', last4: '6354'},
  {index: 27, code: 'Student_27', last4: '2119'},
];

const SECTION_1X01_STUDENTS: AnonymizedStudent[] = SECTION_1X01_RAW.map(
  (item) => ({
    sectionId: '1X01',
    index: item.index,
    code: item.code,
    last4: item.last4,
    identifier: `${item.code} · ${item.last4}`,
    key: `1X01:${item.code}`,
    isPlaceholder: false,
  })
);

export const SECTIONS: CourseSectionMeta[] = [
  {
    id: '1101',
    label: 'Section 1101',
    termSession: 'BIOL 2401',
    capacity: 28,
    isPlaceholder: true,
    rosterNote:
      'Placeholder roster (28 student slots, IDs 1101–1128). Ready to swap with anonymized D2L roster.',
    students: buildPlaceholderRoster('1101', '11', 28),
  },
  {
    id: '1201',
    label: 'Section 1201',
    termSession: 'BIOL 2401',
    capacity: 28,
    isPlaceholder: true,
    rosterNote:
      'Placeholder roster (28 student slots, IDs 1201–1228). Ready to swap with anonymized D2L roster.',
    students: buildPlaceholderRoster('1201', '12', 28),
  },
  {
    id: '1501',
    label: 'Section 1501',
    termSession: 'BIOL 2401',
    capacity: 28,
    isPlaceholder: true,
    rosterNote:
      'Placeholder roster (28 student slots, IDs 1501–1528). Ready to swap with anonymized D2L roster.',
    students: buildPlaceholderRoster('1501', '15', 28),
  },
  {
    id: '1X01',
    label: 'Section 1X01',
    termSession: '8W4',
    capacity: 28,
    isPlaceholder: false,
    rosterNote:
      'Active anonymized roster (27 students from D2L export — zero names stored).',
    students: SECTION_1X01_STUDENTS,
  },
];

export const SECTION_BY_ID: Record<SectionId, CourseSectionMeta> = {
  '1101': SECTIONS[0],
  '1201': SECTIONS[1],
  '1501': SECTIONS[2],
  '1X01': SECTIONS[3],
};

export const ALL_STUDENTS: AnonymizedStudent[] = SECTIONS.flatMap(
  (sec) => sec.students
);
