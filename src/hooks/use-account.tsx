import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isAppRole, isLegacyOwner, type Account } from "@/lib/account";
import { readUserItem, writeUserItem } from "@/lib/user-storage";

/** Loads the signed-in person's shared profile and every role they hold (RLS limits this to their own rows). */
export async function fetchAccount(userId: string): Promise<Account> {
  const [profile, roles] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,full_name,email,student_id,staff_id,programme,year_of_study,created_at")
      .eq("id", userId)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ]);
  if (profile.error) throw new Error(profile.error.message);
  if (roles.error) throw new Error(roles.error.message);
  if (!profile.data) throw new Error("Your Kestrel Campus profile is not ready yet.");
  return {
    userId: profile.data.id,
    fullName: profile.data.full_name,
    email: profile.data.email,
    studentId: profile.data.student_id,
    staffId: profile.data.staff_id,
    programme: profile.data.programme,
    yearOfStudy: profile.data.year_of_study,
    createdAt: profile.data.created_at,
    roles: (roles.data ?? []).map((row) => row.role).filter(isAppRole),
  };
}

export const accountQueryOptions = (userId: string) =>
  queryOptions({ queryKey: ["account", userId], queryFn: () => fetchAccount(userId), staleTime: 30_000 });

const AccountContext = createContext<Account | null>(null);

export function AccountProvider({ account, children }: { account: Account; children: ReactNode }) {
  return <AccountContext.Provider value={account}>{children}</AccountContext.Provider>;
}

/** The signed-in person. Every page under the sign-in gate has one. */
export function useAccount(): Account {
  const account = useContext(AccountContext);
  if (!account) throw new Error("useAccount must be used on a signed-in page.");
  return account;
}

/**
 * State saved in this browser for the signed-in account only. `initial` is the fresh sample
 * data an account starts with; `restore` can repair or refresh what was saved.
 */
export function useUserStored<T>(name: string, initial: T, restore?: (saved: T) => T) {
  const account = useAccount();
  const { userId } = account;
  const legacyOwner = isLegacyOwner(account);
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = readUserItem(localStorage, userId, name, legacyOwner);
      if (raw) {
        const saved = JSON.parse(raw) as T;
        setValue(restore ? restore(saved) : saved);
      }
    } catch {
      /* unreadable saved data: keep the samples */
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, name, legacyOwner]);
  useEffect(() => {
    if (!ready) return;
    try {
      writeUserItem(localStorage, userId, name, JSON.stringify(value));
    } catch {
      /* storage full or unavailable */
    }
  }, [userId, name, value, ready]);
  return [value, setValue, ready] as const;
}
