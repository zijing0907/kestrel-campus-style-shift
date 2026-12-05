import { useState, type ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertCircle,
  BookCopy,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  History,
  LayoutDashboard,
  Library,
  RotateCw,
  Search,
  UserRound,
  WalletCards,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getLibrarySession,
  getStudentLibrary,
  reserveLibraryBook,
  cancelLibraryHold,
  renewLibraryLoan,
  payLibraryFines,
  updateLibraryProfile,
} from "./library.functions";
import { canUseLibraryCounter, hasRole, roleSummary } from "@/lib/account";
import { isDueSoon, reservationBlockReason } from "./rules";
import type { LibraryBook, LibraryLoan, LibrarySession, StudentLibraryData } from "./types";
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
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
  { id: "catalogue", label: "Catalogue", icon: <Library /> },
  { id: "loans", label: "My loans", icon: <BookOpen /> },
  { id: "holds", label: "My holds", icon: <BookCopy /> },
  { id: "fines", label: "Fines & payments", icon: <WalletCards /> },
  { id: "history", label: "History", icon: <History /> },
  { id: "profile", label: "Profile", icon: <UserRound /> },
];

export function StudentLibraryPage() {
  const sessionFn = useServerFn(getLibrarySession);
  const sessionQuery = useQuery({ queryKey: ["library-session"], queryFn: () => sessionFn() });
  if (sessionQuery.isLoading) return <LibraryLoading />;
  if (sessionQuery.isError || !sessionQuery.data)
    return <LibraryError retry={() => sessionQuery.refetch()} />;
  if (!hasRole(sessionQuery.data.roles, "student")) {
    if (canUseLibraryCounter(sessionQuery.data.roles)) return <Navigate to="/library-counter" replace />;
    return (
      <LibraryNoAccess
        title="No library account"
        detail="Borrowing and reservations are for student accounts. Your account has no library tools."
      />
    );
  }
  return <StudentLibrary session={sessionQuery.data} />;
}

function StudentLibrary({ session }: { session: LibrarySession }) {
  const dataFn = useServerFn(getStudentLibrary);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["student-library"],
    queryFn: () => dataFn(),
  });
  const [active, setActive] = useState("dashboard");
  if (isLoading) return <LibraryLoading />;
  if (isError || !data) return <LibraryError retry={() => refetch()} />;
  return (
    <LibraryShell session={session} items={nav} active={active} onSelect={setActive}>
      {active === "dashboard" && <Dashboard data={data} onNavigate={setActive} />}
      {active === "catalogue" && <Catalogue data={data} />}
      {active === "loans" && <Loans data={data} />}
      {active === "holds" && <Holds data={data} />}
      {active === "fines" && <Fines data={data} />}
      {active === "history" && <LoanHistory loans={data.loans.filter((loan) => loan.closedAt)} />}
      {active === "profile" && <Profile data={data} />}
    </LibraryShell>
  );
}

