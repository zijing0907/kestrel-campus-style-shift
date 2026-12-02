import { describe, expect, it } from "vitest";
import {
  DEFAULT_STUDENT_EMAIL,
  NINETY_MIN_SLOTS,
  ONE_HOUR_SLOTS,
  STUDY_ROOMS,
  bookingPhase,
  bookingReference,
  canCheckIn,
  checkInHint,
  createDemoBookings,
  isValidUtarEmail,
  isValidUtarStudentId,
  roomAvailability,
  slotsOverlap,
  validateBookingInput,
  type StudyBooking,
} from "@/portal/studyRooms";
import { STUDENT } from "@/portal/mock";

const groupRoom = STUDY_ROOMS.find((r) => r.kind === "group")!;
const quietPod = STUDY_ROOMS.find((r) => r.kind === "pod")!;
const TODAY = new Date(2026, 11, 2); // 2026-12-02

describe("UTAR student ID and email validation", () => {
  it("accepts 7 numeric digits and faculty-code IDs", () => {
    expect(isValidUtarStudentId("2401176")).toBe(true);
    expect(isValidUtarStudentId("24UEB01176")).toBe(true);
    expect(isValidUtarStudentId(" 24ueb01924 ")).toBe(true);
  });

  it("rejects malformed student IDs", () => {
    expect(isValidUtarStudentId("")).toBe(false);
    expect(isValidUtarStudentId("240117")).toBe(false);
    expect(isValidUtarStudentId("24011768")).toBe(false);
    expect(isValidUtarStudentId("UEB01176")).toBe(false);
    expect(isValidUtarStudentId("24UE01176")).toBe(false);
    expect(isValidUtarStudentId("24UEB0117")).toBe(false);
    expect(isValidUtarStudentId("ABC1234")).toBe(false);
  });

  it("accepts only UTAR email domains", () => {
    expect(isValidUtarEmail("chewzijing@1utar.my")).toBe(true);
    expect(isValidUtarEmail("staff@utar.edu.my")).toBe(true);
    expect(isValidUtarEmail("student@gmail.com")).toBe(false);
  });
});

describe("Study room booking rules", () => {
  it("supports 1-hour and 1.5-hour slots and detects overlaps", () => {
    expect(ONE_HOUR_SLOTS[0]!.id).toBe("08:00-09:00");
    expect(NINETY_MIN_SLOTS[0]!.id).toBe("08:00-09:30");
    expect(slotsOverlap("08:00-09:00", "08:00-09:30")).toBe(true);
    expect(slotsOverlap("08:00-09:00", "09:00-10:00")).toBe(false);
  });

  it("allows booking an individual quiet pod without partners", () => {
    const result = validateBookingInput({
      room: quietPod,
      dateKey: "2026-12-05",
      slotId: ONE_HOUR_SLOTS[0]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: [],
      today: TODAY,
    });
    expect(result).toEqual({ ok: true, partners: [], bookerEmail: DEFAULT_STUDENT_EMAIL });
  });

  it("counts lead booker as 1 of 3 minimum (requires 2 partners with name and valid ID)", () => {
    const tooFew = validateBookingInput({
      room: groupRoom,
      dateKey: "2026-12-05",
      slotId: ONE_HOUR_SLOTS[1]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [{ name: "Tan Wei Ming", studentId: "2401176" }],
      existingBookings: [],
      today: TODAY,
    });
    expect(tooFew.ok).toBe(false);

    const missingName = validateBookingInput({
      room: groupRoom,
      dateKey: "2026-12-05",
      slotId: ONE_HOUR_SLOTS[1]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [
        { name: "", studentId: "2401176" },
        { name: "Lim Jia Yi", studentId: "24UEB01924" },
      ],
      existingBookings: [],
      today: TODAY,
    });
    expect(missingName.ok).toBe(false);

    const invalid = validateBookingInput({
      room: groupRoom,
      dateKey: "2026-12-05",
      slotId: ONE_HOUR_SLOTS[1]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [
        { name: "Tan Wei Ming", studentId: "2401176" },
        { name: "Lim Jia Yi", studentId: "BAD-ID" },
      ],
      existingBookings: [],
      today: TODAY,
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.invalidPartnerIndices).toEqual([1]);
    }

    const valid = validateBookingInput({
      room: groupRoom,
      dateKey: "2026-12-05",
      slotId: ONE_HOUR_SLOTS[1]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [
        { name: "Tan Wei Ming", studentId: "2401176" },
        { name: "Lim Jia Yi", studentId: "24ueb01924" },
      ],
      existingBookings: [],
      today: TODAY,
    });
    expect(valid).toEqual({
      ok: true,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      partners: [
        { name: "Tan Wei Ming", studentId: "2401176" },
        { name: "Lim Jia Yi", studentId: "24UEB01924" },
      ],
    });
  });

  it("enforces 7-day advance booking window and 1 slot per day per patron/group member", () => {
    const tooFar = validateBookingInput({
      room: quietPod,
      dateKey: "2026-12-10",
      slotId: ONE_HOUR_SLOTS[0]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: [],
      today: TODAY,
    });
    expect(tooFar.ok).toBe(false);

    const daySeven = validateBookingInput({
      room: quietPod,
      dateKey: "2026-12-09",
      slotId: ONE_HOUR_SLOTS[0]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: [],
      today: TODAY,
    });
    expect(daySeven.ok).toBe(true);

    const demo = createDemoBookings(TODAY);
    const secondSlotSameDay = validateBookingInput({
      room: quietPod,
      dateKey: demo[0]!.date,
      slotId: ONE_HOUR_SLOTS[0]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: demo,
      today: TODAY,
    });
    expect(secondSlotSameDay.ok).toBe(false);

    const partnerBookedSameDay = validateBookingInput({
      room: groupRoom,
      dateKey: demo[0]!.date,
      slotId: ONE_HOUR_SLOTS[0]!.id,
      bookerEmail: "other@1utar.my",
      bookerId: "24UEB09999",
      rawPartners: [
        { name: "Tan Wei Ming", studentId: demo[0]!.partners[0]!.studentId },
        { name: "New Member", studentId: "2409999" },
      ],
      existingBookings: demo,
      today: TODAY,
    });
    expect(partnerBookedSameDay.ok).toBe(false);
  });

  it("rejects lead booker self-ID and duplicates", () => {
    const selfId = validateBookingInput({
      room: groupRoom,
      dateKey: "2026-12-05",
      slotId: ONE_HOUR_SLOTS[2]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [
        { name: "Self", studentId: STUDENT.id },
        { name: "Lim Jia Yi", studentId: "24UEB01924" },
      ],
      existingBookings: [],
      today: TODAY,
    });
    expect(selfId.ok).toBe(false);

    const dup = validateBookingInput({
      room: groupRoom,
      dateKey: "2026-12-05",
      slotId: ONE_HOUR_SLOTS[2]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [
        { name: "Tan", studentId: "2401176" },
        { name: "Lim", studentId: "2401176" },
      ],
      existingBookings: [],
      today: TODAY,
    });
    expect(dup.ok).toBe(false);
  });
});

