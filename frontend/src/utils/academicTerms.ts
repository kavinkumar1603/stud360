import { Internship, LeaveApplication, ODRequest } from '../types';

export interface AcademicTermConfig {
  academicYear: string;
  semester: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export const ACADEMIC_YEARS = [
  '2025-2026',
  '2026-2027',
  '2027-2028',
  '2028-2029',
  '2029-2030'
];

export const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8'
];

export const DEFAULT_CUSTOM_TERMS: AcademicTermConfig[] = [
  {
    academicYear: '2026-2027',
    semester: 'Semester 5',
    startDate: '2026-07-01',
    endDate: '2026-11-23'
  },
  {
    academicYear: '2026-2027',
    semester: 'Semester 6',
    startDate: '2026-11-24',
    endDate: '2027-05-31'
  }
];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getSemesterNumber(semester: string): number | null {
  const match = semester.match(/\d+/);
  return match ? parseInt(match[0], 10) : null;
}

/**
 * Returns the date range for a given (academicYear, semester).
 * Uses advisor-configured customTerms first; otherwise falls back to
 * Odd (Jul–Dec of start year) / Even (Jan–Jun of end year) AY windows.
 */
export function getTermRange(
  academicYear: string,
  semester: string,
  customTerms: AcademicTermConfig[] = []
): { startDate: string; endDate: string; label: string; isCustom: boolean } {
  const mergedTerms = [
    ...DEFAULT_CUSTOM_TERMS.filter(
      (def) =>
        !customTerms.some(
          (c) => c.academicYear === def.academicYear && c.semester === def.semester
        )
    ),
    ...customTerms
  ];
  const custom = mergedTerms.find(
    (t) => t.academicYear === academicYear && t.semester === semester
  );
  if (custom && custom.startDate && custom.endDate) {
    return {
      startDate: custom.startDate,
      endDate: custom.endDate,
      label: formatTermLabel(custom.startDate, custom.endDate),
      isCustom: true
    };
  }

  const [startYearStr, endYearStr] = (academicYear || '2026-2027').split('-');
  const startYear = parseInt(startYearStr, 10) || 2026;
  const endYear = parseInt(endYearStr, 10) || startYear + 1;

  if (semester === 'ALL') {
    const s = `${startYear}-07-01`;
    const e = `${endYear}-06-30`;
    return { startDate: s, endDate: e, label: formatTermLabel(s, e), isCustom: false };
  }

  const semNum = getSemesterNumber(semester) ?? 1;
  const isOdd = semNum % 2 === 1;

  const startDate = isOdd ? `${startYear}-07-01` : `${endYear}-01-01`;
  const endDate = isOdd ? `${startYear}-12-31` : `${endYear}-06-30`;

  return {
    startDate,
    endDate,
    label: formatTermLabel(startDate, endDate),
    isCustom: false
  };
}

function formatTermLabel(startDate: string, endDate: string): string {
  const s = new Date(startDate);
  const e = new Date(endDate);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return `${startDate} – ${endDate}`;
  return `${MONTH_NAMES[s.getMonth()]} ${s.getFullYear()} – ${MONTH_NAMES[e.getMonth()]} ${e.getFullYear()}`;
}

export function matchesTermOD(
  od: ODRequest,
  academicYear: string,
  semester: string,
  customTerms: AcademicTermConfig[] = []
): boolean {
  if (academicYear !== 'ALL' && od.academic_year && od.academic_year !== academicYear) {
    return false;
  }
  if (semester === 'ALL') return true;

  const { startDate, endDate, isCustom } = getTermRange(
    academicYear === 'ALL' ? '2026-2027' : academicYear,
    semester,
    customTerms
  );
  if (isCustom && od.from_date) {
    return od.from_date >= startDate && od.from_date <= endDate;
  }
  if (od.semester && od.semester !== semester) {
    return false;
  }
  return true;
}

export function matchesTermLeave(
  leave: LeaveApplication,
  academicYear: string,
  semester: string,
  customTerms: AcademicTermConfig[] = []
): boolean {
  if (semester === 'ALL') return true;

  const { startDate, endDate, isCustom } = getTermRange(
    academicYear === 'ALL' ? '2026-2027' : academicYear,
    semester,
    customTerms
  );
  const leaveDate = leave.on_date || leave.from_date;
  if (isCustom && leaveDate) {
    return leaveDate >= startDate && leaveDate <= endDate;
  }
  if (leave.semester && leave.semester !== semester) {
    return false;
  }
  return true;
}

export function matchesTermInternship(
  internship: Internship,
  academicYear: string,
  semester: string,
  customTerms: AcademicTermConfig[] = []
): boolean {
  if (semester === 'ALL' && academicYear === 'ALL') return true;
  if (!internship.start_date) return true;

  const { startDate, endDate } = getTermRange(
    academicYear === 'ALL' ? '2026-2027' : academicYear,
    semester,
    customTerms
  );
  const today = new Date().toISOString().split('T')[0];
  const effectiveEnd =
    internship.status === 'Ongoing' || !internship.end_date
      ? today > endDate
        ? today
        : endDate
      : internship.end_date;

  return internship.start_date <= endDate && effectiveEnd >= startDate;
}
