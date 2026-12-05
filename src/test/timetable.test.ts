import { describe, expect, it } from "vitest";
import { SESSIONS, attendanceSummary, type AttendanceRecord } from "@/portal/timetable";
import { scheduleFor } from "@/portal/mock";
import * as mock from "@/portal/mock";
import { DEMO_ATTENDANCE } from "@/portal/attendanceDemo";
import { useAttendance } from "@/portal/useAttendance";
import { renderHook } from "@testing-library/react";
describe("supplied timetable", () => {
  it("holds no hard-coded student; identity comes from the signed-in account", () =>
    expect(mock).not.toHaveProperty("STUDENT"));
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
describe("completed-term demo attendance", () => {
  it("records all 12 sessions in every week through week 14", () => {
    expect(DEMO_ATTENDANCE).toHaveLength(168);
    for (const session of SESSIONS) {
      const rows = DEMO_ATTENDANCE.filter((r) => r.session_id === session.id);
      expect(rows.map((r) => r.week)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
      expect(rows.every((r) => r.status === "attended" || r.status === "missed")).toBe(true);
    }
  });
  it("provides completed safe and at-risk examples", () => {
    expect(attendanceSummary("UECS2194", DEMO_ATTENDANCE)).toMatchObject({
      attended: 26,
      missed: 2,
      remaining: 0,
      atRisk: false,
    });
    expect(attendanceSummary("UECS2354", DEMO_ATTENDANCE)).toMatchObject({
      attended: 22,
      missed: 6,
      remaining: 0,
      atRisk: true,
      unrecoverable: true,
    });
  });
  it("does not expose student editing or accept previous local edits", () => {
    window.localStorage.setItem("kestrel_attendance_records", "[]");
    const { result } = renderHook(() => useAttendance());
    expect(result.current.records).toEqual(DEMO_ATTENDANCE);
    expect(result.current).not.toHaveProperty("mark");
    window.localStorage.removeItem("kestrel_attendance_records");
  });
});
