// The signed-in person, shared by every portal module. Roles are checked with hasRole-style
// helpers over the full list; never read only the first role.
export const APP_ROLES = ["student", "library_staff", "finance_staff", "admin"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export type Account = {
  userId: string;
  fullName: string;
  email: string;
  studentId: string | null;
  staffId: string | null;
  programme: string | null;
  yearOfStudy: number | null;
  createdAt: string;
  roles: AppRole[];
};

export const ROLE_LABELS: Record<AppRole, string> = {
  student: "Student",
  library_staff: "Library staff",
  finance_staff: "Finance staff",
  admin: "Administrator",
};

export const isAppRole = (value: unknown): value is AppRole =>
  typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);

export const hasRole = (roles: readonly AppRole[], role: AppRole): boolean => roles.includes(role);

/** Library counter tools: library staff and admins only. Finance staff are not included. */
export const canUseLibraryCounter = (roles: readonly AppRole[]): boolean =>
  hasRole(roles, "library_staff") || hasRole(roles, "admin");

/** Only admins assign library_staff, finance_staff or admin. */
export const canManageRoles = (roles: readonly AppRole[]): boolean => hasRole(roles, "admin");

/** 2-digit intake year + 3-letter faculty code + 5 digits, e.g. 24UEB01176. */
export const STUDENT_ID_PATTERN = /^\d{2}[A-Z]{3}\d{5}$/;
export const isStudentId = (value: string): boolean => STUDENT_ID_PATTERN.test(value);

/** Browser data saved before accounts existed belongs to this student. */
export const LEGACY_OWNER_STUDENT_ID = "24UEB01176";
export const isLegacyOwner = (account: Pick<Account, "studentId">): boolean =>
  account.studentId === LEGACY_OWNER_STUDENT_ID;

export const portalId = (account: Pick<Account, "studentId" | "staffId">): string =>
  account.studentId ?? account.staffId ?? "—";
export const portalIdLabel = (account: Pick<Account, "studentId">): string =>
  account.studentId ? "Student ID" : "Staff ID";

export const roleSummary = (roles: readonly AppRole[]): string =>
  APP_ROLES.filter((role) => roles.includes(role))
    .map((role) => ROLE_LABELS[role])
    .join(" · ");

/** "BSc Computer Science, year 2" for students; the role names for staff without a programme. */
export function studyLine(account: Pick<Account, "programme" | "yearOfStudy" | "roles">): string {
  const parts = [account.programme, account.yearOfStudy ? `year ${account.yearOfStudy}` : null].filter(Boolean);
  return parts.length ? parts.join(", ") : roleSummary(account.roles);
}

export function initialsOf(fullName: string): string {
  const letters = fullName.trim().split(/\s+/).map((part) => part[0] ?? "").join("");
  return letters.slice(0, 2).toUpperCase() || "?";
}

/** Name used in greetings. Family-name-first names of three or more words drop the first word (Chew Zi Jing → Zi Jing). */
export function givenName(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 3) return words.slice(1).join(" ");
  return words[0] ?? "there";
}
