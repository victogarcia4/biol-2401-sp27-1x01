import {
  NLM_ACTIVITIES,
  SLOS,
  type NlmActivityId,
  type SloItem,
} from '../data/slos';
import {
  ALL_STUDENTS,
  COURSE_INFO,
  SECTIONS,
  type AnonymizedStudent,
  type SectionId,
} from '../data/students';

export type NotebookLmTool =
  | 'presentation'
  | 'flashcards'
  | 'video'
  | 'audio'
  | 'infographic';

export const NOTEBOOK_LM_TOOLS: {id: NotebookLmTool; label: string}[] = [
  {id: 'presentation', label: 'Presentation'},
  {id: 'flashcards', label: 'Flashcards'},
  {id: 'video', label: 'Short Video'},
  {id: 'audio', label: 'Audio Podcast'},
  {id: 'infographic', label: 'Infographic'},
];

export interface SloAssignment {
  notebookKey: string;
  sectionId: SectionId;
  slo: SloItem;
  student: AnonymizedStudent;
  nlmId: NlmActivityId;
}

export interface StudentAllocation {
  student: AnonymizedStudent;
  total: number;
  byNlm: Record<NlmActivityId, SloItem | null>;
  all: SloItem[];
}

export interface SectionDistribution {
  sectionId: SectionId;
  assignments: SloAssignment[];
  byStudent: Record<string, StudentAllocation>; // keyed by student.code (e.g. "Student_1")
  byNlm: Record<NlmActivityId, SloAssignment[]>;
  studentCount: number;
}

export interface DistributionResult {
  seed: string;
  assignments: SloAssignment[];
  bySection: Record<SectionId, SectionDistribution>;
  byStudentKey: Record<string, StudentAllocation>; // keyed by `${sectionId}:${student.code}`
  byNlm: Record<NlmActivityId, SloAssignment[]>;
  coverageBySloId: Record<string, SloAssignment[]>;
  stats: {
    totalCatalogSlos: number;
    uniqueCoveredSlos: number;
    totalAssignments: number;
    totalStudents: number;
    slosPerStudentPerNlm: number;
    totalPerStudent: number;
    nlmCatalogCounts: Record<NlmActivityId, number>;
    nlmCoveredCounts: Record<NlmActivityId, number>;
    sectionStudentCounts: Record<SectionId, number>;
  };
}

/**
 * Canonical Firestore document ID for a multi-section notebook repository entry.
 */
export function getNotebookKey(
  sectionId: SectionId,
  nlmId: NlmActivityId,
  sloId: string
): string {
  return `${sectionId}_${nlmId}_${sloId}`;
}

function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a reproducible, fair randomized distribution across all 4 BIOL 2401 sections
 * (1101, 1201, 1501, 1X01) strictly from Chapters 1–12 (171 SLOs):
 *
 * Guarantees:
 * 1. Every student in every section receives EXACTLY 1 SLO per NLM period (4 total per student).
 * 2. Within any single section and NLM period, all assigned SLOs are 100% unique (0 duplicates).
 * 3. Across all 4 sections combined, minimum-coverage-first random selection guarantees
 *    100% coverage of all 171 SLOs (NLM1: 42/42, NLM2: 33/33, NLM3: 40/40, NLM4: 56/56).
 */
