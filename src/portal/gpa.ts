import type { Course } from "./types";

export type GradedCode = "A+" | "A" | "A-" | "B+" | "B" | "B-" | "C+" | "C" | "F";
export type ExcludedGradeCode = "PS" | "P" | "Exempted";
export type GradeCode = GradedCode | ExcludedGradeCode;

export type GradeOption = {
  code: GradeCode;
  label: string;
  point: number | null;
  excluded: boolean;
};

export const GRADE_OPTIONS: readonly GradeOption[] = [
  { code: "A+", label: "A+", point: 4.0, excluded: false },
  { code: "A", label: "A", point: 4.0, excluded: false },
  { code: "A-", label: "A-", point: 3.67, excluded: false },
  { code: "B+", label: "B+", point: 3.33, excluded: false },
  { code: "B", label: "B", point: 3.0, excluded: false },
  { code: "B-", label: "B-", point: 2.67, excluded: false },
  { code: "C+", label: "C+", point: 2.33, excluded: false },
  { code: "C", label: "C", point: 2.0, excluded: false },
  { code: "F", label: "F", point: 0.0, excluded: false },
  { code: "PS", label: "PS (Pass / Excluded)", point: null, excluded: true },
  { code: "P", label: "P (Uncompleted / Excluded)", point: null, excluded: true },
  { code: "Exempted", label: "Exempted (Excluded)", point: null, excluded: true },
] as const;

export const CREDIT_HOUR_OPTIONS = [1, 2, 3, 4, 5] as const;
export const CALCULATOR_ROW_COUNT = 15;

const GRADE_BY_CODE = new Map<string, GradeOption>(GRADE_OPTIONS.map((g) => [g.code, g]));

export function normalizeGradeCode(raw: string | null | undefined): GradeCode | "" {
  if (!raw) return "";
  const cleaned = raw.trim().replace(/\u2212/g, "-");
  const found = GRADE_BY_CODE.get(cleaned);
  return found ? found.code : "";
}

export function getGradeMeta(code: GradeCode | ""): GradeOption | null {
  if (!code) return null;
  return GRADE_BY_CODE.get(code) ?? null;
}

export type CalculatorRow = {
  index: number;
  courseCode?: string;
  courseTitle?: string;
  grade: GradeCode | "";
  credits: number | "";
};

export type RowCalculation = {
  point: number | null;
  gradePoints: number | null;
  excluded: boolean;
  included: boolean;
};

export function computeRow(row: Pick<CalculatorRow, "grade" | "credits">): RowCalculation {
  const meta = getGradeMeta(row.grade);
  if (!meta) return { point: null, gradePoints: null, excluded: false, included: false };
  if (meta.excluded) return { point: null, gradePoints: null, excluded: true, included: false };
  const credits = typeof row.credits === "number" && Number.isFinite(row.credits) && row.credits > 0 ? row.credits : null;
  const point = meta.point;
  if (point === null || credits === null) {
    return { point, gradePoints: null, excluded: false, included: false };
  }
  return {
    point,
    gradePoints: Number((point * credits).toFixed(4)),
    excluded: false,
    included: true,
  };
}

export type HonoursClassification = "Distinction" | "Merit" | "Honours" | "Below Honours";

export function classifyHonours(cgpa: number | null): HonoursClassification | null {
  if (cgpa === null || !Number.isFinite(cgpa)) return null;
  if (cgpa >= 3.67) return "Distinction";
  if (cgpa >= 3.0) return "Merit";
  if (cgpa >= 2.0) return "Honours";
  return "Below Honours";
}

export type PriorValidation = {
  priorCgpa: number;
  priorCredits: number;
  cgpaError: string | null;
  creditsError: string | null;
  valid: boolean;
};

