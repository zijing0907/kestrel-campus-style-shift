import { SESSIONS, TEACHING_WEEKS, type AttendanceRecord } from "./timetable";

const MISSED_WEEKS: Record<string, number[]> = {
  "mon-web": [3],
  "thu-web": [9],
  "mon-project": [4, 11],
  "wed-project-l": [7],
  "wed-project-t": [12],
  "tue-design": [5, 10],
  "thu-design": [8],
  "wed-testing": [2, 6, 10],
  "thu-testing": [4, 8, 12],
  "tue-os": [2, 5, 9],
  "wed-os-l": [3, 7, 11],
  "wed-os-t": [4, 8, 13],
};

export const DEMO_ATTENDANCE: AttendanceRecord[] = SESSIONS.flatMap((session) =>
  Array.from({ length: TEACHING_WEEKS }, (_, index) => ({
    session_id: session.id,
    week: index + 1,
    status: MISSED_WEEKS[session.id]?.includes(index + 1) ? "missed" : "attended",
  })),
);
