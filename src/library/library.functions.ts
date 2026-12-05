import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { accountStatus, isDueSoon, overdueDays } from "./rules";
import type {
  CopyStatus,
  FineKind,
  HoldStatus,
  LibraryBook,
  LibraryFine,
  LibraryHold,
  LibraryLoan,
  LibraryPayment,
  LibraryProfile,
  LibraryRole,
  LibrarySession,
  LibrarySummary,
  StaffLibraryData,
  StaffStudentData,
  StudentLibraryData,
} from "./types";

type Client = SupabaseClient<Database>;
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type RawCopy = {
  id: string;
  book_id?: string;
  copy_code: string;
  status: CopyStatus;
  current_borrower: string | null;
  due_date: string | null;
};
type RawBook = {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  description: string;
  library_copies: RawCopy[];
};
type RawHold = {
  id: string;
  book_id: string;
  student_id: string;
  status: HoldStatus;
  requested_at: string;
  ready_at: string | null;
  expires_on: string | null;
  closed_at: string | null;
  library_books: { title: string; author: string } | null;
  library_copies: { copy_code: string } | null;
  profiles?: { full_name: string; student_id: string | null } | null;
};
type RawLoan = {
  id: string;
  book_id: string;
  student_id: string;
  issued_at: string;
  due_date: string;
  renewals_used: number;
  returned_at: string | null;
  closed_at: string | null;
  close_reason: "returned" | "lost" | null;
  library_books: { title: string } | null;
  library_copies: { copy_code: string } | null;
  profiles?: { full_name: string; student_id: string | null } | null;
};
type RawFine = {
  id: string;
  kind: FineKind;
  amount: number;
  paid_amount: number;
  created_at: string;
  library_loans: {
    library_books: { title: string } | null;
    library_copies: { copy_code: string } | null;
  } | null;
};
type RawPayment = {
  id: string;
  amount: number;
  paid_at: string;
  library_fines: {
    kind: FineKind;
    library_loans: { library_books: { title: string } | null } | null;
  } | null;
};

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function mapProfile(row: ProfileRow): LibraryProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    studentId: row.student_id,
    staffId: row.staff_id,
  };
}

/** Whether a user holds a role. The database answers, so every role a user holds is considered. */
async function hasRole(supabase: Client, userId: string, role: LibraryRole): Promise<boolean> {
  const result = await supabase.rpc("has_role", { _user_id: userId, _role: role });
  fail(result.error);
  return result.data === true;
}

