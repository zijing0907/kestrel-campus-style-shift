export const MAX_ACTIVE_HOLDS = 3;
export const MAX_ACTIVE_LOANS = 5;
export const LOAN_DAYS = 14;
export const HOLD_COLLECTION_DAYS = 3;
export const MAX_RENEWALS = 2;
export const FINE_RATE_RM = 0.5;
export const BLOCK_THRESHOLD_RM = 10;

function dayNumber(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!match) throw new Error(`Invalid date: ${date}`);
  return Math.floor(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86_400_000,
  );
}

export function addDays(date: string, days: number): string {
  return new Date((dayNumber(date) + days) * 86_400_000).toISOString().slice(0, 10);
}

export function overdueDays(dueDate: string, currentDate: string): number {
  return Math.max(0, dayNumber(currentDate) - dayNumber(dueDate));
}

export function isDueSoon(dueDate: string, currentDate: string): boolean {
  const days = dayNumber(dueDate) - dayNumber(currentDate);
  return days >= 0 && days <= 3;
}

export function overdueFineRM(dueDate: string, currentDate: string): number {
  return Number((overdueDays(dueDate, currentDate) * FINE_RATE_RM).toFixed(2));
}

export function accountStatus(outstandingRM: number): "Active" | "Blocked" {
  return outstandingRM > BLOCK_THRESHOLD_RM ? "Blocked" : "Active";
}

export function reservationBlockReason(input: {
  blocked: boolean;
  activeHoldCount: number;
  hasActiveHoldForBook: boolean;
  hasBookOnLoan: boolean;
  borrowableCopyCount: number;
}): string | null {
  if (input.blocked) return "Your account is blocked until outstanding fines are RM10 or less.";
  if (input.activeHoldCount >= MAX_ACTIVE_HOLDS) return "You already have 3 active holds.";
  if (input.hasActiveHoldForBook) return "You already have an active hold for this book.";
  if (input.hasBookOnLoan) return "You already have this book on loan.";
  if (input.borrowableCopyCount === 0) return "This title has no copies that can be reserved.";
  return null;
}

export function renewalBlockReason(input: {
  dueDate: string;
  currentDate: string;
  renewalsUsed: number;
  blocked: boolean;
  anotherStudentWaiting: boolean;
  otherCopyFree: boolean;
}): string | null {
  if (input.blocked) return "Your account is blocked by outstanding fines.";
  if (overdueDays(input.dueDate, input.currentDate) > 0) return "Overdue books cannot be renewed.";
  if (input.renewalsUsed >= MAX_RENEWALS) return "Both renewals have been used.";
  if (input.anotherStudentWaiting && !input.otherCopyFree)
    return "Another student is waiting and no other copy is free.";
  return null;
}
