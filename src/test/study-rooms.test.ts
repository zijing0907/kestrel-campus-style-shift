import { describe, expect, it } from "vitest";
import {
  NINETY_MIN_SLOTS,
  ONE_HOUR_SLOTS,
  STUDY_ROOMS,
  bookingPhase,
  bookingReference,
  canCancelBooking,
  canCheckIn,
  checkInHint,
  createDemoBookings,
  isReleased,
  isSlotBooked,
  isValidUtarEmail,
  isValidUtarStudentId,
  roomAvailability,
  sampleOtherBookings,
  slotHasStarted,
  slotsOverlap,
  validateBookingInput,
  withOtherBookings,
  type StudyBooking,
} from "@/portal/studyRooms";

// The signed-in person making bookings; the app takes these from their profile.
const BOOKER = { id: "24UEB01176", name: "Chew Zi Jing", email: "chew.zijing@kestrel.edu.my" };
const STUDENT = { id: BOOKER.id, name: BOOKER.name };
const DEFAULT_STUDENT_EMAIL = BOOKER.email;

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

  it("accepts Kestrel and UTAR campus email domains only", () => {
    expect(isValidUtarEmail("chew.zijing@kestrel.edu.my")).toBe(true);
    expect(isValidUtarEmail(" Siti.Rahman@KESTREL.edu.my ")).toBe(true);
    expect(isValidUtarEmail("someone@kestrel.edu.my.example.com")).toBe(false);
    expect(isValidUtarEmail("someone@notkestrel.edu")).toBe(false);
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
      bookerId: BOOKER.id,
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
      bookerId: BOOKER.id,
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
      bookerId: BOOKER.id,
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
      bookerId: BOOKER.id,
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
      bookerId: BOOKER.id,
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
      bookerId: BOOKER.id,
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
      bookerId: BOOKER.id,
      room: quietPod,
      dateKey: "2026-12-09",
      slotId: ONE_HOUR_SLOTS[0]!.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: [],
      today: TODAY,
    });
    expect(daySeven.ok).toBe(true);

    const demo = createDemoBookings(TODAY, BOOKER);
    const secondSlotSameDay = validateBookingInput({
      bookerId: BOOKER.id,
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
      bookerId: BOOKER.id,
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
      bookerId: BOOKER.id,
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
  it("opens check-in 15 minutes before the slot and closes it 15 minutes after the start", () => {
    const upcoming = makeBooking("2026-12-02", "16:00-17:00");
    const open = makeBooking("2026-12-02", "15:30-17:00");
    const noShow = makeBooking("2026-12-02", "15:00-16:00");
    const ended = makeBooking("2026-12-02", "14:00-15:00");

    expect(bookingPhase(upcoming, NOW)).toBe("upcoming");
    expect(canCheckIn(upcoming, NOW)).toBe(false);
    expect(checkInHint(upcoming, NOW)).toContain("15 min");
    expect(canCheckIn(upcoming, new Date(2026, 11, 2, 15, 45))).toBe(true);

    expect(bookingPhase(open, NOW)).toBe("open");
    expect(canCheckIn(open, NOW)).toBe(true);
    expect(checkInHint(open, NOW)).toContain("15:45");

    expect(bookingPhase(noShow, NOW)).toBe("released");
    expect(canCheckIn(noShow, NOW)).toBe(false);
    expect(checkInHint(noShow, NOW)).toContain("released");

    expect(bookingPhase(ended, NOW)).toBe("past");
    expect(canCheckIn(ended, NOW)).toBe(false);
    expect(checkInHint(ended, NOW)).toContain("ended");
  });

  it("keeps a checked-in booking until the slot ends", () => {
    const attended = { ...makeBooking("2026-12-02", "15:00-16:00"), status: "checked-in" as const };
    expect(isReleased(attended, NOW)).toBe(false);
    expect(bookingPhase(attended, NOW)).toBe("open");
    expect(bookingPhase(attended, new Date(2026, 11, 2, 16, 0))).toBe("past");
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
  it("counts only free 1-hour slots that have not started and points at the next one", () => {
    const availability = roomAvailability(groupRoom, [makeBooking("2026-12-02", "15:00-16:00")], "2026-12-02", NOW);
    expect(availability.totalSlots).toBe(ONE_HOUR_SLOTS.length);
    expect(availability.freeSlots).toBe(6); // 16:00 to 21:00 starts are still ahead at 15:30
    expect(availability.nextFree?.id).toBe("16:00-17:00");
    const tomorrow = roomAvailability(groupRoom, [], "2026-12-03", NOW);
    expect(tomorrow.freeSlots).toBe(ONE_HOUR_SLOTS.length);
  });

  it("reports no slots left late in the evening", () => {
    const late = roomAvailability(groupRoom, [], "2026-12-02", new Date(2026, 11, 2, 21, 15));
    expect(late.freeSlots).toBe(0);
    expect(late.nextFree).toBeNull();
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
    const demo = createDemoBookings(morning, BOOKER);
    expect(new Set(demo.map((b) => b.date)).size).toBe(2);
    const group = demo.find((b) => b.roomId === "gdr-201")!;
    expect(group.partners.length).toBeGreaterThanOrEqual(2);
    expect(bookingPhase(group, morning)).toBe("upcoming");

    const lateNight = createDemoBookings(new Date(2026, 11, 2, 23, 0), BOOKER);
    expect(new Set(lateNight.map((b) => b.date)).size).toBe(2);
  });
});

describe("Slots that have already started", () => {
  const book = (slotId: string, now: Date, dateKey = "2026-12-02") =>
    validateBookingInput({
      bookerId: BOOKER.id,
      room: quietPod,
      dateKey,
      slotId,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: [],
      today: new Date(2026, 11, 2),
      now,
    });

  it("treats a slot as started from its start time", () => {
    expect(slotHasStarted("2026-12-02", "16:00-17:00", NOW)).toBe(false);
    expect(slotHasStarted("2026-12-02", "15:00-16:00", NOW)).toBe(true);
    expect(slotHasStarted("2026-12-02", "15:30-17:00", NOW)).toBe(true);
    expect(slotHasStarted("2026-12-03", "08:00-09:00", NOW)).toBe(false);
  });

  it("refuses to book a slot that has ended or is in progress today", () => {
    const ended = book("08:00-09:00", NOW);
    expect(ended.ok).toBe(false);
    if (!ended.ok) expect(ended.error).toContain("already started");
    expect(book("15:00-16:00", NOW).ok).toBe(false);
    expect(book("14:00-15:30", NOW).ok).toBe(false);
  });

  it("still allows later slots today and any slot on later days", () => {
    expect(book("16:00-17:00", NOW).ok).toBe(true);
    expect(book("08:00-09:00", NOW, "2026-12-03").ok).toBe(true);
  });
});

describe("Cancelling and removing bookings", () => {
  it("allows cancelling only until the slot starts", () => {
    const later = makeBooking("2026-12-02", "16:00-17:00");
    expect(canCancelBooking(later, NOW)).toBe(true);
    expect(canCancelBooking(later, new Date(2026, 11, 2, 15, 50))).toBe(true); // check-in open, not started
    expect(canCancelBooking(later, new Date(2026, 11, 2, 16, 0))).toBe(false);
    expect(canCancelBooking(makeBooking("2026-12-02", "14:00-15:00"), NOW)).toBe(false);
    expect(canCancelBooking({ ...later, status: "checked-in" }, NOW)).toBe(false);
  });

  it("keeps a booking removed from history counting towards the one-slot-per-day limit", () => {
    const usedThisMorning = { ...makeBooking("2026-12-02", "09:00-10:00"), roomId: "pod-101", hidden: true };
    const second = validateBookingInput({
      bookerId: BOOKER.id,
      room: quietPod,
      dateKey: "2026-12-02",
      slotId: "17:00-18:00",
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: [usedThisMorning],
      today: new Date(2026, 11, 2),
      now: NOW,
    });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toContain("ONE slot per day");
  });
});

describe("No-show release", () => {
  const noShow = { ...makeBooking("2026-12-02", "14:00-15:30"), roomId: "pod-101" };

  it("releases a booking nobody checked in to by 15 minutes after the start", () => {
    expect(isReleased(noShow, new Date(2026, 11, 2, 14, 14))).toBe(false);
    expect(isReleased(noShow, new Date(2026, 11, 2, 14, 15))).toBe(true);
  });

  it("frees the room for the rest of the slot", () => {
    const at = new Date(2026, 11, 2, 14, 20);
    expect(isSlotBooked([noShow], "pod-101", "2026-12-02", "15:00-16:00")).toBe(true);
    expect(isSlotBooked([noShow], "pod-101", "2026-12-02", "15:00-16:00", at)).toBe(false);
    expect(roomAvailability(quietPod, [noShow], "2026-12-02", at).nextFree?.id).toBe("15:00-16:00");
  });

  it("still counts a released booking as the student's slot for that day", () => {
    const second = validateBookingInput({
      bookerId: BOOKER.id,
      room: STUDY_ROOMS.find((r) => r.id === "pod-102")!,
      dateKey: "2026-12-02",
      slotId: "17:00-18:00",
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: [noShow],
      today: new Date(2026, 11, 2),
      now: new Date(2026, 11, 2, 14, 20),
    });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toContain("ONE slot per day");
  });
});

describe("Other students' sample bookings", () => {
  const others = sampleOtherBookings(NOW);

  it("covers today and the next 7 days, and is the same every time for the same day", () => {
    const dates = new Set(others.map((b) => b.date));
    expect([...dates].sort()).toEqual(["2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09"]);
    expect(sampleOtherBookings(new Date(2026, 11, 2, 9, 0))).toEqual(others);
    expect(others.every((b) => b.bookedBy !== STUDENT.id)).toBe(true);
  });

  it("never double-books a room and leaves every room partly free", () => {
    for (const b of others) {
      const clash = others.filter((o) => o !== b && o.roomId === b.roomId && o.date === b.date && slotsOverlap(o.slotId, b.slotId));
      expect(clash).toEqual([]);
    }
    for (const room of STUDY_ROOMS) {
      const week = others.filter((b) => b.roomId === room.id).length;
      expect(week).toBeGreaterThan(0);
      expect(week).toBeLessThan(ONE_HOUR_SLOTS.length * 8);
    }
  });

  it("gives way to the student's own bookings and doesn't use up the student's daily slot", () => {
    const own = makeBooking("2026-12-03", "10:00-11:00");
    const merged = withOtherBookings([own], NOW);
    const clashes = merged.filter((b) => b !== own && b.roomId === own.roomId && b.date === own.date && slotsOverlap(b.slotId, own.slotId));
    expect(clashes).toEqual([]);
    const freeSlot = ONE_HOUR_SLOTS.find((s) => !isSlotBooked(merged, "pod-102", "2026-12-04", s.id))!;
    const result = validateBookingInput({
      bookerId: BOOKER.id,
      room: STUDY_ROOMS.find((r) => r.id === "pod-102")!,
      dateKey: "2026-12-04",
      slotId: freeSlot.id,
      bookerEmail: DEFAULT_STUDENT_EMAIL,
      rawPartners: [],
      existingBookings: merged,
      today: NOW,
    });
    expect(result.ok).toBe(true);
  });

  it("makes the browse grid show some slots as taken", () => {
    const merged = withOtherBookings([], NOW);
    const morning = new Date(2026, 11, 3, 7, 0);
    const busiest = Math.min(...STUDY_ROOMS.map((r) => roomAvailability(r, merged, "2026-12-03", morning).freeSlots));
    expect(busiest).toBeLessThan(ONE_HOUR_SLOTS.length);
  });
});