async function readSession(supabase: Client, userId: string): Promise<LibrarySession> {
  const [dateResult, profileResult, roleResult] = await Promise.all([
    supabase.rpc("library_prepare"),
    supabase.from("profiles").select("*").eq("id", userId).single(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ]);
  fail(dateResult.error);
  fail(profileResult.error);
  fail(roleResult.error);
  const roles = (roleResult.data ?? []).map((row) => row.role as LibraryRole);
  if (!dateResult.data || !profileResult.data || roles.length === 0)
    throw new Error("Your library profile is not ready yet.");
  return {
    profile: mapProfile(profileResult.data),
    roles,
    currentDate: dateResult.data,
  };
}

/** Library counter tools are for library staff and admins. Finance staff are not included. */
async function assertStaff(supabase: Client, userId: string): Promise<void> {
  const [libraryStaff, admin] = await Promise.all([
    hasRole(supabase, userId, "library_staff"),
    hasRole(supabase, userId, "admin"),
  ]);
  if (!libraryStaff && !admin) throw new Error("Library staff access is required.");
}

async function assertStudent(supabase: Client, userId: string): Promise<void> {
  if (!(await hasRole(supabase, userId, "student"))) throw new Error("A student account is required.");
}

async function loadBooks(supabase: Client): Promise<LibraryBook[]> {
  const result = await supabase
    .from("library_books")
    .select(
      "id,isbn,title,author,category,description,library_copies(id,book_id,copy_code,status,current_borrower,due_date)",
    )
    .order("title");
  fail(result.error);
  return ((result.data ?? []) as unknown as RawBook[]).map((book) => ({
    id: book.id,
    isbn: book.isbn,
    title: book.title,
    author: book.author,
    category: book.category,
    description: book.description,
    copies: (book.library_copies ?? [])
      .map((copy) => ({
        id: copy.id,
        bookId: book.id,
        bookTitle: book.title,
        copyCode: copy.copy_code,
        status: copy.status,
        currentBorrower: copy.current_borrower,
        dueDate: copy.due_date,
      }))
      .sort((a, b) => a.copyCode.localeCompare(b.copyCode)),
  }));
}

function mapLoan(row: RawLoan, currentDate: string): LibraryLoan {
  return {
    id: row.id,
    bookId: row.book_id,
    bookTitle: row.library_books?.title ?? "Unknown title",
    copyCode: row.library_copies?.copy_code ?? "Unknown copy",
    studentId: row.student_id,
    ...(row.profiles?.full_name ? { studentName: row.profiles.full_name } : {}),
    ...(row.profiles?.student_id ? { studentNumber: row.profiles.student_id } : {}),
    issuedAt: row.issued_at,
    dueDate: row.due_date,
    renewalsUsed: row.renewals_used,
    renewalsRemaining: 2 - row.renewals_used,
    returnedAt: row.returned_at,
    closedAt: row.closed_at,
    closeReason: row.close_reason,
    overdueDays: overdueDays(row.due_date, row.closed_at?.slice(0, 10) ?? currentDate),
  };
}

function mapHold(row: RawHold, positions: Map<string, number>): LibraryHold {
  return {
    id: row.id,
    bookId: row.book_id,
    bookTitle: row.library_books?.title ?? "Unknown title",
    author: row.library_books?.author ?? "",
    copyCode: row.library_copies?.copy_code ?? null,
    status: row.status,
    requestedAt: row.requested_at,
    readyAt: row.ready_at,
    expiresOn: row.expires_on,
    closedAt: row.closed_at,
    queuePosition: positions.get(row.id) ?? null,
    studentId: row.student_id,
    ...(row.profiles?.full_name ? { studentName: row.profiles.full_name } : {}),
    ...(row.profiles?.student_id ? { studentNumber: row.profiles.student_id } : {}),
  };
}

function mapFine(row: RawFine): LibraryFine {
  return {
    id: row.id,
    kind: row.kind,
    amount: Number(row.amount),
    paidAmount: Number(row.paid_amount),
    outstanding: Number((Number(row.amount) - Number(row.paid_amount)).toFixed(2)),
    bookTitle: row.library_loans?.library_books?.title ?? "Library item",
    copyCode: row.library_loans?.library_copies?.copy_code ?? "",
    createdAt: row.created_at,
  };
}

function mapPayment(row: RawPayment): LibraryPayment {
  return {
    id: row.id,
    amount: Number(row.amount),
    paidAt: row.paid_at,
    kind: row.library_fines?.kind ?? "overdue",
    bookTitle: row.library_fines?.library_loans?.library_books?.title ?? "Library item",
  };
}

function staffQueuePositions(rows: RawHold[]): Map<string, number> {
  const positions = new Map<string, number>();
  const byBook = new Map<string, RawHold[]>();
  for (const hold of rows.filter((row) => row.status === "waiting")) {
    byBook.set(hold.book_id, [...(byBook.get(hold.book_id) ?? []), hold]);
  }
  for (const holds of byBook.values()) {
    holds.sort((a, b) => a.requested_at.localeCompare(b.requested_at) || a.id.localeCompare(b.id));
    holds.forEach((hold, index) => positions.set(hold.id, index + 1));
  }
  return positions;
}

function summaryFor(
  currentDate: string,
  loans: LibraryLoan[],
  holds: LibraryHold[],
  fines: LibraryFine[],
): LibrarySummary {
  const activeLoans = loans.filter((loan) => !loan.closedAt);
  const activeHolds = holds.filter((hold) => hold.status === "waiting" || hold.status === "ready");
  const outstandingFines = Number(
    fines.reduce((sum, fine) => sum + fine.outstanding, 0).toFixed(2),
  );
  return {
    overdue: activeLoans.filter((loan) => loan.overdueDays > 0).length,
    dueSoon: activeLoans.filter((loan) => isDueSoon(loan.dueDate, currentDate)).length,
    readyHolds: activeHolds.filter((hold) => hold.status === "ready").length,
    activeLoans: activeLoans.length,
    activeHolds: activeHolds.length,
    outstandingFines,
    accountStatus: accountStatus(outstandingFines),
  };
}

async function loadStudentRecords(supabase: Client, studentId: string, currentDate: string) {
  const [loanResult, holdResult, fineResult, paymentResult, positionResult] = await Promise.all([
    supabase
      .from("library_loans")
      .select("*,library_books(title),library_copies(copy_code)")
      .eq("student_id", studentId)
      .order("issued_at", { ascending: false }),
    supabase
      .from("library_holds")
      .select("*,library_books(title,author),library_copies(copy_code)")
      .eq("student_id", studentId)
      .order("requested_at", { ascending: false }),
    supabase
      .from("library_fines")
      .select("*,library_loans(library_books(title),library_copies(copy_code))")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("library_payments")
      .select("*,library_fines(kind,library_loans(library_books(title)))")
      .eq("student_id", studentId)
      .order("paid_at", { ascending: false }),
    supabase.rpc("library_queue_positions"),
  ]);
  fail(loanResult.error);
  fail(holdResult.error);
  fail(fineResult.error);
  fail(paymentResult.error);
  fail(positionResult.error);
  const positions = new Map(
    (positionResult.data ?? []).map((row) => [row.hold_id, row.queue_position]),
  );
  return {
    loans: ((loanResult.data ?? []) as unknown as RawLoan[]).map((row) =>
      mapLoan(row, currentDate),
    ),
    holds: ((holdResult.data ?? []) as unknown as RawHold[]).map((row) => mapHold(row, positions)),
    fines: ((fineResult.data ?? []) as unknown as RawFine[]).map(mapFine),
    payments: ((paymentResult.data ?? []) as unknown as RawPayment[]).map(mapPayment),
  };
}

async function loadStaffActivity(supabase: Client, currentDate: string) {
  const [loanResult, holdResult] = await Promise.all([
    supabase
      .from("library_loans")
      .select("*,library_books(title),library_copies(copy_code),profiles(full_name,student_id)")
      .order("issued_at", { ascending: false }),
    supabase
      .from("library_holds")
      .select(
        "*,library_books(title,author),library_copies(copy_code),profiles(full_name,student_id)",
      )
      .order("requested_at", { ascending: false }),
  ]);
  fail(loanResult.error);
  fail(holdResult.error);
  const rawHolds = (holdResult.data ?? []) as unknown as RawHold[];
  return {
    loans: ((loanResult.data ?? []) as unknown as RawLoan[]).map((row) =>
      mapLoan(row, currentDate),
    ),
    holds: rawHolds.map((row) => mapHold(row, staffQueuePositions(rawHolds))),
  };
}

async function loadFinancials(supabase: Client, studentId: string) {
  const [fineResult, paymentResult] = await Promise.all([
    supabase
      .from("library_fines")
      .select("*,library_loans(library_books(title),library_copies(copy_code))")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("library_payments")
      .select("*,library_fines(kind,library_loans(library_books(title)))")
      .eq("student_id", studentId)
      .order("paid_at", { ascending: false }),
  ]);
  fail(fineResult.error);
  fail(paymentResult.error);
  return {
    fines: ((fineResult.data ?? []) as unknown as RawFine[]).map(mapFine),
    payments: ((paymentResult.data ?? []) as unknown as RawPayment[]).map(mapPayment),
  };
}

export const getLibrarySession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<LibrarySession> =>
    readSession(context.supabase, context.userId),
  );

