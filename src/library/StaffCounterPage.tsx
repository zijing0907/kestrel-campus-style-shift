import { useState, type FormEvent, type ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookCopy,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  CopyPlus,
  Library,
  Search,
  UserSearch,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getLibrarySession,
  getStaffLibrary,
  issueLibraryLoan,
  lookupLibraryStudent,
  markLibraryCopy,
  returnLibraryCopy,
  skipLibraryDays,
} from "./library.functions";
import { canUseLibraryCounter, hasRole } from "@/lib/account";
import type { LibrarySession, StaffLibraryData, StaffStudentData } from "./types";
import {
  AccountBadge,
  CopyStatusBadge,
  EmptyLibrary,
  LibraryError,
  LibraryLoading,
  LibraryNoAccess,
  LibraryShell,
  formatDate,
  formatDateTime,
  money,
} from "./LibraryShell";

const nav = [
  { id: "counter", label: "Counter", icon: <ClipboardCheck /> },
  { id: "students", label: "Student lookup", icon: <UserSearch /> },
  { id: "copies", label: "Copies", icon: <Library /> },
];

type ActionRunner = (key: string, action: () => Promise<unknown>, success: string) => Promise<void>;

export function StaffCounterPage() {
  const sessionFn = useServerFn(getLibrarySession);
  const sessionQuery = useQuery({ queryKey: ["library-session"], queryFn: () => sessionFn() });
  if (sessionQuery.isLoading) return <LibraryLoading />;
  if (sessionQuery.isError || !sessionQuery.data)
    return <LibraryError retry={() => sessionQuery.refetch()} />;
  // Library staff and admins only; a finance_staff role alone never opens the counter.
  if (!canUseLibraryCounter(sessionQuery.data.roles)) {
    if (hasRole(sessionQuery.data.roles, "student")) return <Navigate to="/library" replace />;
    return (
      <LibraryNoAccess
        title="Library staff only"
        detail="The library counter is for library staff and administrators. Your account does not have access."
      />
    );
  }
  return <StaffCounter session={sessionQuery.data} />;
}

function StaffCounter({ session }: { session: LibrarySession }) {
  const dataFn = useServerFn(getStaffLibrary);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["staff-library"],
    queryFn: () => dataFn(),
  });
  const [active, setActive] = useState("counter");
  const [pending, setPending] = useState("");
  const queryClient = useQueryClient();
  const issue = useServerFn(issueLibraryLoan);
  const returnCopy = useServerFn(returnLibraryCopy);
  const markCopy = useServerFn(markLibraryCopy);
  const skipDays = useServerFn(skipLibraryDays);

  async function run(key: string, action: () => Promise<unknown>, success: string) {
    setPending(key);
    try {
      await action();
      toast.success(success);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["staff-library"] }),
        queryClient.invalidateQueries({ queryKey: ["library-student-lookup"] }),
      ]);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "The library action could not be completed.",
      );
    }
    setPending("");
  }

  if (isLoading) return <LibraryLoading />;
  if (isError || !data) return <LibraryError retry={() => refetch()} />;
  return (
    <LibraryShell session={session} items={nav} active={active} onSelect={setActive}>
      {active === "counter" && (
        <Counter
          data={data}
          pending={pending}
          run={run}
          issue={issue}
          returnCopy={returnCopy}
          markCopy={markCopy}
          skipDays={skipDays}
        />
      )}
      {active === "students" && <StudentLookup />}
      {active === "copies" && <Copies data={data} />}
    </LibraryShell>
  );
}

function StaffTitle({
  eyebrow,
  title,
  detail,
  action,
}: {
  eyebrow: string;
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
        <h1 className="mt-1 font-display text-4xl uppercase tracking-tight text-navy">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
      </div>
      {action}
    </div>
  );
}

