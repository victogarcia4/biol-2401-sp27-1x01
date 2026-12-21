/**
 * Privacy-protected roster for BIOL 2401 Section 1X01 (8W4).
 * FERPA compliance: First names, last names, and full institutional IDs are intentionally omitted.
 * Each student is identified solely by Student_X and the last 4 digits of their Student ID.
 */

export interface AnonymizedStudent {
  index: number;
  code: string;
  last4: string;
  identifier: string;
}

export const SECTION_INFO = {
  courseCode: "BIOL 2401",
  courseTitle: "Human Anatomy & Physiology I",
  section: "1X01",
  termSession: "8W4",
  institution: "Lone Star College–North Harris",
  instructorName: "Dr. Victor Garcia Martinez, MSN-FNP, RN",
  instructorRole: "Associate Professor · Lone Star College–North Harris",
  officialSeed: "BIOL2401-1X01-8W4-NLM-2026",
} as const;

export const STUDENTS: AnonymizedStudent[] = [
  {
    "index": 1,
    "code": "Student_1",
    "last4": "5612",
    "identifier": "Student_1 · 5612"
  },
  {
    "index": 2,
    "code": "Student_2",
    "last4": "2007",
    "identifier": "Student_2 · 2007"
  },
  {
    "index": 3,
    "code": "Student_3",
    "last4": "4178",
    "identifier": "Student_3 · 4178"
  },
  {
    "index": 4,
    "code": "Student_4",
    "last4": "6795",
    "identifier": "Student_4 · 6795"
  },
  {
    "index": 5,
    "code": "Student_5",
    "last4": "2835",
    "identifier": "Student_5 · 2835"
  },
  {
    "index": 6,
    "code": "Student_6",
    "last4": "3294",
    "identifier": "Student_6 · 3294"
  },
  {
    "index": 7,
    "code": "Student_7",
    "last4": "4379",
    "identifier": "Student_7 · 4379"
  },
  {
    "index": 8,
    "code": "Student_8",
    "last4": "1268",
    "identifier": "Student_8 · 1268"
  },
  {
    "index": 9,
    "code": "Student_9",
    "last4": "3953",
    "identifier": "Student_9 · 3953"
  },
  {
    "index": 10,
    "code": "Student_10",
    "last4": "5374",
    "identifier": "Student_10 · 5374"
  },
  {
    "index": 11,
    "code": "Student_11",
    "last4": "8850",
    "identifier": "Student_11 · 8850"
  },
  {
    "index": 12,
    "code": "Student_12",
    "last4": "5180",
    "identifier": "Student_12 · 5180"
  },
  {
    "index": 13,
    "code": "Student_13",
    "last4": "1964",
    "identifier": "Student_13 · 1964"
  },
  {
    "index": 14,
    "code": "Student_14",
    "last4": "9050",
    "identifier": "Student_14 · 9050"
  },
  {
    "index": 15,
    "code": "Student_15",
    "last4": "9765",
    "identifier": "Student_15 · 9765"
  },
  {
    "index": 16,
    "code": "Student_16",
    "last4": "7703",
    "identifier": "Student_16 · 7703"
  },
  {
    "index": 17,
    "code": "Student_17",
    "last4": "2214",
    "identifier": "Student_17 · 2214"
  },
  {
    "index": 18,
    "code": "Student_18",
    "last4": "8073",
    "identifier": "Student_18 · 8073"
  },
  {
    "index": 19,
    "code": "Student_19",
    "last4": "6749",
    "identifier": "Student_19 · 6749"
  },
  {
    "index": 20,
    "code": "Student_20",
    "last4": "8083",
    "identifier": "Student_20 · 8083"
  },
  {
    "index": 21,
    "code": "Student_21",
    "last4": "4475",
    "identifier": "Student_21 · 4475"
  },
  {
    "index": 22,
    "code": "Student_22",
    "last4": "2008",
    "identifier": "Student_22 · 2008"
  },
  {
    "index": 23,
    "code": "Student_23",
    "last4": "5673",
    "identifier": "Student_23 · 5673"
  },
  {
    "index": 24,
    "code": "Student_24",
    "last4": "6587",
    "identifier": "Student_24 · 6587"
  },
  {
    "index": 25,
    "code": "Student_25",
    "last4": "4888",
    "identifier": "Student_25 · 4888"
  },
  {
    "index": 26,
    "code": "Student_26",
    "last4": "6354",
    "identifier": "Student_26 · 6354"
  },
  {
    "index": 27,
    "code": "Student_27",
    "last4": "2119",
    "identifier": "Student_27 · 2119"
  }
];
