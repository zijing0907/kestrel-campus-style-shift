import { useCallback, useEffect, useMemo, useState } from "react";
import { useAccount } from "@/hooks/use-account";
import { isLegacyOwner, portalId } from "@/lib/account";
import { readUserItem, writeUserItem } from "@/lib/user-storage";
import { campusNow } from "./timetable";
import {
  STUDY_BOOKINGS_STORAGE,
  canCancelBooking,
  canCheckIn,
  createDemoBookings,
  formatDateKey,
  type Booker,
  type StudyBooking,
} from "./studyRooms";

function isValidBooking(item: unknown): item is StudyBooking {
  if (!item || typeof item !== "object") return false;
  const b = item as Record<string, unknown>;
  return (
    typeof b["id"] === "string" &&
    typeof b["roomId"] === "string" &&
    typeof b["date"] === "string" &&
    typeof b["slotId"] === "string" &&
    (b["durationMinutes"] === 60 || b["durationMinutes"] === 90) &&
    typeof b["bookedBy"] === "string" &&
    typeof b["bookerName"] === "string" &&
    typeof b["bookerEmail"] === "string" &&
    Array.isArray(b["partners"]) &&
    (b["status"] === "upcoming" || b["status"] === "checked-in") &&
    (b["hidden"] === undefined || typeof b["hidden"] === "boolean")
  );
}

/** The signed-in person as a room booker; the email always comes from their profile. */
export function useBooker(): Booker {
  const account = useAccount();
  const id = portalId(account);
  return useMemo(() => ({ id, name: account.fullName, email: account.email }), [id, account.fullName, account.email]);
}

export function useStudyBookings() {
  const account = useAccount();
  const { userId } = account;
  const legacyOwner = isLegacyOwner(account);
  const booker = useBooker();
  const [bookings, setBookings] = useState<StudyBooking[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = readUserItem(localStorage, userId, STUDY_BOOKINGS_STORAGE, legacyOwner);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // Hidden bookings from earlier days no longer affect any rule, so they can go.
          const todayKey = formatDateKey(campusNow());
          setBookings(parsed.filter(isValidBooking).filter((b) => !(b.hidden && b.date < todayKey)));
          setReady(true);
          return;
        }
      }
    } catch {
      // Fallback to demo bookings if localStorage is unavailable or corrupt.
    }
    setBookings(createDemoBookings(campusNow(), booker));
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, legacyOwner]);

  useEffect(() => {
    if (!ready) return;
    try {
      writeUserItem(localStorage, userId, STUDY_BOOKINGS_STORAGE, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota errors in private browsing.
    }
  }, [bookings, ready, userId]);

  const addBooking = useCallback((booking: StudyBooking) => {
    setBookings((prev) =>
      [...prev, booking].sort((a, b) => `${a.date} ${a.slotId}`.localeCompare(`${b.date} ${b.slotId}`)),
    );
  }, []);

  const checkInBooking = useCallback((id: string) => {
    const now = campusNow();
    const stamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} MYT`;
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id && canCheckIn(b, now) ? { ...b, status: "checked-in", checkedInAt: stamp } : b,
      ),
    );
  }, []);

  /** Deletes a booking, but only before its slot starts (see canCancelBooking). */
  const cancelBooking = useCallback((id: string) => {
    const now = campusNow();
    setBookings((prev) => prev.filter((b) => b.id !== id || !canCancelBooking(b, now)));
  }, []);

  /** Removes a finished booking from the history list while keeping it on record for today's limit. */
  const hideBooking = useCallback((id: string) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, hidden: true } : b)));
  }, []);

  return { bookings, ready, addBooking, checkInBooking, cancelBooking, hideBooking };
}