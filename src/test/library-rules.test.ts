import { describe, expect, it } from "vitest";
import {
  accountStatus,
  addDays,
  isDueSoon,
  overdueDays,
  overdueFineRM,
  renewalBlockReason,
  reservationBlockReason,
} from "@/library/rules";

describe("library circulation rules", () => {
  it("starts loans and collection holds for the requested number of days", () => {
    expect(addDays("2026-12-03", 14)).toBe("2026-12-17");
    expect(addDays("2026-12-03", 3)).toBe("2026-12-06");
  });

  it("charges RM0.50 for each overdue day", () => {
    expect(overdueDays("2026-12-01", "2026-12-03")).toBe(2);
    expect(overdueFineRM("2026-12-01", "2026-12-03")).toBe(1);
    expect(overdueFineRM("2026-12-04", "2026-12-03")).toBe(0);
  });

  it("blocks only when outstanding fines are greater than RM10", () => {
    expect(accountStatus(10)).toBe("Active");
    expect(accountStatus(10.01)).toBe("Blocked");
  });

  it("includes today and the next three days in due-soon items", () => {
    expect(isDueSoon("2026-12-03", "2026-12-03")).toBe(true);
    expect(isDueSoon("2026-12-06", "2026-12-03")).toBe(true);
    expect(isDueSoon("2026-12-07", "2026-12-03")).toBe(false);
  });

  it("enforces three active holds per student", () => {
    expect(
      reservationBlockReason({
        blocked: false,
        activeHoldCount: 3,
        hasActiveHoldForBook: false,
        hasBookOnLoan: false,
        borrowableCopyCount: 1,
      }),
    ).toMatch("3 active holds");
  });

  it("prevents duplicate holds and reserving a title already on loan", () => {
    expect(
      reservationBlockReason({
        blocked: false,
        activeHoldCount: 1,
        hasActiveHoldForBook: true,
        hasBookOnLoan: false,
        borrowableCopyCount: 1,
      }),
    ).toMatch("already have an active hold");
    expect(
      reservationBlockReason({
        blocked: false,
        activeHoldCount: 1,
        hasActiveHoldForBook: false,
        hasBookOnLoan: true,
        borrowableCopyCount: 1,
      }),
    ).toMatch("already have this book on loan");
  });

  it("rejects renewal of an overdue loan", () => {
    expect(
      renewalBlockReason({
        dueDate: "2026-12-02",
        currentDate: "2026-12-03",
        renewalsUsed: 0,
        blocked: false,
        anotherStudentWaiting: false,
        otherCopyFree: false,
      }),
    ).toBe("Overdue books cannot be renewed.");
  });

  it("allows renewal when another student waits but a different copy is free", () => {
    expect(
      renewalBlockReason({
        dueDate: "2026-12-10",
        currentDate: "2026-12-03",
        renewalsUsed: 0,
        blocked: false,
        anotherStudentWaiting: true,
        otherCopyFree: true,
      }),
    ).toBeNull();
  });

  it("rejects renewal when another student waits and no copy is free", () => {
    expect(
      renewalBlockReason({
        dueDate: "2026-12-10",
        currentDate: "2026-12-03",
        renewalsUsed: 0,
        blocked: false,
        anotherStudentWaiting: true,
        otherCopyFree: false,
      }),
    ).toMatch("Another student is waiting");
  });

  it("rejects a third renewal", () => {
    expect(
      renewalBlockReason({
        dueDate: "2026-12-10",
        currentDate: "2026-12-03",
        renewalsUsed: 2,
        blocked: false,
        anotherStudentWaiting: false,
        otherCopyFree: false,
      }),
    ).toBe("Both renewals have been used.");
  });
});