export const getStudentLibrary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StudentLibraryData> => {
    await assertStudent(context.supabase, context.userId);
    const session = await readSession(context.supabase, context.userId);
    const [books, records] = await Promise.all([
      loadBooks(context.supabase),
      loadStudentRecords(context.supabase, context.userId, session.currentDate),
    ]);
    return {
      ...session,
      books,
      ...records,
      summary: summaryFor(session.currentDate, records.loans, records.holds, records.fines),
    };
  });

export const getStaffLibrary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StaffLibraryData> => {
    await assertStaff(context.supabase, context.userId);
    const session = await readSession(context.supabase, context.userId);
    const [books, activity] = await Promise.all([
      loadBooks(context.supabase),
      loadStaffActivity(context.supabase, session.currentDate),
    ]);
    return { ...session, books, ...activity };
  });

export const lookupLibraryStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      studentId: z
        .string()
        .trim()
        .min(3)
        .max(20)
        .regex(/^[A-Za-z0-9-]+$/),
    }),
  )
  .handler(async ({ data, context }): Promise<StaffStudentData> => {
    await assertStaff(context.supabase, context.userId);
    const session = await readSession(context.supabase, context.userId);
    const profileResult = await context.supabase
      .from("profiles")
      .select("*")
      .eq("student_id", data.studentId.toUpperCase())
      .maybeSingle();
    fail(profileResult.error);
    const profile = profileResult.data;
    if (!profile) throw new Error("No student was found with that Student ID.");
    const [activity, financials] = await Promise.all([
      loadStaffActivity(context.supabase, session.currentDate),
      loadFinancials(context.supabase, profile.id),
    ]);
    const loans = activity.loans.filter((loan) => loan.studentId === profile.id);
    const holds = activity.holds.filter((hold) => hold.studentId === profile.id);
    return {
      profile: mapProfile(profile),
      currentDate: session.currentDate,
      loans,
      holds,
      ...financials,
      summary: summaryFor(session.currentDate, loans, holds, financials.fines),
    };
  });

