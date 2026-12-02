import { useCallback, useEffect, useState } from "react";
import type { AttendanceRecord } from "./timetable";

export const ATTENDANCE_STORAGE_KEY = "kestrel_attendance_records";

export function readStoredAttendance(): AttendanceRecord[] {
  try {
    const raw = window.localStorage.getItem(ATTENDANCE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AttendanceRecord =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Record<string, unknown>)["session_id"] === "string" &&
        typeof (item as Record<string, unknown>)["week"] === "number" &&
        ((item as Record<string, unknown>)["status"] === "attended" ||
          (item as Record<string, unknown>)["status"] === "missed"),
    );
  } catch {
    return [];
  }
}

export function writeStoredAttendance(records: AttendanceRecord[]) {
  try {
    window.localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private browsing errors; state remains in memory.
  }
}

export function useAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    setRecords(readStoredAttendance());
  }, []);

  const mark = useCallback((sessionId: string, week: number, status: string) => {
    setRecords((prev) => {
      const filtered = prev.filter((r) => !(r.session_id === sessionId && r.week === week));
      const next =
        status === "attended" || status === "missed"
          ? [...filtered, { session_id: sessionId, week, status }]
          : filtered;
      writeStoredAttendance(next);
      return next;
    });
  }, []);

  return { records, mark };
}
