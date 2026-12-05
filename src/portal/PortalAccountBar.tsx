import { useState } from "react";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, ChevronDown, ClipboardCheck, Home, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";
import {
  canManageRoles,
  canUseLibraryCounter,
  initialsOf,
  portalId,
  portalIdLabel,
  roleSummary,
} from "@/lib/account";
import { updateLibraryProfile } from "@/library/library.functions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Ends the session on every device, clears cached data, then returns to the sign-in page. */
export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut({ scope: "global" });
    navigate({ to: "/auth", replace: true });
  };
}

/** The portal header shown on every signed-in page: who is signed in, their profile menu and Sign Out. */
export function PortalAccountBar() {
  const account = useAccount();
  const signOut = useSignOut();
  const [profileOpen, setProfileOpen] = useState(false);
  return (
    <div className="border-b border-border bg-navy text-navy-foreground">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-1.5 sm:px-5">
        <Link to="/" className="min-w-0 truncate font-display text-sm uppercase tracking-wide">
          Kestrel Campus
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Profile menu for ${account.fullName}`}
                className="h-8 gap-2 px-2 text-navy-foreground hover:bg-background/10 hover:text-navy-foreground"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-background/15 text-[10px] font-semibold">
                  {initialsOf(account.fullName)}
                </span>
                <span data-testid="signed-in-name" className="max-w-[9rem] truncate text-xs font-medium sm:max-w-[16rem]">
                  {account.fullName}
                </span>
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate text-sm font-medium">{account.fullName}</span>
                <span className="block truncate text-xs text-muted-foreground">{account.email}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {portalIdLabel(account)}: {portalId(account)}
                </span>
                <span className="block text-xs text-muted-foreground">{roleSummary(account.roles)}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
                <UserRound /> My profile
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/">
                  <Home /> Dashboard
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/library">
                  <BookOpen /> Library
                </Link>
              </DropdownMenuItem>
              {canUseLibraryCounter(account.roles) && (
                <DropdownMenuItem asChild>
                  <Link to="/library-counter">
                    <ClipboardCheck /> Library counter
                  </Link>
                </DropdownMenuItem>
              )}
              {canManageRoles(account.roles) && (
                <DropdownMenuItem asChild>
                  <Link to="/admin">
                    <ShieldCheck /> Accounts &amp; roles
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void signOut()}>
                <LogOut /> Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void signOut()}
            className="h-8 px-2 text-xs text-navy-foreground hover:bg-background/10 hover:text-navy-foreground"
          >
            <LogOut /> <span className="hidden sm:inline">Sign Out</span>
            <span className="sr-only sm:hidden">Sign Out</span>
          </Button>
        </div>
      </div>
      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
    </div>
  );
}

function ProfileDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const account = useAccount();
  const router = useRouter();
  const queryClient = useQueryClient();
  const update = useServerFn(updateLibraryProfile);
  const [fullName, setFullName] = useState(account.fullName);
  const [pending, setPending] = useState(false);
  const details: [string, string][] = [
    ["Email", account.email],
    [portalIdLabel(account), portalId(account)],
    ...(account.studentId && account.staffId ? ([["Staff ID", account.staffId]] as [string, string][]) : []),
    ["Programme", account.programme ?? "—"],
    ["Year of study", account.yearOfStudy ? String(account.yearOfStudy) : "—"],
    ["Roles", roleSummary(account.roles)],
    ["Member since", new Date(account.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })],
  ];
  async function save() {
    setPending(true);
    try {
      await update({ data: { fullName } });
      await queryClient.invalidateQueries();
      await router.invalidate();
      toast.success("Your name has been updated.");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your profile.");
    }
    setPending(false);
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setFullName(account.fullName);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto text-foreground">
        <DialogHeader>
          <DialogTitle>My profile</DialogTitle>
          <DialogDescription>
            You can change your full name. Your ID, programme, year and roles are set by the university.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="portal-profile-name">Full name</Label>
          <Input
            id="portal-profile-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            minLength={2}
            maxLength={100}
          />
        </div>
        <dl className="divide-y divide-border rounded-md border border-border text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 px-3 py-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-words font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button disabled={pending || fullName.trim().length < 2 || fullName.trim() === account.fullName} onClick={save}>
            {pending ? "Saving…" : "Save name"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
