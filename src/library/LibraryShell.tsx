import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, ChevronRight, LogOut, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import type { CopyStatus, LibrarySession } from "./types";

export const money = (amount: number) => `RM${amount.toFixed(2)}`;
export const formatDate = (date: string | null) => {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
};
export const formatDateTime = (date: string) =>
  new Intl.DateTimeFormat("en-MY", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(date),
  );

export const copyStatusLabels: Record<CopyStatus, string> = {
  available: "Available",
  on_loan: "On Loan",
  on_hold_shelf: "On Hold Shelf",
  reference_only: "Reference Only",
  lost: "Lost",
  damaged: "Damaged",
};

export function CopyStatusBadge({ status }: { status: CopyStatus }) {
  const styles: Record<CopyStatus, string> = {
    available: "border-primary/20 bg-primary/5 text-primary",
    on_loan: "border-border bg-secondary text-secondary-foreground",
    on_hold_shelf: "border-brand/20 bg-brand/10 text-brand",
    reference_only: "border-border bg-muted text-muted-foreground",
    lost: "border-destructive/20 bg-destructive/10 text-destructive",
    damaged: "border-destructive/20 bg-destructive/10 text-destructive",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${styles[status]}`}
    >
      {copyStatusLabels[status]}
    </span>
  );
}

export function AccountBadge({ status }: { status: "Active" | "Blocked" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${status === "Active" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function useLibrarySignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
}

export type LibraryNavItem = { id: string; label: string; icon: ReactNode };

export function LibraryShell({
  session,
  items,
  active,
  onSelect,
  children,
}: {
  session: LibrarySession;
  items: LibraryNavItem[];
  active: string;
  onSelect: (id: string) => void;
  children: ReactNode;
}) {
  const signOut = useLibrarySignOut();
  const home = session.role === "student" ? "/library" : "/library-counter";
  return (
    <div className="min-h-screen bg-secondary/45">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-[1440px] items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label="Back to My Kestrel home">
            <span className="grid size-10 place-items-center rounded-lg bg-navy text-navy-foreground">
              <BookOpen className="size-5" />
            </span>
            <span>
              <span className="block font-display text-xl font-semibold uppercase leading-none tracking-wide text-navy">
                Kestrel
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-brand">
                Library
              </span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{session.profile.fullName}</p>
              <p className="text-xs text-muted-foreground">
                {session.profile.studentId ?? session.profile.staffId ?? session.role}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut /> <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
        <div className="border-t">
          <nav
            className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-3 sm:px-6 lg:px-8"
            aria-label="Library sections"
          >
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                aria-current={active === item.id ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${active === item.id ? "border-brand text-brand" : "border-transparent text-muted-foreground hover:text-navy"}`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      <footer className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 pb-8 text-xs text-muted-foreground sm:px-6 lg:px-8">
        <Link to={home} className="hover:text-brand">
          Library
        </Link>
        <ChevronRight className="size-3" />
        <span>{items.find((item) => item.id === active)?.label}</span>
      </footer>
    </div>
  );
}

export function LibraryLoading() {
  return (
    <div className="grid min-h-screen place-items-center bg-secondary/45">
      <div className="text-center">
        <BookOpen className="mx-auto size-8 animate-pulse text-navy" />
        <p className="mt-3 text-sm text-muted-foreground">Opening your library…</p>
      </div>
    </div>
  );
}

export function LibraryError({ retry }: { retry: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center bg-secondary/45 px-4">
      <div className="max-w-sm rounded-xl border bg-card p-6 text-center">
        <p className="font-display text-2xl uppercase text-navy">The library didn’t load</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Your records are still safe. Please try the request again.
        </p>
        <Button className="mt-5" onClick={retry}>
          <RotateCcw />
          Try again
        </Button>
      </div>
    </div>
  );
}

export function EmptyLibrary({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-card px-6 py-10 text-center">
      <p className="font-medium text-navy">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}
