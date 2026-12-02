export const TEACHING_WEEKS = 14;
export const ATTENDANCE_THRESHOLD = 80;
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;
export type SessionType = "Lecture" | "Tutorial" | "Practical";
export type TimetableSession = {
  id: string;
  day: number;
  code: string;
  title: string;
  start: string;
  end: string;
  venue: string;
  type: SessionType;
  group: number;
};
export const SESSIONS: TimetableSession[] = [
  {
    id: "mon-web",
    day: 1,
    code: "UECS2194",
    title: "Web Application Development",
    start: "09:00",
    end: "11:00",
    venue: "KB207",
    type: "Lecture",
    group: 1,
  },
  {
    id: "mon-project",
    day: 1,
    code: "UECS2033",
    title: "Software Project Management",
    start: "13:00",
    end: "15:00",
    venue: "KB213",
    type: "Lecture",
    group: 1,
  },
  {
    id: "tue-os",
    day: 2,
    code: "UECS2403",
    title: "Operating Systems",
    start: "08:00",
    end: "10:00",
    venue: "KB213",
    type: "Lecture",
    group: 1,
  },
  {
    id: "tue-design",
    day: 2,
    code: "UECS2344",
    title: "Software Design",
    start: "14:00",
    end: "16:00",
    venue: "KB605",
    type: "Practical",
    group: 4,
  },
  {
    id: "wed-project-l",
    day: 3,
    code: "UECS2033",
    title: "Software Project Management",
    start: "08:00",
    end: "09:00",
    venue: "KB209",
    type: "Lecture",
    group: 1,
  },
  {
    id: "wed-project-t",
    day: 3,
    code: "UECS2033",
    title: "Software Project Management",
    start: "09:00",
    end: "10:00",
    venue: "KB205",
    type: "Tutorial",
    group: 2,
  },
  {
    id: "wed-os-l",
    day: 3,
    code: "UECS2403",
    title: "Operating Systems",
    start: "10:00",
    end: "11:00",
    venue: "KB207",
    type: "Lecture",
    group: 1,
  },
  {
    id: "wed-os-t",
    day: 3,
    code: "UECS2403",
    title: "Operating Systems",
    start: "12:00",
    end: "13:00",
    venue: "KB321",
    type: "Tutorial",
    group: 5,
  },
  {
    id: "wed-testing",
    day: 3,
    code: "UECS2354",
    title: "Software Testing",
    start: "13:00",
    end: "15:00",
    venue: "KB207",
    type: "Lecture",
    group: 2,
  },
  {
    id: "thu-testing",
    day: 4,
    code: "UECS2354",
    title: "Software Testing",
    start: "09:00",
    end: "11:00",
    venue: "KB606",
    type: "Practical",
    group: 7,
  },
  {
    id: "thu-design",
    day: 4,
    code: "UECS2344",
    title: "Software Design",
    start: "11:00",
    end: "13:00",
    venue: "KB213",
    type: "Lecture",
    group: 1,
  },
  {
    id: "thu-web",
    day: 4,
    code: "UECS2194",
    title: "Web Application Development",
    start: "14:00",
    end: "16:00",
    venue: "KB604",
    type: "Practical",
    group: 2,
  },
];
export type AttendanceRecord = { session_id: string; week: number; status: string };
export function attendanceSummary(code: string, records: AttendanceRecord[]) {
  const ids = new Set(SESSIONS.filter((s) => s.code === code).map((s) => s.id));
  const relevant = records.filter(
    (r) => ids.has(r.session_id) && r.week >= 1 && r.week <= TEACHING_WEEKS,
  );
  const attended = relevant.filter((r) => r.status === "attended").length;
  const missed = relevant.filter((r) => r.status === "missed").length;
  const recorded = attended + missed;
  const total = ids.size * TEACHING_WEEKS;
  const rate = recorded ? (attended / recorded) * 100 : null;
  const required = Math.ceil((total * ATTENDANCE_THRESHOLD) / 100);
  const remaining = total - recorded;
  return {
    attended,
    missed,
    recorded,
    total,
    rate,
    required,
    remaining,
    atRisk: rate !== null && rate < ATTENDANCE_THRESHOLD,
    unrecoverable: attended + remaining < required,
  };
}
export function campusNow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const value = (key: string) => parts.find((p) => p.type === key)?.value ?? "00";
  return new Date(
    `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}:00`,
  );
}
