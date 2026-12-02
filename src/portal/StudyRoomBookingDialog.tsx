import { useEffect, useMemo, useState } from "react";
import { CalendarIcon, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { STUDENT } from "./mock";
import { campusNow } from "./timetable";
import {
  ADVANCE_BOOKING_DAYS,
  DEFAULT_STUDENT_EMAIL,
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
  bookings: StudyBooking[];
  onClose: () => void;
  onConfirm: (booking: StudyBooking) => void;
};

export function StudyRoomBookingDialog({ room, bookings, onClose, onConfirm }: Props) {
  const today = useMemo(() => startOfDay(campusNow()), []);
  const maxDate = useMemo(() => addDays(today, ADVANCE_BOOKING_DAYS), [today]);
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [duration, setDuration] = useState<SlotDuration>(60);
  const [slotId, setSlotId] = useState<string>("");
  const [bookerEmail, setBookerEmail] = useState<string>(DEFAULT_STUDENT_EMAIL);
  const [partners, setPartners] = useState<GroupMember[]>([]);
  const [error, setError] = useState<string>("");
  const [invalidIndices, setInvalidIndices] = useState<number[]>([]);

  const dateKey = formatDateKey(selectedDate);
  const slots = useMemo(() => slotsForDuration(duration), [duration]);

  useEffect(() => {
    if (!room) return;
    const now = startOfDay(campusNow());
    const bookedDates = new Set(
      bookings.filter((b) => b.bookedBy === STUDENT.id).map((b) => b.date),
    );
    let initialDate = now;
    for (let offset = 0; offset <= ADVANCE_BOOKING_DAYS; offset++) {
      const candidate = addDays(now, offset);
      if (!bookedDates.has(formatDateKey(candidate))) {
        initialDate = candidate;
        break;
      }
    }
    const initialKey = formatDateKey(initialDate);
    const initialSlots = slotsForDuration(60);
    const firstOpen = initialSlots.find((s) => !isSlotBooked(bookings, room.id, initialKey, s.id));
    setSelectedDate(initialDate);
    setDuration(60);
    setSlotId(firstOpen?.id ?? "");
    setBookerEmail(DEFAULT_STUDENT_EMAIL);
    setPartners(
      room.kind === "group"
        ? Array.from({ length: room.minCapacity - 1 }, () => ({ name: "", studentId: "" }))
        : [],
    );
    setError("");
    setInvalidIndices([]);
  }, [room, bookings]);

  useEffect(() => {
    if (!room) return;
    const exists = slots.some((s) => s.id === slotId);
    if (!exists || isSlotBooked(bookings, room.id, dateKey, slotId)) {
      const nextOpen = slots.find((s) => !isSlotBooked(bookings, room.id, dateKey, s.id));
      setSlotId(nextOpen?.id ?? "");
    }
  }, [room, bookings, dateKey, slotId, slots]);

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
      bookedBy: STUDENT.id,
      bookerName: STUDENT.name,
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
            <Label htmlFor="booker-email">UTAR email address</Label>
            <Input
              id="booker-email"
              type="email"
              value={bookerEmail}
              onChange={(e) => {
                setBookerEmail(e.target.value);
                if (error) setError("");
              }}
              placeholder="yourname@1utar.my"
            />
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
                    return day < today || day > maxDate;
                  }}
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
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
                const booked = isSlotBooked(bookings, room.id, dateKey, slot.id);
                const selected = slotId === slot.id && !booked;
                return (
                  <Button
                    key={slot.id}
                    type="button"
                    size="sm"
                    variant={selected ? "default" : "outline"}
                    disabled={booked}
                    aria-pressed={selected}
                    onClick={() => {
                      setSlotId(slot.id);
                      setError("");
                    }}
                    className="justify-between tabular-nums"
                  >
                    <span>{slot.label}</span>
                    {booked && <span className="text-[10px] uppercase">Booked</span>}
                  </Button>
                );
              })}
            </div>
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
                Member 1 (Lead): <strong className="text-foreground">{STUDENT.name}</strong> ·{" "}
                <strong className="text-foreground">{STUDENT.id}</strong>. Enter full name and UTAR ID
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
            <Button type="submit" disabled={!slotId}>
              Confirm booking
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}