function SectionTitle({
  eyebrow,
  title,
  detail,
  action,
}: {
  eyebrow?: string;
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-brand">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl uppercase tracking-tight text-navy sm:text-4xl">
          {title}
        </h1>
        {detail && <p className="mt-1 text-sm text-muted-foreground">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

function Dashboard({
  data,
  onNavigate,
}: {
  data: StudentLibraryData;
  onNavigate: (tab: string) => void;
}) {
  const activeLoans = data.loans.filter((loan) => !loan.closedAt);
  const overdue = activeLoans.filter((loan) => loan.overdueDays > 0);
  const collection = data.holds.filter((hold) => hold.status === "ready");
  const cards = [
    {
      label: "Overdue books",
      value: data.summary.overdue,
      icon: AlertCircle,
      tab: "loans",
      alert: data.summary.overdue > 0,
    },
    {
      label: "Due within 3 days",
      value: data.summary.dueSoon,
      icon: CalendarClock,
      tab: "loans",
      alert: false,
    },
    {
      label: "Ready to collect",
      value: data.summary.readyHolds,
      icon: CheckCircle2,
      tab: "holds",
      alert: false,
    },
    {
      label: "Books on loan",
      value: `${data.summary.activeLoans} / 5`,
      icon: BookOpen,
      tab: "loans",
      alert: false,
    },
    {
      label: "Active holds",
      value: `${data.summary.activeHolds} / 3`,
      icon: BookCopy,
      tab: "holds",
      alert: false,
    },
    {
      label: "Outstanding fines",
      value: money(data.summary.outstandingFines),
      icon: CreditCard,
      tab: "fines",
      alert: data.summary.accountStatus === "Blocked",
    },
  ];
  const dueList = activeLoans.filter(
    (loan) => loan.overdueDays === 0 && isDueSoon(loan.dueDate, data.currentDate),
  );
  return (
    <>
      <section className="mb-6 overflow-hidden rounded-2xl bg-navy text-navy-foreground">
        <div className="relative p-6 sm:p-8">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-navy-foreground/65">
            {formatDate(data.currentDate)}
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-4xl uppercase tracking-tight sm:text-5xl">
                Hello, {data.profile.fullName.split(" ")[0]}.
              </h1>
              <p className="mt-2 text-sm text-navy-foreground/75">
                Here’s what needs your attention at the library.
              </p>
            </div>
            <div className="rounded-xl bg-navy-foreground/10 px-4 py-3">
              <p className="text-xs text-navy-foreground/65">Account status</p>
              <div className="mt-1 flex items-center gap-2 font-semibold">
                {data.summary.accountStatus}
                <span
                  className={`size-2 rounded-full ${data.summary.accountStatus === "Active" ? "bg-navy-foreground" : "bg-brand"}`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <button
            key={card.label}
            onClick={() => onNavigate(card.tab)}
            className="rounded-xl border bg-card p-4 text-left shadow-none transition-colors hover:border-primary/40"
          >
            <card.icon className={`size-5 ${card.alert ? "text-brand" : "text-navy"}`} />
            <p className="mt-4 font-display text-2xl font-semibold tracking-tight text-navy">
              {card.value}
            </p>
            <p className="mt-1 text-xs leading-4 text-muted-foreground">{card.label}</p>
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 shadow-none">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl uppercase text-navy">Due dates</h2>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("loans")}>
              View all
            </Button>
          </div>
          <div className="mt-4 space-y-3">
            {[...overdue, ...dueList].length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">
                No books are overdue or due in the next three days.
              </p>
            ) : (
              [...overdue, ...dueList].map((loan) => <LoanLine key={loan.id} loan={loan} />)
            )}
          </div>
        </section>
        <section className="rounded-xl border bg-card p-5 shadow-none">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl uppercase text-navy">Collection shelf</h2>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("holds")}>
              My holds
            </Button>
          </div>
          <div className="mt-4 space-y-3">
            {collection.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">
                No holds are waiting for collection.
              </p>
            ) : (
              collection.map((hold) => (
                <div key={hold.id} className="rounded-lg bg-brand/5 p-3">
                  <p className="font-medium">{hold.bookTitle}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {hold.copyCode} · collect by {formatDate(hold.expiresOn)}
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

function Catalogue({ data }: { data: StudentLibraryData }) {
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState("");
  const queryClient = useQueryClient();
  const reserve = useServerFn(reserveLibraryBook);
  const books = data.books.filter((book) =>
    `${book.title} ${book.author} ${book.isbn} ${book.category}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  async function onReserve(book: LibraryBook) {
    setPending(book.id);
    try {
      await reserve({ data: { bookId: book.id } });
      toast.success("Your reservation is saved.");
      await queryClient.invalidateQueries({ queryKey: ["student-library"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reserve this book.");
    }
    setPending("");
  }
  return (
    <>
      <SectionTitle
        eyebrow="Physical collection"
        title="Catalogue"
        detail="Check every copy, then reserve an available copy or join the queue."
      />
      <div className="relative mb-5 max-w-xl">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <Input
          className="h-10 pl-9"
          placeholder="Search title, author, ISBN or subject"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {books.length === 0 ? (
        <EmptyLibrary
          title="No matching books"
          detail="Try a different title, author or subject."
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {books.map((book) => {
            const reason = reservationBlockReason({
              blocked: data.summary.accountStatus === "Blocked",
              activeHoldCount: data.summary.activeHolds,
              hasActiveHoldForBook: data.holds.some(
                (hold) =>
                  hold.bookId === book.id && (hold.status === "waiting" || hold.status === "ready"),
              ),
              hasBookOnLoan: data.loans.some((loan) => loan.bookId === book.id && !loan.closedAt),
              borrowableCopyCount: book.copies.filter((copy) =>
                ["available", "on_loan", "on_hold_shelf"].includes(copy.status),
              ).length,
            });
            const ownHold = data.holds.find(
              (hold) =>
                hold.bookId === book.id && (hold.status === "waiting" || hold.status === "ready"),
            );
            return (
              <article key={book.id} className="rounded-xl border bg-card p-5 shadow-none">
                <div className="flex gap-4">
                  <div className="hidden w-16 shrink-0 rounded-lg bg-navy p-3 text-navy-foreground sm:block">
                    <BookOpen className="size-6" />
                    <p className="mt-5 text-[9px] uppercase tracking-widest text-navy-foreground/65">
                      Kestrel
                    </p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-brand">{book.category}</p>
                    <h2 className="mt-1 text-lg font-semibold leading-6 text-navy">{book.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{book.author}</p>
                    <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted-foreground">
                      {book.description}
                    </p>
                  </div>
                </div>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {book.copies.map((copy) => (
                    <div
                      key={copy.id}
                      className="flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2"
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold">{copy.copyCode}</p>
                        {copy.dueDate && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Due {formatDate(copy.dueDate)}
                          </p>
                        )}
                      </div>
                      <CopyStatusBadge status={copy.status} />
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button
                    disabled={!!reason || pending === book.id}
                    onClick={() => onReserve(book)}
                  >
                    {pending === book.id
                      ? "Saving…"
                      : book.copies.some((copy) => copy.status === "available")
                        ? "Reserve a copy"
                        : "Join waiting queue"}
                  </Button>
                  {ownHold && (
                    <span className="text-xs font-medium text-brand">
                      {ownHold.status === "ready"
                        ? `Ready at ${ownHold.copyCode}`
                        : `Queue position ${ownHold.queuePosition}`}
                    </span>
                  )}
                </div>
                {reason && !ownHold && (
                  <p className="mt-2 text-xs text-muted-foreground">{reason}</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

function Loans({ data }: { data: StudentLibraryData }) {
  const active = data.loans.filter((loan) => !loan.closedAt);
  const [pending, setPending] = useState("");
  const queryClient = useQueryClient();
  const renew = useServerFn(renewLibraryLoan);
  async function onRenew(loanId: string) {
    setPending(loanId);
    try {
      await renew({ data: { loanId } });
      toast.success("Loan renewed for another 14 days.");
      await queryClient.invalidateQueries({ queryKey: ["student-library"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not renew this loan.");
    }
    setPending("");
  }
  return (
    <>
      <SectionTitle
        eyebrow="Your account"
        title="Current loans"
        detail={`${active.length} of 5 loan places used. Each renewal adds 14 days.`}
      />
      {active.length === 0 ? (
        <EmptyLibrary
          title="No books on loan"
          detail="Reserve a book in the catalogue, then collect it at the library counter."
        />
      ) : (
        <div className="space-y-3">
          {active.map((loan) => (
            <article key={loan.id} className="rounded-xl border bg-card p-5 shadow-none">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-brand">{loan.copyCode}</p>
                  <h2 className="mt-1 text-lg font-semibold text-navy">{loan.bookTitle}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Issued {formatDateTime(loan.issuedAt)}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p
                    className={`text-sm font-semibold ${loan.overdueDays ? "text-destructive" : "text-navy"}`}
                  >
                    {loan.overdueDays
                      ? `${loan.overdueDays} ${loan.overdueDays === 1 ? "day" : "days"} overdue`
                      : `Due ${formatDate(loan.dueDate)}`}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {loan.renewalsRemaining} of 2 renewals remaining
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 border-t pt-4">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending === loan.id || loan.renewalsRemaining === 0}
                  onClick={() => onRenew(loan.id)}
                >
                  <RotateCw />
                  {pending === loan.id ? "Renewing…" : "Renew 14 days"}
                </Button>
                {loan.overdueDays > 0 && (
                  <span className="text-xs text-destructive">
                    Return this book before renewing.
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function Holds({ data }: { data: StudentLibraryData }) {
  const [pending, setPending] = useState("");
  const queryClient = useQueryClient();
  const cancel = useServerFn(cancelLibraryHold);
  const active = data.holds.filter((hold) => hold.status === "waiting" || hold.status === "ready");
  async function onCancel(id: string) {
    setPending(id);
    try {
      await cancel({ data: { holdId: id } });
      toast.success("Hold cancelled. Queue positions have been updated.");
      await queryClient.invalidateQueries({ queryKey: ["student-library"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel this hold.");
    }
    setPending("");
  }
  return (
    <>
      <SectionTitle
        eyebrow="Reservations"
        title="My holds"
        detail={`${active.length} of 3 active hold places used. Collect ready books within 3 days.`}
      />
      {active.length === 0 ? (
        <EmptyLibrary title="No active holds" detail="Use the catalogue to reserve a title." />
      ) : (
        <div className="space-y-3">
          {active.map((hold) => (
            <article key={hold.id} className="rounded-xl border bg-card p-5 shadow-none">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${hold.status === "ready" ? "bg-brand/10 text-brand" : "bg-primary/10 text-primary"}`}
                  >
                    {hold.status === "ready"
                      ? "Ready for collection"
                      : `Waiting · position ${hold.queuePosition}`}
                  </span>
                  <h2 className="mt-3 text-lg font-semibold text-navy">{hold.bookTitle}</h2>
                  <p className="text-sm text-muted-foreground">{hold.author}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending === hold.id}
                  onClick={() => onCancel(hold.id)}
                >
                  {pending === hold.id ? "Cancelling…" : "Cancel hold"}
                </Button>
              </div>
              <div className="mt-4 border-t pt-3 text-sm text-muted-foreground">
                {hold.status === "ready" ? (
                  <p>
                    Copy{" "}
                    <span className="font-mono font-semibold text-foreground">{hold.copyCode}</span>{" "}
                    is on the hold shelf. Collect by{" "}
                    <span className="font-semibold text-brand">{formatDate(hold.expiresOn)}</span>.
                  </p>
                ) : (
                  <p>
                    Requested {formatDateTime(hold.requestedAt)}. You’ll move forward automatically
                    as copies are returned or holds change.
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function Fines({ data }: { data: StudentLibraryData }) {
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const pay = useServerFn(payLibraryFines);
  async function onPay() {
    setPending(true);
    try {
      await pay();
      toast.success("Full outstanding payment recorded. Your account status is up to date.");
      await queryClient.invalidateQueries({ queryKey: ["student-library"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not record payment.");
    }
    setPending(false);
  }
  return (
    <>
      <SectionTitle
        eyebrow="Your account"
        title="Fines & payments"
        detail="Overdue items cost RM0.50 per day. Balances above RM10 block new holds and renewals."
        action={<AccountBadge status={data.summary.accountStatus} />}
      />
      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-navy p-5 text-navy-foreground">
        <div>
          <p className="text-sm text-navy-foreground/70">Total outstanding</p>
          <p className="mt-1 font-display text-4xl">{money(data.summary.outstandingFines)}</p>
        </div>
        <Button
          variant="secondary"
          disabled={pending || data.summary.outstandingFines === 0}
          onClick={onPay}
        >
          {pending ? "Recording…" : `Pay ${money(data.summary.outstandingFines)} in full`}
        </Button>
      </section>
      {data.fines.length === 0 ? (
        <EmptyLibrary
          title="No fines"
          detail="Your account has no overdue or replacement charges."
        />
      ) : (
        <div className="space-y-3">
          {data.fines.map((fine) => (
            <div
              key={fine.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
            >
              <div>
                <p className="font-medium text-navy">{fine.bookTitle}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {fine.kind === "overdue" ? "Overdue fine" : "Lost-book replacement"} ·{" "}
                  {fine.copyCode}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold">{money(fine.amount)}</p>
                <p
                  className={`text-xs ${fine.outstanding ? "text-brand" : "text-muted-foreground"}`}
                >
                  {fine.outstanding ? `${money(fine.outstanding)} outstanding` : "Paid"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
      <h2 className="mb-3 mt-8 font-display text-2xl uppercase text-navy">Payment history</h2>
      {data.payments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          {data.payments.map((payment) => (
            <div
              key={payment.id}
              className="flex items-center justify-between gap-3 border-b p-4 last:border-0"
            >
              <div>
                <p className="text-sm font-medium">{payment.bookTitle}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(payment.paidAt)} · {payment.kind}
                </p>
              </div>
              <p className="font-semibold text-navy">{money(payment.amount)}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function LoanHistory({ loans }: { loans: LibraryLoan[] }) {
  return (
    <>
      <SectionTitle
        eyebrow="Your records"
        title="Borrowing history"
        detail="Returned and lost items remain in your history."
      />
      {loans.length === 0 ? (
        <EmptyLibrary title="No past loans" detail="Returned books will appear here." />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          {loans.map((loan) => (
            <div
              key={loan.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b p-4 last:border-0"
            >
              <div>
                <p className="font-medium text-navy">{loan.bookTitle}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {loan.copyCode} · borrowed {formatDateTime(loan.issuedAt)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium capitalize">{loan.closeReason}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(loan.closedAt ?? loan.issuedAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function LoanLine({ loan }: { loan: LibraryLoan }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-secondary/70 p-3">
      <div>
        <p className="text-sm font-medium text-navy">{loan.bookTitle}</p>
        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{loan.copyCode}</p>
      </div>
      <p
        className={`text-xs font-semibold ${loan.overdueDays ? "text-destructive" : "text-brand"}`}
      >
        {loan.overdueDays
          ? `${loan.overdueDays} ${loan.overdueDays === 1 ? "day" : "days"} late`
          : formatDate(loan.dueDate)}
      </p>
    </div>
  );
}

function Profile({ data }: { data: StudentLibraryData }) {
  const [fullName, setFullName] = useState(data.profile.fullName);
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const update = useServerFn(updateLibraryProfile);
  async function save() {
    setPending(true);
    try {
      await update({ data: { fullName } });
      toast.success("Profile updated.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["student-library"] }),
        queryClient.invalidateQueries({ queryKey: ["library-session"] }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your profile.");
    }
    setPending(false);
  }
  return (
    <>
      <SectionTitle
        eyebrow="Personal details"
        title="Your profile"
        detail="You can change your full name. Your Student ID and roles are fixed; contact an administrator if they need correcting."
      />
      <div className="max-w-2xl rounded-xl border bg-card p-6 shadow-none">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profileName">Full name</Label>
            <Input
              id="profileName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              minLength={2}
            />
          </div>
          <div className="space-y-2">
            <Label>Email address</Label>
            <Input value={data.profile.email} disabled />
          </div>
          <div className="space-y-2">
            <Label>Student ID</Label>
            <Input value={data.profile.studentId ?? ""} disabled />
          </div>
          <div className="space-y-2">
            <Label>Account roles</Label>
            <Input value={roleSummary(data.roles)} disabled />
          </div>
        </div>
        <Button
          className="mt-6"
          disabled={pending || fullName.trim().length < 2 || fullName === data.profile.fullName}
          onClick={save}
        >
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </>
  );
}