export const reserveLibraryBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      bookId: z.string().regex(/^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$/),
    }),
  )
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("library_reserve", { p_book_id: data.bookId });
    fail(result.error);
    return result.data;
  });

export const cancelLibraryHold = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      holdId: z.string().regex(/^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$/),
    }),
  )
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("library_cancel_hold", { p_hold_id: data.holdId });
    fail(result.error);
    return result.data;
  });

export const renewLibraryLoan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      loanId: z.string().regex(/^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$/),
    }),
  )
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("library_renew_loan", { p_loan_id: data.loanId });
    fail(result.error);
    return result.data;
  });

export const payLibraryFines = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await context.supabase.rpc("library_pay_fines");
    fail(result.error);
    return result.data;
  });

export const issueLibraryLoan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      studentId: z.string().trim().min(3).max(20),
      copyCode: z.string().trim().min(3).max(40),
    }),
  )
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("library_issue_loan", {
      p_student_number: data.studentId,
      p_copy_code: data.copyCode,
    });
    fail(result.error);
    return result.data;
  });

export const returnLibraryCopy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ copyCode: z.string().trim().min(3).max(40) }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("library_return_copy", {
      p_copy_code: data.copyCode,
    });
    fail(result.error);
    return result.data;
  });

export const markLibraryCopy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      copyCode: z.string().trim().min(3).max(40),
      status: z.enum(["lost", "damaged"]),
      replacementFee: z.number().positive().max(100000).nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("library_mark_copy", {
      p_copy_code: data.copyCode,
      p_status: data.status,
      ...(data.replacementFee === null ? {} : { p_replacement_fee: data.replacementFee }),
    });
    fail(result.error);
    return result.data;
  });

export const skipLibraryDays = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ days: z.number().int().min(1).max(365) }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("library_skip_days", { p_days: data.days });
    fail(result.error);
    return result.data;
  });

export const updateLibraryProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ fullName: z.string().trim().min(2).max(100) }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase
      .from("profiles")
      // Students may change only their full name; the database refuses any other column.
      .update({ full_name: data.fullName })
      .eq("id", context.userId);
    fail(result.error);
    return { success: true, fullName: data.fullName };
  });