export function validatePriorInputs(cgpaRaw: string, creditsRaw: string): PriorValidation {
  const cgpaTrim = cgpaRaw.trim();
  const creditsTrim = creditsRaw.trim();
  let priorCgpa = 0;
  let priorCredits = 0;
  let cgpaError: string | null = null;
  let creditsError: string | null = null;

  if (cgpaTrim !== "") {
    const parsed = Number(cgpaTrim);
    if (!Number.isFinite(parsed)) cgpaError = "Enter a valid number between 0.00 and 4.00.";
    else if (parsed < 0 || parsed > 4) cgpaError = "Current CGPA must be between 0.00 and 4.00.";
    else priorCgpa = parsed;
  }

  if (creditsTrim !== "") {
    const parsed = Number(creditsTrim);
    if (!Number.isFinite(parsed)) creditsError = "Enter a valid non-negative number of credit hours.";
    else if (parsed < 0) creditsError = "Prior credit hours cannot be negative.";
    else if (parsed > 300) creditsError = "Prior credit hours cannot exceed 300.";
    else priorCredits = parsed;
  }

  if (!cgpaError && !creditsError && priorCgpa > 0 && priorCredits === 0) {
    creditsError = "Enter prior credit hours when Current CGPA is provided.";
  }

  return { priorCgpa, priorCredits, cgpaError, creditsError, valid: !cgpaError && !creditsError };
}

export type GpaCalculationResult = {
  totalCreditHours: number;
  excludedCreditHours: number;
  totalGradePoints: number;
  trimesterGpa: number | null;
  cumulativeCreditHours: number;
  cumulativeGradePoints: number;
  cumulativeCgpa: number | null;
  honours: HonoursClassification | null;
};

export function calculateGpaSummary(
  rows: readonly Pick<CalculatorRow, "grade" | "credits">[],
  priorCgpa: number,
  priorCredits: number,
): GpaCalculationResult {
  let totalCreditHours = 0;
  let excludedCreditHours = 0;
  let totalGradePoints = 0;

  for (const row of rows) {
    const calc = computeRow(row);
    const credits = typeof row.credits === "number" && Number.isFinite(row.credits) && row.credits > 0 ? row.credits : 0;
    if (calc.excluded) {
      excludedCreditHours += credits;
      continue;
    }
    if (calc.included && calc.gradePoints !== null) {
      totalCreditHours += credits;
      totalGradePoints += calc.gradePoints;
    }
  }

  const trimesterGpa = totalCreditHours > 0 ? totalGradePoints / totalCreditHours : null;
  const safePriorCredits = priorCredits > 0 ? priorCredits : 0;
  const priorGradePoints = safePriorCredits > 0 ? priorCgpa * safePriorCredits : 0;
  const cumulativeCreditHours = safePriorCredits + totalCreditHours;
  const cumulativeGradePoints = priorGradePoints + totalGradePoints;
  const cumulativeCgpa = cumulativeCreditHours > 0 ? cumulativeGradePoints / cumulativeCreditHours : null;

  return {
    totalCreditHours,
    excludedCreditHours,
    totalGradePoints,
    trimesterGpa,
    cumulativeCreditHours,
    cumulativeGradePoints,
    cumulativeCgpa,
    honours: classifyHonours(cumulativeCgpa),
  };
}

export function createEmptyRows(count = CALCULATOR_ROW_COUNT): CalculatorRow[] {
  return Array.from({ length: count }, (_, i) => ({ index: i + 1, grade: "", credits: "" }));
}

export function prefillRowsFromCourses(courses: readonly Course[], count = CALCULATOR_ROW_COUNT): CalculatorRow[] {
  return Array.from({ length: count }, (_, i) => {
    const course = courses[i];
    if (!course) return { index: i + 1, grade: "", credits: "" };
    return {
      index: i + 1,
      courseCode: course.code,
      courseTitle: course.title,
      grade: normalizeGradeCode(course.grade),
      credits: course.credits,
    };
  });
}

export function summarizeEnrolledCourses(courses: readonly Course[], priorCgpa: number, priorCredits: number) {
  const enrolledCredits = courses.reduce((sum, c) => sum + c.credits, 0);
  const rows = courses.map((c) => ({ grade: normalizeGradeCode(c.grade), credits: c.credits }));
  const summary = calculateGpaSummary(rows, priorCgpa, priorCredits);
  return { ...summary, enrolledCredits };
}