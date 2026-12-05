
export type RoomKind = "group" | "pod";

export type StudyRoom = {
  id: string;
  code: string;
  name: string;
  kind: RoomKind;
  floor: string;
  minCapacity: number;
  maxCapacity: number;
  amenities: string[];
};

export type TimeSlot = {
  id: string;
  start: string;
  end: string;
  label: string;
  durationMinutes: 60 | 90;
};

export type SlotDuration = 60 | 90;

export type GroupMember = {
  name: string;
  studentId: string;
};

export type StudyBooking = {
  id: string;
  roomId: string;
  date: string; // YYYY-MM-DD
  slotId: string;
  durationMinutes: SlotDuration;
  bookedBy: string;
  bookerName: string;
  bookerEmail: string;
  partners: GroupMember[];
  status: "upcoming" | "checked-in";
  checkedInAt?: string;
  /** Removed from the student's history view; still counts for the one-slot-per-day rule. */
  hidden?: boolean;
};

export const STUDY_BOOKINGS_STORAGE = "study-bookings";
export const ADVANCE_BOOKING_DAYS = 7;
/** The signed-in person making a booking: their Student ID (or Staff ID), name and profile email. */
export type Booker = { id: string; name: string; email: string };

export const ONE_HOUR_SLOTS: TimeSlot[] = [
  { id: "08:00-09:00", start: "08:00", end: "09:00", label: "08:00 – 09:00", durationMinutes: 60 },
  { id: "09:00-10:00", start: "09:00", end: "10:00", label: "09:00 – 10:00", durationMinutes: 60 },
  { id: "10:00-11:00", start: "10:00", end: "11:00", label: "10:00 – 11:00", durationMinutes: 60 },
  { id: "11:00-12:00", start: "11:00", end: "12:00", label: "11:00 – 12:00", durationMinutes: 60 },
  { id: "12:00-13:00", start: "12:00", end: "13:00", label: "12:00 – 13:00", durationMinutes: 60 },
  { id: "13:00-14:00", start: "13:00", end: "14:00", label: "13:00 – 14:00", durationMinutes: 60 },
  { id: "14:00-15:00", start: "14:00", end: "15:00", label: "14:00 – 15:00", durationMinutes: 60 },
  { id: "15:00-16:00", start: "15:00", end: "16:00", label: "15:00 – 16:00", durationMinutes: 60 },
  { id: "16:00-17:00", start: "16:00", end: "17:00", label: "16:00 – 17:00", durationMinutes: 60 },
  { id: "17:00-18:00", start: "17:00", end: "18:00", label: "17:00 – 18:00", durationMinutes: 60 },
  { id: "18:00-19:00", start: "18:00", end: "19:00", label: "18:00 – 19:00", durationMinutes: 60 },
  { id: "19:00-20:00", start: "19:00", end: "20:00", label: "19:00 – 20:00", durationMinutes: 60 },
  { id: "20:00-21:00", start: "20:00", end: "21:00", label: "20:00 – 21:00", durationMinutes: 60 },
  { id: "21:00-22:00", start: "21:00", end: "22:00", label: "21:00 – 22:00", durationMinutes: 60 },
];

export const NINETY_MIN_SLOTS: TimeSlot[] = [
  { id: "08:00-09:30", start: "08:00", end: "09:30", label: "08:00 – 09:30", durationMinutes: 90 },
  { id: "09:30-11:00", start: "09:30", end: "11:00", label: "09:30 – 11:00", durationMinutes: 90 },
  { id: "11:00-12:30", start: "11:00", end: "12:30", label: "11:00 – 12:30", durationMinutes: 90 },
  { id: "12:30-14:00", start: "12:30", end: "14:00", label: "12:30 – 14:00", durationMinutes: 90 },
  { id: "14:00-15:30", start: "14:00", end: "15:30", label: "14:00 – 15:30", durationMinutes: 90 },
  { id: "15:30-17:00", start: "15:30", end: "17:00", label: "15:30 – 17:00", durationMinutes: 90 },
  { id: "17:00-18:30", start: "17:00", end: "18:30", label: "17:00 – 18:30", durationMinutes: 90 },
  { id: "18:30-20:00", start: "18:30", end: "20:00", label: "18:30 – 20:00", durationMinutes: 90 },
  { id: "20:00-21:30", start: "20:00", end: "21:30", label: "20:00 – 21:30", durationMinutes: 90 },
];

