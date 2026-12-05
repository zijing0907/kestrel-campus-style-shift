import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useAccount } from "@/hooks/use-account";
import { APP_ROLES, ROLE_LABELS, canManageRoles, type AppRole } from "@/lib/account";
import { listAccounts, setAccountRole, updateAccountStudy, type ManagedAccount } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

export function AdminPage() {
  const account = useAccount();
  if (!canManageRoles(account.roles)) {
    return (
      <main className="grid min-h-[70vh] place-items-center px-4">
        <div className="max-w-sm rounded-xl border bg-card p-6 text-center">
          <ShieldAlert className="mx-auto size-8 text-navy" />
          <h1 className="mt-3 font-display text-2xl uppercase text-navy">Administrators only</h1>
          <p className="mt-2 text-sm text-muted-foreground">Only administrators can manage accounts and roles.</p>
          <Button asChild className="mt-5" variant="outline">
            <Link to="/">Back to dashboard</Link>
          </Button>
        </div>
      </main>
    );
  }
  return <Accounts currentUserId={account.userId} />;
}

function Accounts({ currentUserId }: { currentUserId: string }) {
  const list = useServerFn(listAccounts);
  const setRole = useServerFn(setAccountRole);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["admin-accounts"], queryFn: () => list() });
  const [pending, setPending] = useState("");

  async function toggle(person: ManagedAccount, role: AppRole, enabled: boolean) {
    setPending(`${person.userId}:${role}`);
    try {
      await setRole({ data: { userId: person.userId, role, enabled } });
      await queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      if (person.userId === currentUserId) {
        await queryClient.invalidateQueries({ queryKey: ["account"] });
        await router.invalidate();
      }
      toast.success(`${ROLE_LABELS[role]} ${enabled ? "given to" : "removed from"} ${person.fullName}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The role could not be changed.");
    }
    setPending("");
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-7xl px-5 py-8 lg:px-10">
        <Link to="/" className="inline-flex items-center gap-2 text-xs text-navy">
          <ArrowLeft className="size-3.5" />
          Dashboard
        </Link>
        <p className="mt-5 text-xs font-medium uppercase text-brand">Administration</p>
        <h1 className="mt-2 font-display text-4xl uppercase text-navy">Accounts &amp; roles</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Give or remove roles and set each student&apos;s programme and year. A person can hold several roles.
          New sign-ups start as students.
        </p>
        {isLoading && <p className="mt-8 text-sm text-muted-foreground">Loading accounts…</p>}
        {isError && (
          <p role="alert" className="mt-8 text-sm text-destructive">
            Accounts could not be loaded.{" "}
            <button className="underline" onClick={() => refetch()}>
              Try again
            </button>
          </p>
        )}
        {data && (
          <ul className="mt-8 divide-y divide-border border-y border-border">
            {data.map((person) => (
              <li key={person.userId} data-testid={`account-${person.email}`} className="grid gap-4 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <p className="truncate font-medium text-navy">{person.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{person.email}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[person.studentId && `Student ID ${person.studentId}`, person.staffId && `Staff ID ${person.staffId}`]
                      .filter(Boolean)
                      .join(" · ") || "No ID yet"}
                  </p>
                </div>
                <fieldset className="flex flex-wrap gap-x-5 gap-y-2">
                  <legend className="sr-only">Roles for {person.fullName}</legend>
                  {APP_ROLES.map((role) => (
                    <label key={role} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={person.roles.includes(role)}
                        disabled={pending !== "" || (role === "admin" && person.userId === currentUserId)}
                        onCheckedChange={(checked) => void toggle(person, role, checked === true)}
                        aria-label={`${ROLE_LABELS[role]} for ${person.fullName}`}
                      />
                      {ROLE_LABELS[role]}
                    </label>
                  ))}
                </fieldset>
                <StudyForm person={person} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

function StudyForm({ person }: { person: ManagedAccount }) {
  const save = useServerFn(updateAccountStudy);
  const queryClient = useQueryClient();
  const [programme, setProgramme] = useState(person.programme ?? "");
  const [year, setYear] = useState(person.yearOfStudy ? String(person.yearOfStudy) : "");
  const [busy, setBusy] = useState(false);
  const yearNumber = year === "" ? null : Number(year);
  const valid = yearNumber === null || (Number.isInteger(yearNumber) && yearNumber >= 1 && yearNumber <= 8);
  const changed = programme.trim() !== (person.programme ?? "") || yearNumber !== person.yearOfStudy;
  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)_4.5rem_auto] items-end gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return;
        setBusy(true);
        try {
          await save({ data: { userId: person.userId, programme, yearOfStudy: yearNumber } });
          await queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
          await queryClient.invalidateQueries({ queryKey: ["account"] });
          toast.success(`Programme and year saved for ${person.fullName}.`);
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "The details could not be saved.");
        }
        setBusy(false);
      }}
    >
      <label className="min-w-0 text-xs text-muted-foreground">
        Programme
        <Input value={programme} onChange={(e) => setProgramme(e.target.value)} maxLength={120} className="mt-1" />
      </label>
      <label className="text-xs text-muted-foreground">
        Year
        <Input value={year} onChange={(e) => setYear(e.target.value)} inputMode="numeric" maxLength={1} className="mt-1" />
      </label>
      <Button type="submit" size="sm" variant="outline" disabled={busy || !valid || !changed}>
        Save
      </Button>
    </form>
  );
}
