import { useCallback, useEffect, useState } from "react";
import { campusNow } from "./timetable";
import {
  STUDY_BOOKINGS_STORAGE,
  createDemoBookings,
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
    (b["status"] === "upcoming" || b["status"] === "checked-in")
  );
}

export function useStudyBookings() {
  const [bookings, setBookings] = useState<StudyBooking[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STUDY_BOOKINGS_STORAGE);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setBookings(parsed.filter(isValidBooking));
          setReady(true);
          return;
        }
      }
    } catch {
      // Fallback to demo bookings if localStorage is unavailable or corrupt.
    }
    setBookings(createDemoBookings(campusNow()));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STUDY_BOOKINGS_STORAGE, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota errors in private browsing.
    }
  }, [bookings, ready]);

  const addBooking = useCallback((booking: StudyBooking) => {
    setBookings((prev) =>
      [...prev, booking].sort((a, b) => `${a.date} ${a.slotId}`.localeCompare(`${b.date} ${b.slotId}`)),
    );
  }, []);

  const checkInBooking = useCallback((id: string) => {
    const now = campusNow();
    const stamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} MYT`;
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: "checked-in", checkedInAt: stamp } : b)),
    );
  }, []);

  const cancelBooking = useCallback((id: string) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }, []);

  return { bookings, ready, addBooking, checkInBooking, cancelBooking };
}