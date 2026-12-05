import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DoorOpen,
  MapPin,
  Monitor,
  QrCode,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { campusNow } from "./timetable";
import { useCampusClock } from "./useCampusClock";
import {
  ALL_TIME_SLOTS,
  bookingPhase,
  bookingReference,
  canCancelBooking,
  canCheckIn,
  checkInHint,
  formatDateKey,
  roomAvailability,
  STUDY_ROOMS,
  withOtherBookings,
  type RoomKind,
  type StudyBooking,
  type StudyRoom,
} from "./studyRooms";
import { useBooker, useStudyBookings } from "./useStudyBookings";
import { StudyRoomBookingDialog } from "./StudyRoomBookingDialog";

const ROOM_BY_ID = new Map(STUDY_ROOMS.map((r) => [r.id, r]));
const SLOT_BY_ID = new Map(ALL_TIME_SLOTS.map((s) => [s.id, s]));

function formatBookingDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Intl.DateTimeFormat("en-MY", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

function durationLabel(booking: StudyBooking): string {
  return booking.durationMinutes === 90 ? "1 hr 30 min" : "1 hr";
}

export function StudyRoomsPage() {
  const booker = useBooker();
  const [tab, setTab] = useState<"browse" | "bookings">("browse");
  const [filter, setFilter] = useState<"all" | RoomKind>("all");
  const [bookingRoom, setBookingRoom] = useState<StudyRoom | null>(null);
  const [notice, setNotice] = useState<string>("");
  const [confirmCancelId, setConfirmCancelId] = useState<string>("");
  const { bookings, addBooking, checkInBooking, cancelBooking, hideBooking } = useStudyBookings();

  const now = useCampusClock();
  const todayKey = formatDateKey(now);
  // Rooms are shared: other students' sample bookings take up slots too. Recomputed once per day.
  const roomBookings = useMemo(
    () => withOtherBookings(bookings, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bookings, todayKey],
  );

  const visibleRooms = filter === "all" ? STUDY_ROOMS : STUDY_ROOMS.filter((r) => r.kind === filter);

  const { activeBookings, pastBookings } = useMemo(() => {
    const active: StudyBooking[] = [];
    const past: StudyBooking[] = [];
    for (const b of bookings) {
      if (b.hidden) continue;
      const phase = bookingPhase(b, now);
      if (phase === "past" || phase === "released") past.push(b);
      else active.push(b);
    }
    return { activeBookings: active, pastBookings: past.reverse() };
  }, [bookings, now]);

  function handleConfirmBooking(booking: StudyBooking) {
    addBooking(booking);
    const room = ROOM_BY_ID.get(booking.roomId);
    const slot = SLOT_BY_ID.get(booking.slotId);
    setNotice(
      `Booked ${room?.code ?? booking.roomId} for ${formatBookingDate(booking.date)} (${slot?.label ?? booking.slotId}) · Ref ${bookingReference(booking)}.`,
    );
    setTab("bookings");
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5">
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft />
              Dashboard
            </Link>
          </Button>
          <span className="font-display text-lg text-navy">MY KESTREL</span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="text-xs font-semibold uppercase text-brand">Mary Tan Library · Room Booking</p>
            <h1 className="mt-2 font-display text-3xl uppercase text-navy sm:text-4xl">Study Rooms</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {booker.name} <span className="mx-2">·</span> {booker.id}
            </p>
          </div>
          <div className="flex gap-6 text-sm">
            <span>
              <strong className="block font-display text-2xl text-navy">4</strong>Group rooms
            </span>
            <span>
              <strong className="block font-display text-2xl text-navy">4</strong>Quiet pods
            </span>
            <span>
              <strong className="block font-display text-2xl text-navy">{activeBookings.length}</strong>Active bookings
            </span>
          </div>
        </div>

        <div role="tablist" aria-label="Study rooms sections" className="flex gap-2 border-b border-border py-3">
          <Button
            role="tab"
            aria-selected={tab === "browse"}
            variant={tab === "browse" ? "default" : "ghost"}
            onClick={() => setTab("browse")}
          >
            <DoorOpen />
            Browse Rooms
          </Button>
          <Button
            role="tab"
            aria-selected={tab === "bookings"}
            variant={tab === "bookings" ? "default" : "ghost"}
            onClick={() => setTab("bookings")}
          >
            <CalendarCheck />
            My Bookings ({activeBookings.length})
          </Button>
        </div>

        {notice && (
          <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary px-4 py-3 text-sm">
            <span>{notice}</span>
            <button className="text-xs font-semibold text-navy underline" onClick={() => setNotice("")}>
              Dismiss
            </button>
          </div>
        )}

        {tab === "browse" ? (
          <section aria-label="Library study rooms" className="space-y-5 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl text-navy">Available study spaces</h2>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter room type">
                {(
                  [
                    ["all", "All spaces"],
                    ["group", "Group Discussion (3–8 pax)"],
                    ["pod", "Individual Quiet Pods (1 pax)"],
                  ] as const
                ).map(([value, label]) => (
                  <Button
                    key={value}
                    size="sm"
                    variant={filter === value ? "default" : "outline"}
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visibleRooms.map((room) => {
                const availability = roomAvailability(room, roomBookings, todayKey, now);
                return (
                  <article
                    key={room.id}
                    className="flex flex-col justify-between rounded-lg border border-border bg-card p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold uppercase tracking-wide text-brand">
                          {room.code}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs font-medium text-navy">
                          {room.kind === "group" ? <Users className="size-3.5" /> : <User className="size-3.5" />}
                          {room.kind === "group" ? `${room.minCapacity}–${room.maxCapacity} pax` : "1 pax"}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-navy">{room.name}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" />
                        {room.floor}
                      </p>
                      <ul className="mt-3 flex flex-wrap gap-1.5">
                        {room.amenities.map((item) => (
                          <li
                            key={item}
                            className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground"
                          >
                            <Monitor className="size-3" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-5 border-t border-border pt-4">
                      <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                          {availability.freeSlots > 0
                            ? `${availability.freeSlots} ${availability.freeSlots === 1 ? "slot" : "slots"} left today`
                            : "No slots left today"}
                        </span>
                        {availability.nextFree && (
                          <span className="font-medium text-navy">
                            next {availability.nextFree.start}
                          </span>
                        )}
                      </p>
                      <Button size="sm" className="mt-2 w-full" onClick={() => setBookingRoom(room)}>
                        {availability.freeSlots === 0 ? "Book for another day" : "Book slot"}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside aria-label="Online booking rules" className="rounded-lg border border-border bg-secondary/40 p-5">
              <h3 className="font-display text-base uppercase text-navy">Online Booking Rules</h3>
              <ol className="mt-2 list-[lower-alpha] space-y-1 pl-5 text-xs text-muted-foreground">
                <li>Bookings are made with the campus email address on your profile (@kestrel.edu.my).</li>
                <li>Advance booking is available up to 7 days from today.</li>
                <li>Group discussion rooms require a minimum of 3 persons (lead booker + at least 2 partners), up to room capacity.</li>
                <li>Full name and UTAR student ID of all group members must be provided during booking.</li>
                <li>Slots are available in 1-hour or 1 hour 30 minute durations.</li>
                <li>Each patron or group is allowed ONE slot per day; members from the same group cannot book another slot on the same day.</li>
                <li>
                  Check-in opens 15 minutes before the slot and closes 15 minutes after it starts. If nobody checks in
                  by then, the room is released for others, and the booking still counts as your slot for that day.
                </li>
              </ol>
            </aside>
          </section>
        ) : (
          <section aria-label="My bookings" className="space-y-4 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl text-navy">My active &amp; upcoming bookings</h2>
              <Button size="sm" variant="outline" onClick={() => setTab("browse")}>
                Book another room
              </Button>
            </div>

            {activeBookings.length === 0 ? (
              <div className="rounded-lg border border-border py-14 text-center">
                <DoorOpen className="mx-auto size-9 text-muted-foreground" />
                <h3 className="mt-3 font-display text-2xl text-navy">No active bookings</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Browse group discussion rooms or quiet pods to reserve a study slot.
                </p>
                <Button size="sm" className="mt-4" onClick={() => setTab("browse")}>
                  Browse study rooms
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {activeBookings.map((booking) => {
                  const room = ROOM_BY_ID.get(booking.roomId);
                  const slot = SLOT_BY_ID.get(booking.slotId);
                  const checkedIn = booking.status === "checked-in";
                  const openNow = canCheckIn(booking, now);
                  const cancellable = canCancelBooking(booking, now);
                  return (
                    <article
                      key={booking.id}
                      className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border bg-card p-5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-semibold text-brand">
                            {room?.code ?? booking.roomId}
                          </span>
                          <h3 className="text-base font-semibold text-navy">
                            {room?.name ?? "Study Room"}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${
                              checkedIn
                                ? "bg-chart-2/15 text-chart-2"
                                : openNow
                                  ? "bg-brand/15 text-brand"
                                  : "bg-secondary text-navy"
                            }`}
                          >
                            {checkedIn ? <CheckCircle2 className="size-3.5" /> : <Clock className="size-3.5" />}
                            {checkedIn
                              ? `Checked in${booking.checkedInAt ? ` · ${booking.checkedInAt}` : ""}`
                              : openNow
                                ? "Ready to check in"
                                : "Upcoming"}
                          </span>
                        </div>
                        <p className="text-sm text-foreground">
                          {formatBookingDate(booking.date)} · {slot?.label ?? booking.slotId} (
                          {durationLabel(booking)})
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {room?.floor} · {booking.bookerEmail} · Ref{" "}
                          <span className="font-medium text-foreground">{bookingReference(booking)}</span>
                        </p>
                        {booking.partners.length > 0 && (
                          <p className="pt-1 text-xs text-muted-foreground">
                            Group ({booking.partners.length + 1} pax):{" "}
                            <strong className="text-foreground">
                              {booking.bookerName} ({booking.bookedBy})
                            </strong>
                            , {booking.partners.map((p) => `${p.name} (${p.studentId})`).join(", ")}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-stretch gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant={checkedIn ? "outline" : "default"}
                            disabled={checkedIn || !openNow}
                            onClick={() => {
                              checkInBooking(booking.id);
                              setNotice(`Checked in to ${room?.code ?? booking.roomId}.`);
                            }}
                          >
                            <QrCode className="size-4" />
                            {checkedIn ? "Checked in" : "Check in"}
                          </Button>
                          {!cancellable ? null : confirmCancelId === booking.id ? (
                            <>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setConfirmCancelId("");
                                  if (!canCancelBooking(booking, campusNow())) {
                                    setNotice("This slot has already started, so it can no longer be cancelled.");
                                    return;
                                  }
                                  cancelBooking(booking.id);
                                  setNotice(`Cancelled booking ${bookingReference(booking)}.`);
                                }}
                              >
                                <XCircle className="size-4" />
                                Confirm cancel
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setConfirmCancelId("")}>
                                Keep
                              </Button>
                            </>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => setConfirmCancelId(booking.id)}>
                              <XCircle className="size-4" />
                              Cancel
                            </Button>
                          )}
                        </div>
                        <span className="text-right text-[11px] text-muted-foreground">
                          {checkedIn ? "Attendance recorded for this slot" : checkInHint(booking, now)}
                        </span>
                        {!cancellable && !checkedIn && (
                          <span className="text-right text-[11px] text-muted-foreground">
                            Slot has started · can't be cancelled
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {pastBookings.length > 0 && (
              <div className="space-y-3 pt-4">
                <h3 className="font-display text-lg text-navy">Past bookings</h3>
                {pastBookings.map((booking) => {
                  const room = ROOM_BY_ID.get(booking.roomId);
                  const slot = SLOT_BY_ID.get(booking.slotId);
                  const checkedIn = booking.status === "checked-in";
                  return (
                    <article
                      key={booking.id}
                      className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border/60 bg-secondary/20 p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-semibold text-muted-foreground">
                            {room?.code ?? booking.roomId}
                          </span>
                          <span className="text-sm text-muted-foreground">{room?.name ?? "Study Room"}</span>
                          <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs font-medium text-navy">
                            {checkedIn ? <CheckCircle2 className="size-3.5" /> : <Clock className="size-3.5" />}
                            {checkedIn ? "Attended" : "No-show · room released"}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {formatBookingDate(booking.date)} · {slot?.label ?? booking.slotId} (
                          {durationLabel(booking)}) · Ref{" "}
                          <span className="font-medium text-foreground">{bookingReference(booking)}</span>
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          hideBooking(booking.id);
                          setNotice(`Removed booking ${bookingReference(booking)} from your history.`);
                        }}
                      >
                        <XCircle className="size-4" />
                        Remove
                      </Button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <StudyRoomBookingDialog
          room={bookingRoom}
          bookings={roomBookings}
          now={now}
          onClose={() => setBookingRoom(null)}
          onConfirm={handleConfirmBooking}
        />
      </main>
    </div>
  );
}
