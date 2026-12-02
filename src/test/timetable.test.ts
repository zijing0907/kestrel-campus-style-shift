import { describe, expect, it } from "vitest";
import { SESSIONS, attendanceSummary, type AttendanceRecord } from "@/portal/timetable";
import { STUDENT, scheduleFor } from "@/portal/mock";
import {
  ATTENDANCE_STORAGE_KEY,
  readStoredAttendance,
  writeStoredAttendance,
} from "@/portal/useAttendance";
describe("supplied timetable", () => {
  it("uses the supplied student identity", () =>
    expect(STUDENT).toMatchObject({ name: "Chew Zi Jing", id: "24UEB01176" }));
  it.each([
    ["mon-web", 1, "UECS2194", "09:00", "11:00", "KB207", "Lecture", 1],
    ["mon-project", 1, "UECS2033", "13:00", "15:00", "KB213", "Lecture", 1],
    ["tue-os", 2, "UECS2403", "08:00", "10:00", "KB213", "Lecture", 1],
    ["tue-design", 2, "UECS2344", "14:00", "16:00", "KB605", "Practical", 4],
    ["wed-project-l", 3, "UECS2033", "08:00", "09:00", "KB209", "Lecture", 1],
    ["wed-project-t", 3, "UECS2033", "09:00", "10:00", "KB205", "Tutorial", 2],
    ["wed-os-l", 3, "UECS2403", "10:00", "11:00", "KB207", "Lecture", 1],
    ["wed-os-t", 3, "UECS2403", "12:00", "13:00", "KB321", "Tutorial", 5],
    ["wed-testing", 3, "UECS2354", "13:00", "15:00", "KB207", "Lecture", 2],
    ["thu-testing", 4, "UECS2354", "09:00", "11:00", "KB606", "Practical", 7],
    ["thu-design", 4, "UECS2344", "11:00", "13:00", "KB213", "Lecture", 1],
    ["thu-web", 4, "UECS2194", "14:00", "16:00", "KB604", "Practical", 2],
  ])("matches %s exactly", (id, day, code, start, end, venue, type, group) =>
    expect(SESSIONS.find((s) => s.id === id)).toMatchObject({
      day,
      code,
      start,
      end,
      venue,
      type,
      group,
    }),
  );
  it("has no Friday or weekend classes", () => {
    for (const d of [4, 5, 6]) expect(scheduleFor(new Date(2026, 11, d)).events).toEqual([]);
  });
  it("gives Wednesday its five physical classes", () => {
    const events = scheduleFor(new Date(2026, 11, 2)).events;
    expect(events).toHaveLength(5);
    expect(events.map((e) => e.start)).toEqual(["08:00", "09:00", "10:00", "12:00", "13:00"]);
    expect(events.every((e) => e.place.includes("Physical · Weeks 1–14"))).toBe(true);
  });
});
const records = (attended: number, missed: number): AttendanceRecord[] =>
  Array.from({ length: attended + missed }, (_, i) => ({
    session_id: i < 14 ? "mon-web" : "thu-web",
    week: (i % 14) + 1,
    status: i < attended ? "attended" : "missed",
  }));
describe("80% attendance rule", () => {
  it("exactly 80% meets the minimum", () =>
    expect(attendanceSummary("UECS2194", records(4, 1))).toMatchObject({
      rate: 80,
      atRisk: false,
    }));
  it("below 80% warns", () =>
    expect(attendanceSummary("UECS2194", records(3, 1))).toMatchObject({ rate: 75, atRisk: true }));
  it("does not count unmarked sessions as missed", () =>
    expect(attendanceSummary("UECS2194", [])).toMatchObject({
      rate: null,
      missed: 0,
      remaining: 28,
      atRisk: false,
    }));
  it("uses fourteen weeks and counts each scheduled session", () => {
    expect(attendanceSummary("UECS2194", []).total).toBe(28);
    expect(attendanceSummary("UECS2033", []).total).toBe(42);
  });
  it("requires 23 of 28 sessions to reach 80%", () =>
    expect(attendanceSummary("UECS2194", []).required).toBe(23));
  it("warns when the remaining classes cannot recover eligibility", () =>
    expect(attendanceSummary("UECS2194", records(0, 6)).unrecoverable).toBe(true));
});
describe("local attendance persistence", () => {
  it("persists valid records under kestrel_attendance_records and ignores invalid entries", () => {
    window.localStorage.removeItem(ATTENDANCE_STORAGE_KEY);
    expect(readStoredAttendance()).toEqual([]);
    writeStoredAttendance([
      { session_id: "mon-web", week: 1, status: "attended" },
      { session_id: "thu-web", week: 1, status: "missed" },
    ]);
    expect(readStoredAttendance()).toEqual([
      { session_id: "mon-web", week: 1, status: "attended" },
      { session_id: "thu-web", week: 1, status: "missed" },
    ]);
    window.localStorage.setItem(
      ATTENDANCE_STORAGE_KEY,
      JSON.stringify([
        { session_id: "mon-web", week: 2, status: "attended" },
        { session_id: "mon-web", week: 2, status: "invalid" },
      ]),
    );
    expect(readStoredAttendance()).toEqual([{ session_id: "mon-web", week: 2, status: "attended" }]);
    window.localStorage.removeItem(ATTENDANCE_STORAGE_KEY);
  });
});