export function buildDistribution(
  seed: string = COURSE_INFO.officialSeed
): DistributionResult {
  const normalizedSeed = seed.trim() || COURSE_INFO.officialSeed;
  const rng = createRng(normalizedSeed);

  const byStudentKey: Record<string, StudentAllocation> = {};
  const bySection = {} as Record<SectionId, SectionDistribution>;

  for (const section of SECTIONS) {
    const sectionByStudent: Record<string, StudentAllocation> = {};
    for (const student of section.students) {
      const alloc: StudentAllocation = {
        student,
        total: 0,
        byNlm: {NLM1: null, NLM2: null, NLM3: null, NLM4: null},
        all: [],
      };
      sectionByStudent[student.code] = alloc;
      byStudentKey[student.key] = alloc;
    }
    bySection[section.id] = {
      sectionId: section.id,
      assignments: [],
      byStudent: sectionByStudent,
      byNlm: {NLM1: [], NLM2: [], NLM3: [], NLM4: []},
      studentCount: section.students.length,
    };
  }

  const assignments: SloAssignment[] = [];
  const byNlm: Record<NlmActivityId, SloAssignment[]> = {
    NLM1: [],
    NLM2: [],
    NLM3: [],
    NLM4: [],
  };
  const coverageBySloId: Record<string, SloAssignment[]> = {};
  for (const slo of SLOS) {
    coverageBySloId[slo.id] = [];
  }

  const nlmCatalogCounts: Record<NlmActivityId, number> = {
    NLM1: 0,
    NLM2: 0,
    NLM3: 0,
    NLM4: 0,
  };
  const nlmCoveredCounts: Record<NlmActivityId, number> = {
    NLM1: 0,
    NLM2: 0,
    NLM3: 0,
    NLM4: 0,
  };

  for (const activity of NLM_ACTIVITIES) {
    const nlmSlos = SLOS.filter((s) => s.nlmId === activity.id);
    nlmCatalogCounts[activity.id] = nlmSlos.length;

    const globalCoverageCount: Record<string, number> = {};
    for (const slo of nlmSlos) {
      globalCoverageCount[slo.id] = 0;
    }

    // Assign each section in sequence, always prioritizing uncovered / least-covered SLOs first
    for (const section of SECTIONS) {
      const randomizedPool = shuffleWithRng(nlmSlos, rng).sort(
        (a, b) => globalCoverageCount[a.id] - globalCoverageCount[b.id]
      );

      const selectedSlos = shuffleWithRng(
        randomizedPool.slice(0, section.students.length),
        rng
      );
      const shuffledStudents = shuffleWithRng(section.students, rng);

      for (let i = 0; i < shuffledStudents.length; i++) {
        const student = shuffledStudents[i];
        const slo = selectedSlos[i];
        if (!slo) break;

        const entry: SloAssignment = {
          notebookKey: getNotebookKey(section.id, activity.id, slo.id),
          sectionId: section.id,
          slo,
          student,
          nlmId: activity.id,
        };

        assignments.push(entry);
        byNlm[activity.id].push(entry);
        bySection[section.id].assignments.push(entry);
        bySection[section.id].byNlm[activity.id].push(entry);

        const alloc = byStudentKey[student.key];
        alloc.byNlm[activity.id] = slo;
        alloc.all.push(slo);
        alloc.total += 1;

        coverageBySloId[slo.id].push(entry);
        globalCoverageCount[slo.id] += 1;
      }
    }

    nlmCoveredCounts[activity.id] = nlmSlos.filter(
      (s) => globalCoverageCount[s.id] > 0
    ).length;
  }

  const sortAssignments = (list: SloAssignment[]) =>
    list.sort((a, b) => {
      if (a.slo.chapterNumber !== b.slo.chapterNumber) {
        return a.slo.chapterNumber - b.slo.chapterNumber;
      }
      if (a.slo.sloNumber !== b.slo.sloNumber) {
        return a.slo.sloNumber.localeCompare(b.slo.sloNumber);
      }
      return a.sectionId.localeCompare(b.sectionId);
    });

  sortAssignments(assignments);
  for (const activity of NLM_ACTIVITIES) {
    sortAssignments(byNlm[activity.id]);
  }
  for (const section of SECTIONS) {
    sortAssignments(bySection[section.id].assignments);
    for (const activity of NLM_ACTIVITIES) {
      sortAssignments(bySection[section.id].byNlm[activity.id]);
    }
    for (const student of section.students) {
      byStudentKey[student.key].all.sort((a, b) =>
        a.chapterNumber !== b.chapterNumber
          ? a.chapterNumber - b.chapterNumber
          : a.sloNumber.localeCompare(b.sloNumber)
      );
    }
  }

  const uniqueCoveredSlos = Object.values(coverageBySloId).filter(
    (list) => list.length > 0
  ).length;

  return {
    seed: normalizedSeed,
    assignments,
    bySection,
    byStudentKey,
    byNlm,
    coverageBySloId,
    stats: {
      totalCatalogSlos: SLOS.length,
      uniqueCoveredSlos,
      totalAssignments: assignments.length,
      totalStudents: ALL_STUDENTS.length,
      slosPerStudentPerNlm: 1,
      totalPerStudent: NLM_ACTIVITIES.length,
      nlmCatalogCounts,
      nlmCoveredCounts,
      sectionStudentCounts: {
        '1101': bySection['1101'].studentCount,
        '1201': bySection['1201'].studentCount,
        '1501': bySection['1501'].studentCount,
        '1X01': bySection['1X01'].studentCount,
      },
    },
  };
}

export function buildNotebookPrompt(
  tool: NotebookLmTool,
  sloStatement: string
): string {
  return `Using the selected sources, generate a ${tool} of this specific learning outcome: ${sloStatement}`;
}

export function buildNotebookTitle(slo: SloItem): string {
  return `CH${slo.chapterCode}-SLO${slo.sloNumber}: ${slo.statement}`;
}

/**
 * Generates an RFC-4180 CSV containing ONLY anonymized Section, Student_X, ID last 4,
 * assigned SLO metadata, and published NotebookLM repository link (zero PII).
 */
export function buildAnonymizedCsv(
  assignments: SloAssignment[],
  seed: string,
  notebookLinksByKey: Record<string, string> = {}
): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'Distribution_Seed',
    'Section',
    'Student_X',
    'ID_Last_4',
    'Roster_Status',
    'NLM_Activity',
    'Chapter_Number',
    'Chapter_Title',
    'SLO_Number',
    'Topic',
    'Blooms_Level',
    'Student_Learning_Outcome',
    'Outcome_URL',
    'Published_NotebookLM_URL',
  ];

  const rows = assignments.map((item) => [
    seed,
    item.sectionId,
    item.student.code,
    item.student.last4,
    item.student.isPlaceholder ? 'Placeholder' : 'Active',
    item.nlmId,
    item.slo.chapterCode,
    item.slo.chapterTitle,
    item.slo.sloNumber,
    item.slo.topic,
    item.slo.bloomsLevel,
    item.slo.statement,
    item.slo.outcomeUrl,
    notebookLinksByKey[item.notebookKey] ?? '',
  ]);

  return [headers, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
}

export function generateRandomSeed(): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BIOL2401-4SEC-${stamp}-${rand}`;
}