export const ALL_TIME_SLOTS: TimeSlot[] = [...ONE_HOUR_SLOTS, ...NINETY_MIN_SLOTS];

export function slotsForDuration(duration: SlotDuration): TimeSlot[] {
  return duration === 60 ? ONE_HOUR_SLOTS : NINETY_MIN_SLOTS;
}

export const STUDY_ROOMS: StudyRoom[] = [
  {
    id: "gdr-201",
    code: "GDR-201",
    name: "Discussion Room A",
    kind: "group",
    floor: "Level 2 · Mary Tan Library",
    minCapacity: 3,
    maxCapacity: 6,
    amenities: ['55" Smart TV', "Whiteboard", "Power outlets"],
  },
  {
    id: "gdr-202",
    code: "GDR-202",
    name: "Discussion Room B",
    kind: "group",
    floor: "Level 2 · Mary Tan Library",
    minCapacity: 3,
    maxCapacity: 6,
    amenities: ['55" Smart TV', "Whiteboard", "HDMI cable"],
  },
  {
    id: "gdr-301",
    code: "GDR-301",
    name: "Collaboration Suite",
    kind: "group",
    floor: "Level 3 · Mary Tan Library",
    minCapacity: 3,
    maxCapacity: 8,
    amenities: ['65" Smart TV', "Glass whiteboard", "Wireless casting"],
  },
  {
    id: "gdr-302",
    code: "GDR-302",
    name: "Project Room",
    kind: "group",
    floor: "Level 3 · Mary Tan Library",
    minCapacity: 3,
    maxCapacity: 8,
    amenities: ['55" Smart TV', "Dual whiteboards", "Power outlets"],
  },
  {
    id: "pod-101",
    code: "POD-101",
    name: "Quiet Pod 1",
    kind: "pod",
    floor: "Level 1 · Silent Zone",
    minCapacity: 1,
    maxCapacity: 1,
    amenities: ["Acoustic booth", "Desk lamp", "Power & USB-C"],
  },
  {
    id: "pod-102",
    code: "POD-102",
    name: "Quiet Pod 2",
    kind: "pod",
    floor: "Level 1 · Silent Zone",
    minCapacity: 1,
    maxCapacity: 1,
    amenities: ["Acoustic booth", "Desk lamp", "Power & USB-C"],
  },
  {
    id: "pod-204",
    code: "POD-204",
    name: "Window Pod 3",
    kind: "pod",
    floor: "Level 2 · Quiet Wing",
    minCapacity: 1,
    maxCapacity: 1,
    amenities: ["Acoustic booth", "Natural light", "Power & USB-C"],
  },
  {
    id: "pod-205",
    code: "POD-205",
    name: "Focus Pod 4",
    kind: "pod",
    floor: "Level 2 · Quiet Wing",
    minCapacity: 1,
    maxCapacity: 1,
    amenities: ["Acoustic booth", "Monitor stand", "Power & USB-C"],
  },
];

const UTAR_NUMERIC_ID = /^\d{7}$/;
const UTAR_FACULTY_ID = /^\d{2}[A-Z]{3}\d{5}$/;
// Campus addresses: Kestrel accounts (@kestrel.edu.my) and the UTAR student and staff domains.
const UTAR_EMAIL = /^[^\s@]+@(kestrel\.edu\.my|1utar\.my|utar\.edu\.my)$/i;

