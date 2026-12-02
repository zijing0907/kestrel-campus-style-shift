import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  MapPin,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { COURSES, STUDENT } from "./mock";
import {
  SESSIONS,
  WEEKDAYS,
  TEACHING_WEEKS,
  campusNow,
  attendanceSummary,
  type TimetableSession,
} from "./timetable";
import { useAttendance } from "./useAttendance";
import { AttendanceSignIn } from "./AttendanceSignIn";
const hour = (time: string) => Number(time.split(":")[0]);
function SessionInfo({ session }: { session: TimetableSession }) {
  return (
    <>
      <span className="block font-semibold">{session.code}</span>
      <span className="block text-xs leading-4">{session.title}</span>
      <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px]">
        <span>
          {session.type} · G{session.group}
        </span>
        <span>{session.venue}</span>
      </span>
    </>
  );
}
export function TimetablePage() {
  const [tab, setTab] = useState<"timetable" | "attendance">("timetable");
  const [view, setView] = useState<"week" | "day">("week");
  const [day, setDay] = useState(1);
  const [week, setWeek] = useState(1);
  const [selected, setSelected] = useState<TimetableSession | null>(null);
  const attendance = useAttendance();
  useEffect(() => {
    const today = campusNow().getDay();
    setDay(today >= 1 && today <= 5 ? today : 1);
  }, []);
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
            <p className="text-xs font-semibold uppercase text-brand">
              Year 2 · Trimester 1 · Weeks 1–14
            </p>
            <h1 className="mt-2 font-display text-3xl uppercase text-navy sm:text-4xl">
              Timetable &amp; Attendance
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {STUDENT.name} <span className="mx-2">·</span>
              {STUDENT.id}
            </p>
          </div>
          <div className="flex gap-6 text-sm">
            <span>
              <strong className="block font-display text-2xl text-navy">5</strong>Courses
            </span>
            <span>
              <strong className="block font-display text-2xl text-navy">12</strong>Sessions / week
            </span>
            <span>
              <strong className="block font-display text-2xl text-navy">20</strong>Hours / week
            </span>
          </div>
        </div>
        <div
          role="tablist"
          aria-label="Timetable and attendance"
          className="flex gap-2 border-b border-border py-3"
        >
          <Button
            role="tab"
            aria-selected={tab === "timetable"}
            variant={tab === "timetable" ? "default" : "ghost"}
            onClick={() => setTab("timetable")}
          >
            <CalendarDays />
            Timetable
          </Button>
          <Button
            role="tab"
            aria-selected={tab === "attendance"}
            variant={tab === "attendance" ? "default" : "ghost"}
            onClick={() => setTab("attendance")}
          >
            <ClipboardCheck />
            Attendance
          </Button>
        </div>
        {tab === "timetable" ? (
          <section aria-label="Class timetable" className="pt-5">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl text-navy">
                {view === "week" ? "Weekly timetable" : `${WEEKDAYS[day - 1]} classes`}
              </h2>
              <div className="flex gap-1" aria-label="Schedule view">
                <Button
                  size="sm"
                  variant={view === "week" ? "default" : "outline"}
                  aria-pressed={view === "week"}
                  onClick={() => setView("week")}
                >
                  Week view
                </Button>
                <Button
                  size="sm"
                  variant={view === "day" ? "default" : "outline"}
                  aria-pressed={view === "day"}
                  onClick={() => setView("day")}
                >
                  Day view
                </Button>
              </div>
            </div>
            <div className="mb-5 flex flex-wrap gap-x-5 gap-y-2">
              {COURSES.map((c) => (
                <span
                  key={c.code}
                  className={`flex items-center gap-2 text-xs course-tone-${c.code}`}
                >
                  <span className="course-swatch size-2.5 rounded-sm" />
                  {c.code}
                </span>
              ))}
            </div>
            {view === "week" ? (
              <div className="overflow-x-auto rounded-lg border border-border">
                <div
                  className="timetable-grid min-w-[1000px]"
                  role="group"
                  aria-label="Monday to Friday, 08:00 to 18:00"
                >
                  <div className="timetable-corner text-xs text-muted-foreground">MYT</div>
                  {WEEKDAYS.map((d, i) => (
                    <div key={d} className={`timetable-day timetable-column-${i + 1}`}>
                      <Button
                        variant="ghost"
                        className="w-full"
                        onClick={() => {
                          setDay(i + 1);
                          setView("day");
                        }}
                      >
                        {d}
                      </Button>
                    </div>
                  ))}
                  {Array.from({ length: 10 }, (_, i) => (
                    <div
                      key={i}
                      className={`timetable-hour timetable-row-${i} text-xs tabular-nums text-muted-foreground`}
                    >
                      {String(i + 8).padStart(2, "0")}:00
                    </div>
                  ))}
                  {SESSIONS.map((s) => (
                    <Button
                      key={s.id}
                      variant="ghost"
                      aria-label={`${WEEKDAYS[s.day - 1]} ${s.code} ${s.type} ${s.start} ${s.end} ${s.venue}`}
                      onClick={() => setSelected(s)}
                      className={`timetable-session course-tone-${s.code} timetable-column-${s.day} timetable-start-${hour(s.start) - 8} timetable-duration-${hour(s.end) - hour(s.start)}`}
                    >
                      <span className="block w-full">
                        <span className="mb-1 block text-[11px] tabular-nums">
                          {s.start}–{s.end}
                        </span>
                        <SessionInfo session={s} />
                      </span>
                    </Button>
                  ))}
                  <span className="timetable-free text-sm text-muted-foreground">No classes</span>
                  <span className="timetable-end text-xs text-muted-foreground">18:00</span>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-5 flex items-center justify-between gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    title="Previous weekday"
                    aria-label="Previous weekday"
                    onClick={() => setDay(day === 1 ? 5 : day - 1)}
                  >
                    <ChevronLeft />
                  </Button>
                  <div className="flex flex-wrap justify-center gap-1">
                    {WEEKDAYS.map((d, i) => (
                      <Button
                        key={d}
                        size="sm"
                        variant={day === i + 1 ? "default" : "ghost"}
                        aria-pressed={day === i + 1}
                        onClick={() => setDay(i + 1)}
                      >
                        {d.slice(0, 3)}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    title="Next weekday"
                    aria-label="Next weekday"
                    onClick={() => setDay(day === 5 ? 1 : day + 1)}
                  >
                    <ChevronRight />
                  </Button>
                </div>
                <ol className="divide-y divide-border">
                  {SESSIONS.filter((s) => s.day === day).map((s) => (
                    <li key={s.id} className="flex gap-4 py-4">
                      <div className="w-20 shrink-0 text-sm tabular-nums text-muted-foreground">
                        {s.start}
                        <br />
                        {s.end}
                      </div>
                      <Button
                        variant="ghost"
                        className={`day-session course-tone-${s.code} h-auto min-w-0 flex-1 justify-start whitespace-normal rounded-md border-l-4 p-4 text-left`}
                        onClick={() => setSelected(s)}
                      >
                        <span>
                          <SessionInfo session={s} />
                          <span className="mt-2 block text-xs">Physical · Weeks 1–14</span>
                        </span>
                      </Button>
                    </li>
                  ))}
                </ol>
                {day === 5 && (
                  <div className="py-16 text-center">
                    <CalendarDays className="mx-auto size-9 text-chart-2" />
                    <h3 className="mt-4 font-display text-2xl text-navy">Friday · Free day</h3>
                    <p className="mt-2 text-sm text-muted-foreground">No scheduled classes.</p>
                  </div>
                )}
              </div>
            )}
          </section>
        ) : (
          <section aria-label="Attendance tracker" className="space-y-6 pt-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl text-navy">Attendance tracker</h2>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                  UTAR minimum: 80%. Rates use recorded sessions; unmarked classes are not counted
                  as absences. Self-recorded attendance is not an official bar-list decision.
                </p>
              </div>
              <label className="text-sm">
                Teaching week{" "}
                <select
                  aria-label="Teaching week"
                  value={week}
                  onChange={(e) => setWeek(Number(e.target.value))}
                  className="ml-2 rounded-md border border-input bg-background p-2"
                >
                  {Array.from({ length: TEACHING_WEEKS }, (_, i) => (
                    <option key={i} value={i + 1}>
                      Week {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {!attendance.user && !attendance.loading && <AttendanceSignIn />}
            {attendance.error && (
              <div role="alert" className="flex items-center gap-3 text-sm text-destructive">
                {attendance.error}
                <Button variant="outline" size="sm" onClick={() => void attendance.reload()}>
                  Try again
                </Button>
              </div>
            )}
            {attendance.loading && (
              <p role="status" className="text-sm text-muted-foreground">
                Loading attendance…
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {COURSES.map((c) => {
                const summary = attendanceSummary(c.code, attendance.records);
                return (
                  <article
                    key={c.code}
                    aria-label={`${c.code} attendance`}
                    className={`course-tone-${c.code} rounded-lg border border-border p-5`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="course-label text-xs font-semibold">{c.code}</span>
                      {summary.atRisk ? (
                        <TriangleAlert className="size-4 text-destructive" />
                      ) : summary.rate !== null ? (
                        <Check className="size-4 text-chart-2" />
                      ) : (
                        <Clock className="size-4 text-muted-foreground" />
                      )}
                    </div>
                    <h3 className="mt-2 min-h-10 text-sm font-semibold text-navy">{c.title}</h3>
                    <div className="mt-3 flex items-end justify-between gap-2">
                      <strong className="font-display text-3xl text-navy">
                        {summary.rate === null ? "—" : `${summary.rate.toFixed(1)}%`}
                      </strong>
                      <span
                        className={`text-xs ${summary.atRisk ? "text-destructive" : "text-muted-foreground"}`}
                      >
                        {summary.unrecoverable
                          ? "Bar-list risk"
                          : summary.atRisk
                            ? "Below 80% · at risk"
                            : summary.rate === null
                              ? "Not recorded"
                              : "Meets 80% minimum"}
                      </span>
                    </div>
                    <meter
                      aria-label={`${c.code} attendance rate`}
                      value={summary.rate ?? 0}
                      min={0}
                      max={100}
                      low={80}
                      optimum={100}
                      className="mt-2 h-3 w-full"
                    />
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <dt className="text-muted-foreground">Attended</dt>
                        <dd className="mt-1 font-semibold">{summary.attended}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Missed</dt>
                        <dd className="mt-1 font-semibold">{summary.missed}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Unmarked</dt>
                        <dd className="mt-1 font-semibold">{summary.remaining}</dd>
                      </div>
                    </dl>
                    <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                      {summary.total} sessions / 14 weeks · Minimum {summary.required} attended
                    </p>
                  </article>
                );
              })}
            </div>
            <div>
              <h3 className="font-display text-xl text-navy">Week {week} · Class register</h3>
              <div className="mt-3 divide-y divide-border">
                {SESSIONS.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-navy">
                        {s.code} · {s.type} · G{s.group}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {WEEKDAYS[s.day - 1]} · {s.start}–{s.end} · {s.venue}
                      </p>
                    </div>
                    <select
                      aria-label={`Week ${week} ${s.id} attendance`}
                      disabled={!attendance.user || attendance.loading || attendance.saving}
                      value={
                        attendance.records.find((r) => r.session_id === s.id && r.week === week)
                          ?.status ?? "unmarked"
                      }
                      onChange={(e) => void attendance.mark(s.id, week, e.target.value)}
                      className="h-9 w-36 rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="unmarked">Unmarked</option>
                      <option value="attended">Attended</option>
                      <option value="missed">Missed</option>
                    </select>
                  </div>
                ))}
              </div>
              {attendance.saving && (
                <p role="status" className="text-sm text-muted-foreground">
                  Saving attendance…
                </p>
              )}
            </div>
          </section>
        )}
        <Dialog
          open={selected !== null}
          onOpenChange={(open) => {
            if (!open) setSelected(null);
          }}
        >
          <DialogContent>
            {selected && (
              <>
                <DialogTitle>
                  {selected.code} · {selected.title}
                </DialogTitle>
                <DialogDescription>
                  {selected.type} · Group {selected.group}
                </DialogDescription>
                <dl className="space-y-3 text-sm">
                  <div className="flex gap-3">
                    <CalendarDays className="size-4" />
                    <dt>Day</dt>
                    <dd>{WEEKDAYS[selected.day - 1]}</dd>
                  </div>
                  <div className="flex gap-3">
                    <Clock className="size-4" />
                    <dt>Time</dt>
                    <dd>
                      {selected.start}–{selected.end} MYT
                    </dd>
                  </div>
                  <div className="flex gap-3">
                    <MapPin className="size-4" />
                    <dt>Venue</dt>
                    <dd>{selected.venue} · Physical</dd>
                  </div>
                  <div className="flex gap-3">
                    <dt>Teaching weeks</dt>
                    <dd>1–14</dd>
                  </div>
                </dl>
              </>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
