import { useEffect, useMemo, useState } from "react";
import { CalendarIcon, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useBooker } from "./useStudyBookings";
import { campusNow } from "./timetable";
import {
  ADVANCE_BOOKING_DAYS,
  ALL_TIME_SLOTS,
  slotHasStarted,
  slotsForDuration,
  formatDateKey,
  isSlotBooked,
  validateBookingInput,
  type GroupMember,
  type SlotDuration,
  type StudyBooking,
  type StudyRoom,
} from "./studyRooms";

const DATE_FMT = new Intl.DateTimeFormat("en-MY", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

type Props = {
  room: StudyRoom | null;
  /** Your bookings plus other students' bookings (they occupy rooms too). */
  bookings: StudyBooking[];
  /** Current campus time from the page's ticking clock. */
  now: Date;
  onClose: () => void;
  onConfirm: (booking: StudyBooking) => void;
};

export function StudyRoomBookingDialog({ room, bookings, now, onClose, onConfirm }: Props) {
  const booker = useBooker();
  const today = startOfDay(now);
  const todayKey = formatDateKey(today);
  const maxDate = addDays(today, ADVANCE_BOOKING_DAYS);
  // Today stays selectable only while at least one slot (of either length) has not started.
  const todayHasSlotsLeft = ALL_TIME_SLOTS.some((s) => !slotHasStarted(todayKey, s.id, now));
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [duration, setDuration] = useState<SlotDuration>(60);
  const [slotId, setSlotId] = useState<string>("");
  // The booker email always comes from the signed-in profile; it cannot be typed in.
  const bookerEmail = booker.email;
  const [partners, setPartners] = useState<GroupMember[]>([]);
  const [error, setError] = useState<string>("");
  const [invalidIndices, setInvalidIndices] = useState<number[]>([]);

  const dateKey = formatDateKey(selectedDate);
  const slots = useMemo(() => slotsForDuration(duration), [duration]);
  // One slot per day: days you already booked (including ones removed from history) can't be picked.
  const ownBookedDates = useMemo(
    () => new Set(bookings.filter((b) => b.bookedBy === booker.id).map((b) => b.date)),
    [bookings, booker.id],
  );
  const dateAlreadyBooked = ownBookedDates.has(dateKey);

  useEffect(() => {
    if (!room) return;
    const current = campusNow();
    const start = startOfDay(current);
    const bookedDates = new Set(
      bookings.filter((b) => b.bookedBy === booker.id).map((b) => b.date),
    );
    const openSlot = (key: string) =>
      slotsForDuration(60).find(
        (s) =>
          !isSlotBooked(bookings, room.id, key, s.id, current) && !slotHasStarted(key, s.id, current),
      );
    // Open on the first day you have no booking yet and that still has a slot to book.
    let initialDate = start;
    for (let offset = 0; offset <= ADVANCE_BOOKING_DAYS; offset++) {
      const candidate = addDays(start, offset);
      const key = formatDateKey(candidate);
      if (!bookedDates.has(key) && openSlot(key)) {
        initialDate = candidate;
        break;
      }
    }
    const firstOpen = openSlot(formatDateKey(initialDate));
    setSelectedDate(initialDate);
    setDuration(60);
    setSlotId(firstOpen?.id ?? "");
    setPartners(
      room.kind === "group"
        ? Array.from({ length: room.minCapacity - 1 }, () => ({ name: "", studentId: "" }))
        : [],
    );
    setError("");
    setInvalidIndices([]);
  }, [room, bookings, booker.id]);

  useEffect(() => {
    if (!room) return;
    const unavailable = (id: string) =>
      isSlotBooked(bookings, room.id, dateKey, id, now) || slotHasStarted(dateKey, id, now);
    const exists = slots.some((s) => s.id === slotId);
    if (!exists || unavailable(slotId)) {
      const nextOpen = slots.find((s) => !unavailable(s.id));
      const nextId = nextOpen?.id ?? "";
      if (nextId !== slotId) setSlotId(nextId);
    }
  }, [room, bookings, dateKey, slotId, slots, now]);

  if (!room) return null;

  const minPartners = room.kind === "group" ? room.minCapacity - 1 : 0;
  const maxPartners = room.kind === "group" ? room.maxCapacity - 1 : 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!room) return;
    const result = validateBookingInput({
      room,
      dateKey,
      slotId,
      bookerEmail,
      rawPartners: partners,
      existingBookings: bookings,
      today,
      now: campusNow(),
      bookerId: booker.id,
    });
    if (!result.ok) {
      setError(result.error);
      setInvalidIndices(result.invalidPartnerIndices);
      return;
    }
    onConfirm({
      id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      roomId: room.id,
      date: dateKey,
      slotId,
      durationMinutes: duration,
      bookedBy: booker.id,
      bookerName: booker.name,
      bookerEmail: result.bookerEmail,
      partners: result.partners,
      status: "upcoming",
    });
    onClose();
  }

  return (
    <Dialog open={room !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogTitle>
          Book {room.code} · {room.name}
        </DialogTitle>
        <DialogDescription>
          {room.floor} · {room.kind === "group" ? `${room.minCapacity}–${room.maxCapacity} pax` : "1 pax"} · Max 1 slot per day
        </DialogDescription>

        <form onSubmit={handleSubmit} className="space-y-5 pt-2" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="booker-email">Campus email address</Label>
            <Input
              id="booker-email"
              type="email"
              value={bookerEmail}
              readOnly
              aria-describedby="booker-email-note"
            />
            <p id="booker-email-note" className="text-xs text-muted-foreground">
              Taken from your Kestrel Campus profile.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="booking-date-trigger">Date</Label>
              <span className="text-xs text-muted-foreground">Up to 7 days in advance</span>
            </div>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  id="booking-date-trigger"
                  type="button"
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <CalendarIcon className="size-4" />
                  {DATE_FMT.format(selectedDate)}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(d) => {
                    if (d) {
                      setSelectedDate(startOfDay(d));
                      setCalendarOpen(false);
                      setError("");
                    }
                  }}
                  disabled={(d) => {
                    const day = startOfDay(d);
                    if (day < today || day > maxDate) return true;
                    const key = formatDateKey(day);
                    if (ownBookedDates.has(key)) return true;
                    return key === todayKey && !todayHasSlotsLeft;
                  }}
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
            {dateAlreadyBooked ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                You already have a booking on this date. Only one slot per day is allowed, so pick another date.
              </p>
            ) : ownBookedDates.size > 0 ? (
              <p className="text-xs text-muted-foreground">Greyed-out dates are days you have already booked.</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Time slot</Label>
              <div className="flex gap-1" role="group" aria-label="Slot duration">
                <Button
                  type="button"
                  size="sm"
                  variant={duration === 60 ? "default" : "outline"}
                  aria-pressed={duration === 60}
                  onClick={() => {
                    setDuration(60);
                    setError("");
                  }}
                  className="h-7 px-2.5 text-xs"
                >
                  1 hour
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={duration === 90 ? "default" : "outline"}
                  aria-pressed={duration === 90}
                  onClick={() => {
                    setDuration(90);
                    setError("");
                  }}
                  className="h-7 px-2.5 text-xs"
                >
                  1 hr 30 min
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Time slot">
              {slots.map((slot) => {
                const booked = isSlotBooked(bookings, room.id, dateKey, slot.id, now);
                const started = slotHasStarted(dateKey, slot.id, now);
                const selected = slotId === slot.id && !booked && !started;
                return (
                  <Button
                    key={slot.id}
                    type="button"
                    size="sm"
                    variant={selected ? "default" : "outline"}
                    disabled={booked || started}
                    aria-pressed={selected}
                    onClick={() => {
                      setSlotId(slot.id);
                      setError("");
                    }}
                    className="justify-between tabular-nums"
                  >
                    <span>{slot.label}</span>
                    {booked ? (
                      <span className="text-[10px] uppercase">Booked</span>
                    ) : started ? (
                      <span className="text-[10px] uppercase">Passed</span>
                    ) : null}
                  </Button>
                );
              })}
            </div>
            {!slotId && !dateAlreadyBooked && (
              <p className="text-xs text-muted-foreground">
                No {duration === 90 ? "1 hr 30 min" : "1-hour"} slots left on this date. Choose another date
                {duration === 90 ? " or the 1-hour length" : ""}.
              </p>
            )}
          </div>

          {room.kind === "group" && (
            <div className="space-y-3 rounded-lg border border-border bg-secondary/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-navy">
                  <Users className="size-4" />
                  <span>Group members (min {room.minCapacity} pax)</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  You + {minPartners}–{maxPartners} partners
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Member 1 (Lead): <strong className="text-foreground">{booker.name}</strong> ·{" "}
                <strong className="text-foreground">{booker.id}</strong>. Enter full name and UTAR ID
                (7 digits e.g. 2401176 or faculty code e.g. 24UEB01176) for each partner.
              </p>
              <div className="space-y-2">
                {partners.map((partner, idx) => (
                  <div key={idx} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
                    <Input
                      aria-label={`Partner ${idx + 1} full name`}
                      aria-invalid={invalidIndices.includes(idx)}
                      placeholder={`Partner ${idx + 1} full name`}
                      value={partner.name}
                      onChange={(e) => {
                        const next = [...partners];
                        next[idx] = { ...partner, name: e.target.value };
                        setPartners(next);
                        if (invalidIndices.includes(idx)) {
                          setInvalidIndices((prev) => prev.filter((i) => i !== idx));
                        }
                        if (error) setError("");
                      }}
                      className={cn("bg-background", invalidIndices.includes(idx) && "border-destructive")}
                    />
                    <Input
                      aria-label={`Partner ${idx + 1} student ID`}
                      aria-invalid={invalidIndices.includes(idx)}
                      placeholder="24UEB01924 / 2401176"
                      value={partner.studentId}
                      onChange={(e) => {
                        const next = [...partners];
                        next[idx] = { ...partner, studentId: e.target.value };
                        setPartners(next);
                        if (invalidIndices.includes(idx)) {
                          setInvalidIndices((prev) => prev.filter((i) => i !== idx));
                        }
                        if (error) setError("");
                      }}
                      className={cn(
                        "bg-background uppercase",
                        invalidIndices.includes(idx) && "border-destructive",
                      )}
                    />
                    {idx >= minPartners ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove partner ${idx + 1}`}
                        onClick={() => setPartners((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    ) : (
                      <span className="w-0" />
                    )}
                  </div>
                ))}
              </div>
              {partners.length < maxPartners && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPartners((prev) => [...prev, { name: "", studentId: "" }])}
                >
                  <Plus className="size-3.5" /> Add partner
                </Button>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!slotId || dateAlreadyBooked}>
              Confirm booking
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}