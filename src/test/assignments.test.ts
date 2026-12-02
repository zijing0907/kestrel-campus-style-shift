import { describe, expect, it } from "vitest";
import {
  ASSIGNMENTS, canSubmit, courseAverage, fileProblem, formatWhen, simulatedNow, submit, timeLeft, type Assignment,
} from "@/portal/assignments";

// as2 "Project management plan" is due 2026-12-10T23:59:59 local time.
const as2 = ASSIGNMENTS.find((a) => a.id === "as2") as Assignment;
const file = (submittedAt: string) => ({ fileName: "plan.pdf", size: 2048, submittedAt: new Date(submittedAt).toISOString() });
const status = (list: Assignment[], id: string) => list.find((a) => a.id === id)?.status;

describe("assignments", () => {
  it("accepts a file before the deadline and keeps its details", () => {
    const after = submit(ASSIGNMENTS, "as2", file("2026-12-10T23:59:59"));
    expect(status(after, "as2")).toBe("submitted");
    expect(after.find((a) => a.id === "as2")?.submission?.fileName).toBe("plan.pdf");
  });

  it("refuses a file one second after the deadline", () => {
    expect(status(submit(ASSIGNMENTS, "as2", file("2026-12-11T00:00:00")), "as2")).toBe("open");
  });

  it("lets a submission be replaced until the deadline, but not after", () => {
    const first = submit(ASSIGNMENTS, "as2", file("2026-12-01T10:00:00"));
    const replaced = submit(first, "as2", { ...file("2026-12-09T10:00:00"), fileName: "plan-v2.pdf" });
    expect(replaced.find((a) => a.id === "as2")?.submission?.fileName).toBe("plan-v2.pdf");
    const late = submit(replaced, "as2", { ...file("2026-12-12T10:00:00"), fileName: "plan-v3.pdf" });
    expect(late.find((a) => a.id === "as2")?.submission?.fileName).toBe("plan-v2.pdf");
  });

  it("never changes graded work", () => {
    expect(status(submit(ASSIGNMENTS, "as1", file("2026-09-01T10:00:00")), "as1")).toBe("graded");
    expect(canSubmit(ASSIGNMENTS[0] as Assignment, new Date(2026, 8, 1))).toBe(false);
  });

  it("checks file type and size", () => {
    expect(fileProblem({ name: "Report.PDF", size: 1000 })).toBeNull();
    expect(fileProblem({ name: "virus.exe", size: 1000 })).toMatch(/isn't accepted/);
    expect(fileProblem({ name: "noextension", size: 1000 })).toMatch(/isn't accepted/);
    expect(fileProblem({ name: "empty.pdf", size: 0 })).toMatch(/empty/);
    expect(fileProblem({ name: "huge.zip", size: 21 * 1024 * 1024 })).toMatch(/20 MB/);
  });

  it("shows deadlines and time left in local time", () => {
    expect(formatWhen(new Date(as2.due))).toBe("10 Dec 2026, 23:59");
    expect(timeLeft(as2, new Date(2026, 11, 9, 17, 0))).toBe("Closes in 1 day 6 hours");
    expect(timeLeft(as2, new Date(2026, 11, 10, 23, 15))).toBe("Closes in 44 minutes");
  });

  it("pins the clock from ?now= and ignores anything it can't read", () => {
    const real = new Date(2026, 11, 2, 13, 0);
    expect(simulatedNow("2026-12-11T09:30", real)).toEqual(new Date(2026, 11, 11, 9, 30));
    expect(simulatedNow("2026-12-11", real)).toEqual(new Date(2026, 11, 11));
    expect(simulatedNow("09:30", real)).toEqual(new Date(2026, 11, 2, 9, 30));
    expect(simulatedNow("soon", real)).toBe(real);
    expect(simulatedNow(undefined, real)).toBe(real);
  });

  it("average uses graded work only", () => {
    expect(courseAverage(ASSIGNMENTS, "cs2104")).toBe(88);
    expect(courseAverage(ASSIGNMENTS, "cs2200")).toBeNull();
  });
});
