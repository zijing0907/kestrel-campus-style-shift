import type { AppRole } from "@/lib/account";

export type LibraryRole = AppRole;
export type CopyStatus =
  "available" | "on_loan" | "on_hold_shelf" | "reference_only" | "lost" | "damaged";
export type HoldStatus = "waiting" | "ready" | "collected" | "cancelled" | "expired";
export type FineKind = "overdue" | "replacement";

export type LibraryProfile = {
  id: string;
  fullName: string;
  email: string;
  studentId: string | null;
  staffId: string | null;
};

export type LibrarySession = {
  profile: LibraryProfile;
  /** Every role the signed-in person holds. */
  roles: LibraryRole[];
  currentDate: string;
};

export type LibraryCopy = {
  id: string;
  copyCode: string;
  status: CopyStatus;
  currentBorrower: string | null;
  dueDate: string | null;
  bookId?: string;
  bookTitle?: string;
};

export type LibraryBook = {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  description: string;
  copies: LibraryCopy[];
};

export type LibraryHold = {
  id: string;
  bookId: string;
  bookTitle: string;
  author: string;
  copyCode: string | null;
  status: HoldStatus;
  requestedAt: string;
  readyAt: string | null;
  expiresOn: string | null;
  closedAt: string | null;
  queuePosition: number | null;
  studentId: string;
  studentName?: string;
  studentNumber?: string;
};

export type LibraryLoan = {
  id: string;
  bookId: string;
  bookTitle: string;
  copyCode: string;
  studentId: string;
  studentName?: string;
  studentNumber?: string;
  issuedAt: string;
  dueDate: string;
  renewalsUsed: number;
  renewalsRemaining: number;
  returnedAt: string | null;
  closedAt: string | null;
  closeReason: "returned" | "lost" | null;
  overdueDays: number;
};

export type LibraryFine = {
  id: string;
  kind: FineKind;
  amount: number;
  paidAmount: number;
  outstanding: number;
  bookTitle: string;
  copyCode: string;
  createdAt: string;
};

export type LibraryPayment = {
  id: string;
  amount: number;
  paidAt: string;
  kind: FineKind;
  bookTitle: string;
};

export type LibrarySummary = {
  overdue: number;
  dueSoon: number;
  readyHolds: number;
  activeLoans: number;
  activeHolds: number;
  outstandingFines: number;
  accountStatus: "Active" | "Blocked";
};

export type StudentLibraryData = LibrarySession & {
  books: LibraryBook[];
  loans: LibraryLoan[];
  holds: LibraryHold[];
  fines: LibraryFine[];
  payments: LibraryPayment[];
  summary: LibrarySummary;
};

export type StaffLibraryData = LibrarySession & {
  books: LibraryBook[];
  loans: LibraryLoan[];
  holds: LibraryHold[];
};

export type StaffStudentData = {
  profile: LibraryProfile;
  currentDate: string;
  loans: LibraryLoan[];
  holds: LibraryHold[];
  fines: LibraryFine[];
  payments: LibraryPayment[];
  summary: LibrarySummary;
};