const NOW = new Date(2026, 11, 2, 15, 30); // 2026-12-02 15:30

function makeBooking(date: string, slotId: string, id = `t-${date}-${slotId}`): StudyBooking {
  return {
    id,
    roomId: "gdr-201",
    date,
    slotId,
    durationMinutes: 60,
    bookedBy: STUDENT.id,
    bookerName: STUDENT.name,
    bookerEmail: DEFAULT_STUDENT_EMAIL,
    partners: [],
    status: "upcoming",
  };
}

describe("Check-in window and booking reference", () => {
  it("opens check-in 15 minutes before the slot and closes it when the slot ends", () => {
    const upcoming = makeBooking("2026-12-02", "16:00-17:00");
    const open = makeBooking("2026-12-02", "15:00-16:00");
    const ended = makeBooking("2026-12-02", "14:00-15:00");

    expect(bookingPhase(upcoming, NOW)).toBe("upcoming");
    expect(canCheckIn(upcoming, NOW)).toBe(false);
    expect(checkInHint(upcoming, NOW)).toContain("15 min");

    expect(bookingPhase(open, NOW)).toBe("open");
    expect(canCheckIn(open, NOW)).toBe(true);

    expect(bookingPhase(ended, NOW)).toBe("past");
    expect(canCheckIn(ended, NOW)).toBe(false);
    expect(checkInHint(ended, NOW)).toContain("ended");
  });

  it("gives every booking a stable, unique reference code", () => {
    const booking = makeBooking("2026-12-02", "16:00-17:00");
    const ref = bookingReference(booking);
    expect(ref).toBe(bookingReference(booking));
    expect(ref).toMatch(/^LTB-20261202-1600-[0-9A-Z]{4}$/);
    expect(bookingReference({ ...booking, id: "another-id" })).not.toBe(ref);
  });
});

describe("Room availability on the browse grid", () => {
  it("counts free 1-hour slots and points at the next one that has not started", () => {
    const availability = roomAvailability(groupRoom, [makeBooking("2026-12-02", "15:00-16:00")], "2026-12-02", NOW);
    expect(availability.totalSlots).toBe(ONE_HOUR_SLOTS.length);
    expect(availability.freeSlots).toBe(ONE_HOUR_SLOTS.length - 1);
    expect(availability.nextFree?.id).toBe("16:00-17:00");
  });

  it("reports no free slots when the room is booked all day", () => {
    const allDay = ONE_HOUR_SLOTS.map((slot) => makeBooking("2026-12-02", slot.id, slot.id));
    const availability = roomAvailability(groupRoom, allDay, "2026-12-02", NOW);
    expect(availability.freeSlots).toBe(0);
    expect(availability.nextFree).toBeNull();
  });
});

describe("Demo bookings", () => {
  it("keep one slot per day and leave the group slot check-in reachable", () => {
    const morning = new Date(2026, 11, 2, 9, 0);
    const demo = createDemoBookings(morning);
    expect(new Set(demo.map((b) => b.date)).size).toBe(2);
    const group = demo.find((b) => b.roomId === "gdr-201")!;
    expect(group.partners.length).toBeGreaterThanOrEqual(2);
    expect(bookingPhase(group, morning)).toBe("upcoming");

    const lateNight = createDemoBookings(new Date(2026, 11, 2, 23, 0));
    expect(new Set(lateNight.map((b) => b.date)).size).toBe(2);
  });
});