function Counter({
  data,
  pending,
  run,
  issue,
  returnCopy,
  markCopy,
  skipDays,
}: {
  data: StaffLibraryData;
  pending: string;
  run: ActionRunner;
  issue: ReturnType<typeof useServerFn<typeof issueLibraryLoan>>;
  returnCopy: ReturnType<typeof useServerFn<typeof returnLibraryCopy>>;
  markCopy: ReturnType<typeof useServerFn<typeof markLibraryCopy>>;
  skipDays: ReturnType<typeof useServerFn<typeof skipLibraryDays>>;
}) {
  const activeLoans = data.loans.filter((loan) => !loan.closedAt);
  const activeHolds = data.holds
    .filter((hold) => hold.status === "waiting" || hold.status === "ready")
    .sort(
      (a, b) =>
        a.bookTitle.localeCompare(b.bookTitle) || (a.queuePosition ?? 0) - (b.queuePosition ?? 0),
    );
  return (
    <>
      <StaffTitle
        eyebrow={hasRole(data.roles, "admin") ? "Administrator access" : "Library staff"}
        title="Circulation counter"
        detail="Record physical loans and returns. Students cannot change these records."
        action={<AccountBadge status="Active" />}
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_1fr_1fr_0.85fr]">
        <IssueForm
          pending={pending}
          onSubmit={(studentId, copyCode) =>
            run(
              "issue",
              () => issue({ data: { studentId, copyCode } }),
              "Loan recorded. The 14-day due date is set.",
            )
          }
        />
        <ReturnForm
          pending={pending}
          onSubmit={(copyCode) =>
            run(
              "return",
              () => returnCopy({ data: { copyCode } }),
              "Return recorded. The waiting queue has been checked.",
            )
          }
        />
        <MarkForm
          pending={pending}
          onSubmit={(copyCode, status, replacementFee) =>
            run(
              "mark",
              () => markCopy({ data: { copyCode, status, replacementFee } }),
              `Copy marked ${status}.`,
            )
          }
        />
        <DateControl
          currentDate={data.currentDate}
          pending={pending}
          onSubmit={(days) =>
            run(
              "skip",
              () => skipDays({ data: { days } }),
              `Library date moved forward ${days} ${days === 1 ? "day" : "days"}.`,
            )
          }
        />
      </div>
      <div className="mt-7 grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
        <section className="overflow-hidden rounded-xl border bg-card shadow-none">
          <div className="flex items-center justify-between border-b p-5">
            <div>
              <h2 className="font-display text-2xl uppercase text-navy">Active loans</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {activeLoans.length} books currently out
              </p>
            </div>
            <BookOpen className="text-navy" />
          </div>
          <div className="divide-y">
            {activeLoans.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">No active loans.</p>
            ) : (
              activeLoans.map((loan) => (
                <div key={loan.id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-48 flex-1">
                    <p className="font-medium text-navy">{loan.bookTitle}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {loan.studentName} · {loan.studentNumber}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                      {loan.copyCode}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-xs font-semibold ${loan.overdueDays ? "text-destructive" : "text-navy"}`}
                    >
                      {loan.overdueDays
                        ? `${loan.overdueDays} ${loan.overdueDays === 1 ? "day" : "days"} overdue`
                        : `Due ${formatDate(loan.dueDate)}`}
                    </p>
                    <Button
                      className="mt-2"
                      size="sm"
                      variant="outline"
                      aria-label={`Return ${loan.copyCode}`}
                      disabled={pending === `return-${loan.copyCode}`}
                      onClick={() =>
                        run(
                          `return-${loan.copyCode}`,
                          () => returnCopy({ data: { copyCode: loan.copyCode } }),
                          `${loan.copyCode} returned; the queue was checked.`,
                        )
                      }
                    >
                      Return
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
        <section className="overflow-hidden rounded-xl border bg-card shadow-none">
          <div className="border-b p-5">
            <h2 className="font-display text-2xl uppercase text-navy">Active holds</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Collection shelf and waiting queues
            </p>
          </div>
          <div className="divide-y">
            {activeHolds.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">No active holds.</p>
            ) : (
              activeHolds.map((hold) => (
                <div key={hold.id} className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-navy">{hold.bookTitle}</p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${hold.status === "ready" ? "bg-brand/10 text-brand" : "bg-primary/10 text-primary"}`}
                    >
                      {hold.status === "ready" ? "Ready" : `#${hold.queuePosition}`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {hold.studentName} · {hold.studentNumber}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {hold.status === "ready"
                      ? `${hold.copyCode} · collect by ${formatDate(hold.expiresOn)}`
                      : `Requested ${formatDateTime(hold.requestedAt)}`}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </>
  );
}

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-none">
      <div className="mb-4 flex items-center gap-2 text-navy">
        {icon}
        <h2 className="font-display text-xl uppercase">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function IssueForm({
  pending,
  onSubmit,
}: {
  pending: string;
  onSubmit: (studentId: string, copyCode: string) => Promise<void>;
}) {
  const [studentId, setStudentId] = useState("");
  const [copyCode, setCopyCode] = useState("KB-DB-002");
  async function submit(e: FormEvent) {
    e.preventDefault();
    await onSubmit(studentId, copyCode);
  }
  return (
    <Panel title="Issue a loan" icon={<CopyPlus className="size-5" />}>
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="issueStudent">Student ID</Label>
          <Input
            id="issueStudent"
            placeholder="e.g. 24UEB01176"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="issueCopy">Copy ID</Label>
          <Input
            id="issueCopy"
            value={copyCode}
            onChange={(e) => setCopyCode(e.target.value)}
            required
          />
        </div>
        <Button className="w-full" disabled={pending === "issue"}>
          {pending === "issue" ? "Recording…" : "Record 14-day loan"}
        </Button>
      </form>
    </Panel>
  );
}

function ReturnForm({
  pending,
  onSubmit,
}: {
  pending: string;
  onSubmit: (copyCode: string) => Promise<void>;
}) {
  const [copyCode, setCopyCode] = useState("KB-CC-001");
  async function submit(e: FormEvent) {
    e.preventDefault();
    await onSubmit(copyCode);
  }
  return (
    <Panel title="Record a return" icon={<CheckCircle2 className="size-5" />}>
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="returnCopy">Copy ID</Label>
          <Input
            id="returnCopy"
            value={copyCode}
            onChange={(e) => setCopyCode(e.target.value)}
            required
          />
        </div>
        <p className="min-h-10 text-xs leading-5 text-muted-foreground">
          The next eligible waiting student is offered this copy automatically.
        </p>
        <Button className="w-full" variant="outline" disabled={pending === "return"}>
          {pending === "return" ? "Returning…" : "Return copy"}
        </Button>
      </form>
    </Panel>
  );
}

function MarkForm({
  pending,
  onSubmit,
}: {
  pending: string;
  onSubmit: (copyCode: string, status: "lost" | "damaged", fee: number | null) => Promise<void>;
}) {
  const [copyCode, setCopyCode] = useState("KB-CC-003");
  const [status, setStatus] = useState<"lost" | "damaged">("lost");
  const [fee, setFee] = useState("65.00");
  async function submit(e: FormEvent) {
    e.preventDefault();
    await onSubmit(copyCode, status, status === "lost" ? Number(fee) : null);
  }
  return (
    <Panel title="Lost or damaged" icon={<BookCopy className="size-5" />}>
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="markCopy">Copy ID</Label>
          <Input
            id="markCopy"
            value={copyCode}
            onChange={(e) => setCopyCode(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Condition</Label>
          <Select value={status} onValueChange={(value) => setStatus(value as "lost" | "damaged")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lost">Lost</SelectItem>
              <SelectItem value="damaged">Damaged</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {status === "lost" && (
          <div className="space-y-1.5">
            <Label htmlFor="replacementFee">Replacement fee (RM)</Label>
            <Input
              id="replacementFee"
              type="number"
              min="0.01"
              step="0.01"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              required
            />
          </div>
        )}
        <Button
          className="w-full"
          variant="outline"
          disabled={pending === "mark" || (status === "lost" && Number(fee) <= 0)}
        >
          {pending === "mark" ? "Saving…" : "Mark copy"}
        </Button>
      </form>
    </Panel>
  );
}

function DateControl({
  currentDate,
  pending,
  onSubmit,
}: {
  currentDate: string;
  pending: string;
  onSubmit: (days: number) => Promise<void>;
}) {
  const [days, setDays] = useState(4);
  return (
    <Panel title="Testing date" icon={<CalendarDays className="size-5" />}>
      <p className="text-xs text-muted-foreground">Shared library date</p>
      <p className="mt-1 font-display text-2xl text-navy">{formatDate(currentDate)}</p>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {[1, 3, 4, 14].map((value) => (
          <button
            type="button"
            key={value}
            onClick={() => setDays(value)}
            className={`rounded-md border px-1 py-1.5 text-xs ${days === value ? "border-brand bg-brand/10 text-brand" : "bg-background"}`}
          >
            +{value}d
          </button>
        ))}
      </div>
      <Button
        className="mt-3 w-full"
        variant="secondary"
        disabled={pending === "skip"}
        onClick={() => onSubmit(days)}
      >
        {pending === "skip" ? "Moving…" : "Skip ahead"}
      </Button>
    </Panel>
  );
}

function StudentLookup() {
  const lookup = useServerFn(lookupLibraryStudent);
  const [studentId, setStudentId] = useState("");
  const [result, setResult] = useState<StaffStudentData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function search(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setResult(await lookup({ data: { studentId } }));
    } catch (lookupError) {
      setResult(null);
      setError(lookupError instanceof Error ? lookupError.message : "Lookup failed.");
    }
    setBusy(false);
  }
  return (
    <>
      <StaffTitle
        eyebrow="Read-only student record"
        title="Student lookup"
        detail="Find a student by their unique ID to check current books, holds, fines and status."
      />
      <form onSubmit={search} className="flex max-w-xl flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            aria-label="Student ID"
            className="pl-9"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="e.g. 24UEB01176"
            required
          />
        </div>
        <Button disabled={busy}>{busy ? "Searching…" : "Find student"}</Button>
      </form>
      {error && (
        <p role="alert" className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {result && <StudentResult data={result} />}
    </>
  );
}

function StudentResult({ data }: { data: StaffStudentData }) {
  const activeLoans = data.loans.filter((loan) => !loan.closedAt);
  const activeHolds = data.holds.filter(
    (hold) => hold.status === "waiting" || hold.status === "ready",
  );
  return (
    <div className="mt-6">
      <section className="rounded-xl bg-navy p-5 text-navy-foreground">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl uppercase">{data.profile.fullName}</h2>
            <p className="mt-1 text-sm text-navy-foreground/70">
              {data.profile.studentId} · {data.profile.email}
            </p>
          </div>
          <span className="rounded-full bg-navy-foreground/10 px-3 py-1.5 text-sm font-semibold">
            {data.summary.accountStatus}
          </span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div>
            <p className="text-2xl font-semibold">{activeLoans.length} / 5</p>
            <p className="text-xs text-navy-foreground/65">Current books</p>
          </div>
          <div>
            <p className="text-2xl font-semibold">{activeHolds.length} / 3</p>
            <p className="text-xs text-navy-foreground/65">Active holds</p>
          </div>
          <div>
            <p className="text-2xl font-semibold">{money(data.summary.outstandingFines)}</p>
            <p className="text-xs text-navy-foreground/65">Outstanding</p>
          </div>
        </div>
      </section>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <RecordList title="Borrowed books">
          {activeLoans.length ? (
            activeLoans.map((loan) => (
              <div key={loan.id}>
                <p className="font-medium">{loan.bookTitle}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {loan.copyCode} · due {formatDate(loan.dueDate)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No current books.</p>
          )}
        </RecordList>
        <RecordList title="Active reservations">
          {activeHolds.length ? (
            activeHolds.map((hold) => (
              <div key={hold.id}>
                <p className="font-medium">{hold.bookTitle}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {hold.status === "ready"
                    ? `Ready · ${hold.copyCode}`
                    : `Queue position ${hold.queuePosition}`}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No active reservations.</p>
          )}
        </RecordList>
        <RecordList title="Fines">
          {data.fines.filter((fine) => fine.outstanding > 0).length ? (
            data.fines
              .filter((fine) => fine.outstanding > 0)
              .map((fine) => (
                <div key={fine.id} className="flex justify-between gap-3">
                  <div>
                    <p className="font-medium">{fine.bookTitle}</p>
                    <p className="mt-1 text-xs capitalize text-muted-foreground">{fine.kind}</p>
                  </div>
                  <p className="font-semibold text-brand">{money(fine.outstanding)}</p>
                </div>
              ))
          ) : (
            <p className="text-sm text-muted-foreground">No outstanding fines.</p>
          )}
        </RecordList>
      </div>
    </div>
  );
}

function RecordList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-none">
      <h3 className="mb-4 font-display text-xl uppercase text-navy">{title}</h3>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Copies({ data }: { data: StaffLibraryData }) {
  const [query, setQuery] = useState("");
  const books = data.books.filter((book) =>
    `${book.title} ${book.author} ${book.copies.map((copy) => copy.copyCode).join(" ")}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <StaffTitle
        eyebrow="Physical collection"
        title="Copy availability"
        detail="Every copy ID and its live status. Use the counter to change circulation records."
      />
      <div className="relative mb-5 max-w-xl">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <Input
          className="h-10 pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title or copy ID"
        />
      </div>
      {books.length === 0 ? (
        <EmptyLibrary title="No matching copies" detail="Try another title or copy ID." />
      ) : (
        <div className="space-y-4">
          {books.map((book) => (
            <section key={book.id} className="rounded-xl border bg-card p-5 shadow-none">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-navy">{book.title}</h2>
                  <p className="text-xs text-muted-foreground">{book.author}</p>
                </div>
                <p className="text-xs text-muted-foreground">{book.copies.length} copies</p>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {book.copies.map((copy) => (
                  <div key={copy.id} className="rounded-lg border bg-background p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-xs font-semibold">{copy.copyCode}</p>
                      <CopyStatusBadge status={copy.status} />
                    </div>
                    {copy.currentBorrower && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {
                          data.loans.find(
                            (loan) => !loan.closedAt && loan.copyCode === copy.copyCode,
                          )?.studentName
                        }{" "}
                        · due {formatDate(copy.dueDate)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
