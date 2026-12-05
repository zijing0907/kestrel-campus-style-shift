import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { useAccount } from "@/hooks/use-account";
import { isLegacyOwner } from "@/lib/account";
import { readUserItem, writeUserItem } from "@/lib/user-storage";
import { CLUB_STORAGE, INITIAL_CLUBS_STATE, restoreClubsState, type ClubMember, type ClubsState } from "./clubs";

/** The signed-in account's club activity, saved in this browser for that account only. */
export function useClubs() {
  const account = useAccount();
  const { userId, fullName, studentId } = account;
  const legacyOwner = isLegacyOwner(account);
  const me = useMemo<ClubMember>(() => ({ id: userId, name: fullName, studentId }), [userId, fullName, studentId]);
  const [saved, setSaved] = useState<ClubsState>(INITIAL_CLUBS_STATE);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const raw = readUserItem(localStorage, userId, CLUB_STORAGE, legacyOwner);
      if (raw) {
        const restored = restoreClubsState(JSON.parse(raw));
        if (restored) setSaved(restored);
      }
    } catch { setError("Saved club activity could not be opened. Sample activity is shown."); }
    setReady(true);
  }, [userId, legacyOwner]);
  useEffect(() => {
    if (!ready) return;
    try { writeUserItem(localStorage, userId, CLUB_STORAGE, JSON.stringify({ ...saved, me: undefined })); }
    catch { setError("This browser cannot save your changes. They may be lost after refresh."); }
  }, [saved, ready, userId]);
  // Who is acting always comes from the signed-in account, never from saved data.
  const state = useMemo<ClubsState>(() => ({ ...saved, me }), [saved, me]);
  const setState: Dispatch<SetStateAction<ClubsState>> = (update) =>
    setSaved((current) => {
      const next = typeof update === "function" ? update({ ...current, me }) : update;
      return { ...next, me };
    });
  return { state, setState, ready, error };
}
