import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Calculator, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ACADEMIC, COURSES } from "./mock";
import {
  CALCULATOR_ROW_COUNT,
  CREDIT_HOUR_OPTIONS,
  GRADE_OPTIONS,
  calculateGpaSummary,
  computeRow,
  createEmptyRows,
  prefillRowsFromCourses,
  validatePriorInputs,
  type CalculatorRow,
  type GpaCalculationResult,
  type GradeCode,
} from "./gpa";

const fmt = (value: number | null, digits = 2) => (value === null ? "—" : value.toFixed(digits));

export function GpaCalculatorPage() {
  const [priorCgpa, setPriorCgpa] = useState(ACADEMIC.gpa.toFixed(2));
  const [priorCredits, setPriorCredits] = useState(String(ACADEMIC.creditsEarned));
  const [rows, setRows] = useState<CalculatorRow[]>(() => prefillRowsFromCourses(COURSES, CALCULATOR_ROW_COUNT));
  const [result, setResult] = useState<GpaCalculationResult | null>(() =>
    calculateGpaSummary(prefillRowsFromCourses(COURSES, CALCULATOR_ROW_COUNT), ACADEMIC.gpa, ACADEMIC.creditsEarned),
  );
  const [submittedError, setSubmittedError] = useState<string | null>(null);

  const validation = useMemo(() => validatePriorInputs(priorCgpa, priorCredits), [priorCgpa, priorCredits]);
  const enrolledCredits = useMemo(() => COURSES.reduce((sum, c) => sum + c.credits, 0), []);

  const updateRow = (index: number, patch: Partial<Pick<CalculatorRow, "grade" | "credits">>) => {
    setRows((prev) => prev.map((r) => (r.index === index ? { ...r, ...patch } : r)));
  };

  const handleCalculate = () => {
    if (!validation.valid) {
      setSubmittedError(validation.cgpaError ?? validation.creditsError);
      setResult(null);
      return;
    }
    setSubmittedError(null);
    setResult(calculateGpaSummary(rows, validation.priorCgpa, validation.priorCredits));
  };

  const handlePrefill = () => {
    const nextRows = prefillRowsFromCourses(COURSES, CALCULATOR_ROW_COUNT);
    setPriorCgpa(ACADEMIC.gpa.toFixed(2));
    setPriorCredits(String(ACADEMIC.creditsEarned));
    setRows(nextRows);
    setSubmittedError(null);
    setResult(calculateGpaSummary(nextRows, ACADEMIC.gpa, ACADEMIC.creditsEarned));
  };

  const handleClear = () => {
    setPriorCgpa("");
    setPriorCredits("");
    setRows(createEmptyRows(CALCULATOR_ROW_COUNT));
    setSubmittedError(null);
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 lg:px-8">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-navy hover:text-brand">
            <ArrowLeft className="size-4" /> Back to Dashboard
          </Link>
          <span className="font-display text-lg uppercase tracking-tight text-navy">UTAR GPA &amp; CGPA Calculator</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-5 py-8 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">FEGT Grading System</p>
            <h1 className="font-display text-3xl uppercase tracking-tight text-navy sm:text-4xl">
              Trimester GPA &amp; Cumulative CGPA Calculator
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Pre-fill your Year 2 Trimester 1 courses or simulate up to 15 subjects for what-if planning.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handlePrefill}>
              <Sparkles className="size-4" /> Pre-fill Current Trimester ({enrolledCredits.toFixed(1)} cr)
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
              <RotateCcw className="size-4" /> Clear all
            </Button>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section aria-label="GPA calculator form" className="min-w-0 rounded-lg border border-border bg-card p-5 sm:p-6">
            <div className="grid max-w-md gap-3 pb-6">
              <div className="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                <label htmlFor="prior-cgpa" className="text-sm font-medium italic text-brand">Current CGPA:</label>
                <input
                  id="prior-cgpa"
                  type="text"
                  inputMode="decimal"
                  value={priorCgpa}
                  onChange={(e) => setPriorCgpa(e.target.value)}
                  placeholder="0.00 – 4.00"
                  aria-invalid={Boolean(validation.cgpaError)}
                  className="h-9 w-36 rounded-md border border-input bg-background px-3 text-sm tabular-nums outline-hidden focus:border-navy"
                />
              </div>
              {validation.cgpaError && <p role="alert" className="text-xs text-destructive">{validation.cgpaError}</p>}

              <div className="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3">
                <label htmlFor="prior-credits" className="text-sm font-medium italic text-brand">Total credit hours:</label>
                <input
                  id="prior-credits"
                  type="text"
                  inputMode="numeric"
                  value={priorCredits}
                  onChange={(e) => setPriorCredits(e.target.value)}
                  placeholder="Prior credits"
                  aria-invalid={Boolean(validation.creditsError)}
                  className="h-9 w-36 rounded-md border border-input bg-background px-3 text-sm tabular-nums outline-hidden focus:border-navy"
                />
              </div>
              {validation.creditsError && <p role="alert" className="text-xs text-destructive">{validation.creditsError}</p>}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-separate border-spacing-y-2 text-sm">
                <thead>
                  <tr className="text-left italic text-brand">
                    <th className="w-24 pr-2 font-medium">No.</th>
                    <th className="pr-2 font-medium">Grade</th>
                    <th className="w-24 pr-2 font-medium">Point</th>
                    <th className="w-6 text-center font-medium">*</th>
                    <th className="pr-2 font-medium">Credit Hours</th>
                    <th className="w-6 text-center font-medium">=</th>
                    <th className="w-28 font-medium">Grade Points</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const calc = computeRow(row);
                    return (
                      <tr key={row.index} className={calc.excluded ? "opacity-65" : undefined}>
                        <td className="pr-2 align-middle">
                          <span className="font-medium italic text-brand">{row.index}</span>
                          {row.courseCode && (
                            <span className="ml-2 block text-[11px] font-medium not-italic text-navy" title={row.courseTitle}>
                              {row.courseCode}
                            </span>
                          )}
                        </td>
                        <td className="pr-2">
                          <select
                            aria-label={`Row ${row.index} grade`}
                            value={row.grade}
                            onChange={(e) => updateRow(row.index, { grade: e.target.value as GradeCode | "" })}
                            className="h-9 w-full min-w-[130px] rounded-md border border-input bg-secondary/50 px-2.5 text-sm outline-hidden focus:border-navy"
                          >
                            <option value="">Select</option>
                            {GRADE_OPTIONS.map((g) => (
                              <option key={g.code} value={g.code}>{g.label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="pr-2">
                          <output aria-label={`Row ${row.index} point`} className="flex h-9 items-center rounded-md border border-input bg-muted/40 px-2.5 tabular-nums text-foreground">
                            {calc.excluded ? "Excl." : calc.point !== null ? calc.point.toFixed(2) : ""}
                          </output>
                        </td>
                        <td className="text-center font-medium text-brand">*</td>
                        <td className="pr-2">
                          <select
                            aria-label={`Row ${row.index} credit hours`}
                            value={row.credits === "" ? "" : String(row.credits)}
                            onChange={(e) => updateRow(row.index, { credits: e.target.value === "" ? "" : Number(e.target.value) })}
                            className="h-9 w-full min-w-[96px] rounded-md border border-input bg-secondary/50 px-2.5 text-sm outline-hidden focus:border-navy"
                          >
                            <option value="">Select</option>
                            {CREDIT_HOUR_OPTIONS.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </td>
                        <td className="text-center font-medium text-brand">=</td>
                        <td>
                          <output aria-label={`Row ${row.index} grade points`} className="flex h-9 items-center rounded-md border border-input bg-muted/40 px-2.5 tabular-nums text-foreground">
                            {calc.excluded ? "—" : calc.gradePoints !== null ? calc.gradePoints.toFixed(2) : ""}
                          </output>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={6} />
                    <td className="pt-2">
                      <Button type="button" onClick={handleCalculate} className="w-full bg-navy text-navy-foreground hover:bg-navy/90">
                        <Calculator className="size-4" /> Calculate
                      </Button>
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="pt-3 font-medium italic text-brand">Sum</td>
                    <td className="pr-2 pt-3">
                      <output aria-label="Total credit hours" className="flex h-9 items-center rounded-md border border-input bg-muted/50 px-2.5 font-semibold tabular-nums">
                        {result ? result.totalCreditHours.toFixed(1) : ""}
                      </output>
                    </td>
                    <td />
                    <td className="pt-3">
                      <output aria-label="Total grade points" className="flex h-9 items-center rounded-md border border-input bg-muted/50 px-2.5 font-semibold tabular-nums">
                        {result ? result.totalGradePoints.toFixed(2) : ""}
                      </output>
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={6} className="pt-1 font-medium italic text-brand">GPA</td>
                    <td className="pt-1">
                      <output aria-label="Trimester GPA" className="flex h-9 items-center rounded-md border border-navy/40 bg-secondary px-2.5 font-semibold tabular-nums text-navy">
                        {result ? fmt(result.trimesterGpa, 2) : ""}
                      </output>
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={6} className="pt-1 font-medium italic text-brand">CGPA</td>
                    <td className="pt-1">
                      <output aria-label="Cumulative CGPA" className="flex h-9 items-center rounded-md border border-brand/40 bg-secondary px-2.5 font-semibold tabular-nums text-brand">
                        {result ? fmt(result.cumulativeCgpa, 2) : ""}
                      </output>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {submittedError && <p role="alert" className="mt-4 text-sm font-medium text-destructive">{submittedError}</p>}
          </section>

          <aside className="space-y-6">
            <section aria-label="Academic standing summary" className="rounded-lg border border-border bg-card p-5">
              <h2 className="border-b border-border pb-2 font-display text-xl uppercase tracking-tight text-navy">
                Standing Summary
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Trimester GPA</dt>
                  <dd className="font-display text-2xl text-navy tabular-nums">{result ? fmt(result.trimesterGpa, 2) : "—"}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Cumulative CGPA</dt>
                  <dd className="font-display text-2xl text-brand tabular-nums">{result ? fmt(result.cumulativeCgpa, 2) : "—"}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <dt className="text-muted-foreground">Honours Classification</dt>
                  <dd className="rounded bg-navy px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-navy-foreground">
                    {result?.honours ?? "Pending"}
                  </dd>
                </div>
                {result && result.excludedCreditHours > 0 && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <dt>Excluded units (PS / P / Exempted)</dt>
                    <dd className="tabular-nums">{result.excludedCreditHours.toFixed(1)} cr</dd>
                  </div>
                )}
              </dl>
              <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">Degree Honours Scale</p>
                <ul className="mt-1.5 space-y-1">
                  <li className="flex justify-between"><span>Distinction</span><span className="tabular-nums">&ge; 3.67</span></li>
                  <li className="flex justify-between"><span>Merit</span><span className="tabular-nums">3.00 – 3.66</span></li>
                  <li className="flex justify-between"><span>Honours</span><span className="tabular-nums">2.00 – 2.99</span></li>
                </ul>
              </div>
            </section>

            <section aria-label="Year 2 Trimester 1 courses" className="rounded-lg border border-border bg-card p-5">
              <h2 className="border-b border-border pb-2 font-display text-xl uppercase tracking-tight text-navy">
                Year 2 Trimester 1
              </h2>
              <ul className="mt-3 divide-y divide-border text-xs">
                {COURSES.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-navy">{c.code}</p>
                      <p className="truncate text-muted-foreground">{c.title}</p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums">{c.credits.toFixed(1)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-xs font-semibold">
                <span>Total Credit Hours</span>
                <span className="tabular-nums">{enrolledCredits.toFixed(1)}</span>
              </div>
            </section>
          </aside>
        </div>

        <section aria-label="UTAR GPA calculation rules" className="rounded-lg border border-border bg-muted/40 p-5 text-xs leading-relaxed text-foreground">
          <ul className="space-y-2.5 font-medium italic">
            <li>
              # GPA for each semester is calculated by summing the products of the grade points and credit hours for each subject and then dividing the result by the total credit hours of the trimester.
            </li>
            <li>
              # Cumulative Grade Point Average (CGPA) is the product of the grade points and credit hours for each subject taken in the current and all previous trimesters divided by the total number of credit hours taken in the current and all previous trimesters.
            </li>
            <li>
              # The calculation of GPA and CGPA does not include the results or credit hours of the following units which have no contribution to the GPA or CGPA:
              <ul className="mt-1.5 list-disc space-y-1 pl-6">
                <li>Units with a grade of PS</li>
                <li>Units, if not completed, with a grade of P</li>
                <li>Exempted units</li>
              </ul>
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}