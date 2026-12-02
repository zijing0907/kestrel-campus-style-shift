import { useEffect, useState } from "react";
import { campusNow } from "./timetable";

/** Current campus time that refreshes on its own, so time-based states (check-in, no-shows, passed slots) update without a reload. */
export function useCampusClock(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => campusNow());
  useEffect(() => {
    setNow(campusNow());
    const timer = setInterval(() => setNow(campusNow()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
