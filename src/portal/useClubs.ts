import { useEffect, useState } from "react";
import { CLUB_STORAGE, COMMITTEE_MESSAGES, INITIAL_CLUBS_STATE, type ClubsState } from "./clubs";

export function useClubs() {
  const [state, setState] = useState<ClubsState>(INITIAL_CLUBS_STATE);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CLUB_STORAGE);
      if (raw) {
        const saved = JSON.parse(raw) as ClubsState;
        if (Array.isArray(saved.joined) && saved.joined.every((id) => typeof id === "string") && Array.isArray(saved.registrations) && saved.registrations.every((id) => typeof id === "string") && Array.isArray(saved.messages) && saved.messages.every((m) => m && typeof m.id === "string" && typeof m.clubId === "string" && typeof m.text === "string" && typeof m.author === "string" && typeof m.role === "string" && typeof m.date === "string" && (m.channel === undefined || m.channel === "members" || m.channel === "committee") && (m.pinned === undefined || typeof m.pinned === "boolean") && (m.removed === undefined || (m.removed && typeof m.removed.by === "string" && typeof m.removed.date === "string")))) setState({ ...saved, lockedChannels: Array.isArray(saved.lockedChannels) ? saved.lockedChannels.filter((key) => typeof key === "string") : [], messages: [...saved.messages, ...COMMITTEE_MESSAGES.filter((seed) => !saved.messages.some((m) => m.id === seed.id))] });
      }
    } catch { setError("Saved club activity could not be opened. Sample activity is shown."); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(CLUB_STORAGE, JSON.stringify(state)); }
    catch { setError("This browser cannot save your changes. They may be lost after refresh."); }
  }, [state, ready]);
  return { state, setState, ready, error };
}