export function normalizeStudentId(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidUtarStudentId(raw: string): boolean {
  const id = normalizeStudentId(raw);
  return UTAR_NUMERIC_ID.test(id) || UTAR_FACULTY_ID.test(id);
}

export function isValidUtarEmail(raw: string): boolean {
  return UTAR_EMAIL.test(raw.trim());
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseDateKey(dateKey: string): Date | null {
  const parts = dateKey.split("-").map(Number);
  const [y, m, d] = parts;
  if (!y || !m || !d) return null;
  const parsed = new Date(y, m - 1, d);
  parsed.setHours(0, 0, 0, 0);
  return parsed;
}

export function isWithinBookingWindow(dateKey: string, today: Date): boolean {
  const target = parseDateKey(dateKey);
  if (!target) return false;
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + ADVANCE_BOOKING_DAYS);
  return target >= start && target <= end;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function slotRange(slotId: string): [number, number] | null {
  const [start, end] = slotId.split("-");
  if (!start || !end) return null;
  return [toMinutes(start), toMinutes(end)];
}

export function slotsOverlap(slotA: string, slotB: string): boolean {
  const a = slotRange(slotA);
  const b = slotRange(slotB);
  if (!a || !b) return slotA === slotB;
  return a[0] < b[1] && b[0] < a[1];
}

/**
 * Whether the room is taken for any part of this slot. Pass `now` to treat no-show bookings
 * (released 15 minutes after their start) as free again.
 */
export function isSlotBooked(
  bookings: StudyBooking[],
  roomId: string,
  dateKey: string,
  slotId: string,
  now?: Date,
): boolean {
  return bookings.some(
    (b) =>
      b.roomId === roomId &&
      b.date === dateKey &&
      slotsOverlap(b.slotId, slotId) &&
      !(now && isReleased(b, now)),
  );
}

/** True once the slot's start time has been reached (campus time). Started slots can't be booked or cancelled. */
export function slotHasStarted(dateKey: string, slotId: string, now: Date): boolean {
  const day = parseDateKey(dateKey);
  const range = slotRange(slotId);
  if (!day || !range) return false;
  const start = new Date(day);
  start.setMinutes(range[0]);
  return now >= start;
}

/**
 * A booking can be cancelled only before its slot starts. Afterwards it stays on record,
 * so cancelling can't be used to free the day for a second slot.
 */
export function canCancelBooking(booking: StudyBooking, now: Date): boolean {
  return booking.status !== "checked-in" && !slotHasStarted(booking.date, booking.slotId, now);
}

export const CHECK_IN_EARLY_MINUTES = 15;
/** Minutes after the start time that check-in stays open before a no-show booking is released. */
export const CHECK_IN_GRACE_MINUTES = 15;

function minutesAfterStart(booking: StudyBooking, minutes: number): Date | null {
  const day = parseDateKey(booking.date);
  const range = slotRange(booking.slotId);
  if (!day || !range) return null;
  const at = new Date(day);
  at.setMinutes(range[0] + minutes);
  return at;
}

/**
 * A booking nobody checked in to by 15 minutes after its start. The room is released for
 * others, but the booking still counts as the student's slot for that day.
 */
export function isReleased(booking: StudyBooking, now: Date): boolean {
  if (booking.status === "checked-in") return false;
  const deadline = minutesAfterStart(booking, CHECK_IN_GRACE_MINUTES);
  return deadline !== null && now >= deadline;
}

function slotStartAt(dayMidnight: Date, slot: TimeSlot): Date {
  const d = new Date(dayMidnight);
  d.setMinutes(toMinutes(slot.start));
  return d;
}

function slotEndAt(dayMidnight: Date, slot: TimeSlot): Date {
  const d = new Date(dayMidnight);
  d.setMinutes(toMinutes(slot.end));
  return d;
}

/** Where a booking sits relative to the current campus time. */
export function bookingPhase(
  booking: StudyBooking,
  now: Date,
): "upcoming" | "open" | "released" | "past" {
  const day = parseDateKey(booking.date);
  const range = slotRange(booking.slotId);
  if (!day || !range) return "upcoming";
  const opens = new Date(day);
  opens.setMinutes(range[0] - CHECK_IN_EARLY_MINUTES);
  const ends = new Date(day);
  ends.setMinutes(range[1]);
  if (now >= ends) return "past";
  if (isReleased(booking, now)) return "released";
  if (now >= opens) return "open";
  return "upcoming";
}

export function canCheckIn(booking: StudyBooking, now: Date): boolean {
  return bookingPhase(booking, now) === "open";
}

export function checkInHint(booking: StudyBooking, now: Date): string {
  const phase = bookingPhase(booking, now);
  if (phase === "open") {
    const closes = minutesAfterStart(booking, CHECK_IN_GRACE_MINUTES);
    if (booking.status === "checked-in" || !closes) return "Check-in is open now";
    const hhmm = `${String(closes.getHours()).padStart(2, "0")}:${String(closes.getMinutes()).padStart(2, "0")}`;
    return `Check in by ${hhmm} or the room is released`;
  }
  if (phase === "released") return `Not checked in within ${CHECK_IN_GRACE_MINUTES} min · room released`;
  if (phase === "past") return "This slot has ended";
  return `Check-in opens ${CHECK_IN_EARLY_MINUTES} min before the slot`;
}

/** Stable human-readable booking reference, e.g. LTB-20261202-1600-4F2A. */
export function bookingReference(booking: StudyBooking): string {
  const compact = booking.date.replace(/-/g, "");
  const start = (booking.slotId.split("-")[0] ?? "00:00").replace(":", "");
  let hash = 7;
  for (const ch of booking.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const suffix = hash.toString(36).toUpperCase().padStart(4, "0").slice(-4);
  return `LTB-${compact}-${start}-${suffix}`;
}

export type RoomAvailability = {
  freeSlots: number;
  totalSlots: number;
  nextFree: TimeSlot | null;
};

/** How many 1-hour slots in this room on the given date are free and have not started yet. */
export function roomAvailability(
  room: StudyRoom,
  bookings: StudyBooking[],
  dateKey: string,
  now: Date,
): RoomAvailability {
  const free = ONE_HOUR_SLOTS.filter(
    (s) => !isSlotBooked(bookings, room.id, dateKey, s.id, now) && !slotHasStarted(dateKey, s.id, now),
  );
  return { freeSlots: free.length, totalSlots: ONE_HOUR_SLOTS.length, nextFree: free[0] ?? null };
}

export type BookingValidation =
  | { ok: true; partners: GroupMember[]; bookerEmail: string }
  | { ok: false; error: string; invalidPartnerIndices: number[] };

export function validateBookingInput(params: {
  room: StudyRoom;
  dateKey: string;
  slotId: string;
  bookerEmail: string;
  rawPartners: GroupMember[];
  existingBookings: StudyBooking[];
  today: Date;
  /** Current campus time, used to refuse slots that have already started. Defaults to `today`. */
  now?: Date;
  /** Student ID (or Staff ID) of the signed-in person making the booking. */
  bookerId: string;
}): BookingValidation {
  const {
    room,
    dateKey,
    slotId,
    bookerEmail,
    rawPartners,
    existingBookings,
    today,
    now = today,
    bookerId,
  } = params;

  const cleanEmail = bookerEmail.trim().toLowerCase();
  if (!isValidUtarEmail(cleanEmail)) {
    return {
      ok: false,
      error: "Booking must use a valid campus email address (@kestrel.edu.my, @1utar.my or @utar.edu.my).",
      invalidPartnerIndices: [],
    };
  }

  if (!dateKey) {
    return { ok: false, error: "Please select a booking date.", invalidPartnerIndices: [] };
  }
  if (!isWithinBookingWindow(dateKey, today)) {
    return {
      ok: false,
      error: `Advance booking is available up to ${ADVANCE_BOOKING_DAYS} days from today.`,
      invalidPartnerIndices: [],
    };
  }
  if (!ALL_TIME_SLOTS.some((s) => s.id === slotId)) {
    return { ok: false, error: "Please select a valid time slot.", invalidPartnerIndices: [] };
  }
  if (slotHasStarted(dateKey, slotId, now)) {
    return {
      ok: false,
      error: "This time slot has already started. Please choose a later slot or another date.",
      invalidPartnerIndices: [],
    };
  }
  if (isSlotBooked(existingBookings, room.id, dateKey, slotId, now)) {
    return {
      ok: false,
      error: "This room is already booked for the selected date and time slot.",
      invalidPartnerIndices: [],
    };
  }

  const normalizedBooker = normalizeStudentId(bookerId);
  const sameDayBookings = existingBookings.filter((b) => b.date === dateKey);
  const bookedIdsToday = new Set<string>();
  for (const b of sameDayBookings) {
    bookedIdsToday.add(normalizeStudentId(b.bookedBy));
    for (const p of b.partners) {
      bookedIdsToday.add(normalizeStudentId(p.studentId));
    }
  }

  if (bookedIdsToday.has(normalizedBooker)) {
    return {
      ok: false,
      error: "Each patron or group is allowed only ONE slot per day. You already have a booking on this date.",
      invalidPartnerIndices: [],
    };
  }

  if (room.kind === "pod") {
    return { ok: true, partners: [], bookerEmail: cleanEmail };
  }

  const minPartners = room.minCapacity - 1;
  const maxPartners = room.maxCapacity - 1;
  const filledEntries = rawPartners
    .map((p, idx) => ({
      name: p.name.trim(),
      studentId: normalizeStudentId(p.studentId),
      idx,
    }))
    .filter((entry) => entry.name.length > 0 || entry.studentId.length > 0);

  if (filledEntries.length < minPartners) {
    const emptyIndices = rawPartners
      .map((p, idx) => (p.name.trim().length === 0 && p.studentId.trim().length === 0 ? idx : -1))
      .filter((idx) => idx >= 0);
    return {
      ok: false,
      error: `Minimum ${room.minCapacity} persons required (you + at least ${minPartners} partners).`,
      invalidPartnerIndices: emptyIndices,
    };
  }

  if (filledEntries.length > maxPartners) {
    return {
      ok: false,
      error: `This room allows at most ${maxPartners} partners (${room.maxCapacity} pax maximum).`,
      invalidPartnerIndices: [],
    };
  }

  const invalidIndices: number[] = [];
  const seen = new Set<string>();
  let reason = "";

  for (const { name, studentId, idx } of filledEntries) {
    if (!name) {
      invalidIndices.push(idx);
      if (!reason) {
        reason = `Please enter the full name for Partner ${idx + 1} (name and ID of all group members are required).`;
      }
    } else if (!isValidUtarStudentId(studentId)) {
      invalidIndices.push(idx);
      if (!reason) {
        reason = `Invalid UTAR student ID "${studentId || "(empty)"}". Use 7 digits (e.g. 2401176) or faculty format (e.g. 24UEB01176).`;
      }
    } else if (studentId === normalizedBooker) {
      invalidIndices.push(idx);
      if (!reason) {
        reason = "Your own student ID is already included as the lead booker.";
      }
    } else if (seen.has(studentId)) {
      invalidIndices.push(idx);
      if (!reason) {
        reason = `Duplicate partner student ID "${studentId}". Each group member must be unique.`;
      }
    } else if (bookedIdsToday.has(studentId)) {
      invalidIndices.push(idx);
      if (!reason) {
        reason = `Member ${studentId} already has a booking on this date (members cannot book another slot on the same day).`;
      }
    } else {
      seen.add(studentId);
    }
  }

  if (invalidIndices.length > 0) {
    return { ok: false, error: reason, invalidPartnerIndices: invalidIndices };
  }

  return {
    ok: true,
    bookerEmail: cleanEmail,
    partners: filledEntries.map(({ name, studentId }) => ({ name, studentId })),
  };
}

/** Fresh sample bookings for one account. */
export function createDemoBookings(now: Date, booker: Booker): StudyBooking[] {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const dayAfter = (offset: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offset);
    return d;
  };

  // Keep the group booking in a slot that has not started yet so check-in can be tried.
  const nextOpenToday = ONE_HOUR_SLOTS.find(
    (slot) => slotStartAt(today, slot).getTime() > now.getTime() + 5 * 60 * 1000,
  );
  const groupDate = nextOpenToday ? today : dayAfter(1);
  const groupSlot = nextOpenToday ?? ONE_HOUR_SLOTS[2]!;
  const podDate = dayAfter(nextOpenToday ? 1 : 2);
  const podSlot = ONE_HOUR_SLOTS[2]!;

  return [
    {
      id: "demo-gdr-201",
      roomId: "gdr-201",
      date: formatDateKey(groupDate),
      slotId: groupSlot.id,
      durationMinutes: 60,
      bookedBy: booker.id,
      bookerName: booker.name,
      bookerEmail: booker.email,
      partners: [
        { name: "Tan Wei Ming", studentId: "24UEB01924" },
        { name: "Lim Jia Yi", studentId: "2403812" },
      ],
      status: "upcoming",
    },
    {
      id: "demo-pod-101",
      roomId: "pod-101",
      date: formatDateKey(podDate),
      slotId: podSlot.id,
      durationMinutes: 60,
      bookedBy: booker.id,
      bookerName: booker.name,
      bookerEmail: booker.email,
      partners: [],
      status: "upcoming",
    },
  ];
}

function hashString(text: string): number {
  let hash = 2166136261;
  for (const ch of text) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  return hash;
}

/** Fictional IDs for other students; chosen so they don't clash with the example IDs shown in the form. */
const OTHER_STUDENT_IDS = ["22UEB03417", "2207718", "23UEM02291", "2301954", "22UGB04460", "2305127", "23UEB01588", "2209342"];

/**
 * Fictional 1-hour bookings by other students for today and the next 7 days, so rooms look
 * realistically busy (more so from 11:00 to 18:00). The same day always gives the same result,
 * and nothing is stored.
 */
export function sampleOtherBookings(now: Date): StudyBooking[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const result: StudyBooking[] = [];
  for (let offset = 0; offset <= ADVANCE_BOOKING_DAYS; offset++) {
    const day = new Date(start);
    day.setDate(day.getDate() + offset);
    const dateKey = formatDateKey(day);
    for (const room of STUDY_ROOMS) {
      for (const slot of ONE_HOUR_SLOTS) {
        const peak = slot.start >= "11:00" && slot.start < "18:00";
        const chance = (room.kind === "group" ? 30 : 25) + (peak ? 20 : 0);
        const seed = hashString(`${room.id}|${dateKey}|${slot.id}`);
        if (seed % 100 >= chance) continue;
        result.push({
          id: `other-${room.id}-${dateKey}-${slot.start}`,
          roomId: room.id,
          date: dateKey,
          slotId: slot.id,
          durationMinutes: 60,
          bookedBy: OTHER_STUDENT_IDS[seed % OTHER_STUDENT_IDS.length]!,
          bookerName: "Another student",
          bookerEmail: "",
          partners: [],
          status: "checked-in",
        });
      }
    }
  }
  return result;
}

/** The student's own bookings plus other students' sample bookings that don't clash with them. */
export function withOtherBookings(own: StudyBooking[], now: Date): StudyBooking[] {
  const others = sampleOtherBookings(now).filter(
    (o) => !own.some((b) => b.roomId === o.roomId && b.date === o.date && slotsOverlap(b.slotId, o.slotId)),
  );
  return [...own, ...others];
}
