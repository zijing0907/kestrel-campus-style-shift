import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Calculator, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleUserRound, Grid3x3, Home, Inbox,
  MessageCircle, MessageSquare, Pencil, Search, Star, Eye, EyeOff, Video, X, Plus, Settings, CalendarPlus,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import banner from "@/assets/campus_banner.jpg.asset.json";
import { api } from "./api";
import { campusNow } from "./timetable";
import { ACADEMIC, DEFAULT_FAVOURITES, DEFAULT_MENU } from "./mock";
import { Icon } from "./Icon";
import type { Course, DayEvent, Shortcut } from "./types";
import { summarizeEnrolledCourses } from "./gpa";
import { useClubs } from "./useClubs";
import { myEventsOn } from "./clubs";
import { ITEMS, refreshSampleText, unreadCount, type Item, type Kind } from "./coursework";
import { CourseworkPanel } from "./CourseworkPanel";

type Res<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

function useResource<T>(load: (attempt: number) => Promise<T>, deps: unknown[] = []) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Res<T>>({ status: "loading" });
  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    load(attempt).then(
      (data) => live && setState({ status: "ready", data }),
      () => live && setState({ status: "error" }),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, ...deps]);
  return { state, retry: useCallback(() => setAttempt((a) => a + 1), []) };
}

function useStored<T>(key: string, initial: T, restore?: (saved: T) => T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const raw = localStorage.getItem(key); if (raw) { const saved = JSON.parse(raw) as T; setValue(restore ? restore(saved) : saved); } } catch { /* ignore */ }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { if (ready) try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ } }, [key, value, ready]);
  return [value, setValue] as const;
}

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const fixed = new URLSearchParams(location.search).get("now");
    const make = () => {
      const d = campusNow();
      if (fixed) { const [h, m] = fixed.split(":"); d.setHours(Number(h ?? 0), Number(m ?? 0), 0, 0); }
      return d;
    };
    setNow(make());
    const t = setInterval(() => setNow(make()), 60000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const money = (n: number) => `$${n.toFixed(2)}`;
const mins = (hhmm: string) => { const [h, m] = hhmm.split(":"); return Number(h ?? 0) * 60 + Number(m ?? 0); };
const ampm = (hhmm: string) => { const m = mins(hhmm); const h = Math.floor(m / 60); return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

function Heading({ children, tone = "navy", action }: { children: ReactNode; tone?: "navy" | "red"; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border pb-1.5">
      <h2 className={`font-display uppercase tracking-tight ${tone === "red" ? "text-brand text-2xl" : "text-navy text-xl"}`}>{children}</h2>
      {action}
    </div>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="border-b border-border pb-5">
      <button className="flex w-full items-center justify-between py-2 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
        <h2 className="font-display text-2xl uppercase tracking-tight text-brand">{title}</h2>
        {open ? <ChevronUp className="size-4 text-foreground" /> : <ChevronDown className="size-4 text-foreground" />}
      </button>
      {open && <div className="pt-2">{children}</div>}
    </section>
  );
}

function StateBlock({ state, retry, empty, children }: { state: Res<unknown>; retry: () => void; empty?: boolean; children: ReactNode }) {
  if (state.status === "loading") return <div className="space-y-2 py-2"><div className="h-4 w-3/4 animate-pulse rounded bg-muted" /><div className="h-4 w-1/2 animate-pulse rounded bg-muted" /></div>;
  if (state.status === "error") return <div className="py-3 text-sm text-muted-foreground">This didn't load. <button className="font-medium text-brand underline" onClick={retry}>Try again</button></div>;
  if (empty) return <p className="py-3 text-sm text-muted-foreground">Nothing here yet.</p>;
  return <>{children}</>;
}

function ProfileColumn() {
  const student = useResource((a) => api.student(a));
  const balances = useResource((a) => api.balances(a));
  const academic = useResource((a) => api.academic(a));
  return (
    <div className="space-y-4">
      <StateBlock state={student.state} retry={student.retry}>
        {student.state.status === "ready" && (
          <div className="flex items-start justify-between border-b border-border pb-3">
            <div>
              <p className="text-xs font-semibold">{student.state.data.name}</p>
              <p className="text-sm">{student.state.data.id}</p>
              <p className="text-xs text-muted-foreground">{student.state.data.programme}, {student.state.data.year}</p>
            </div>
            <Settings className="size-4 text-brand" aria-label="Profile settings" />
          </div>
        )}
      </StateBlock>
      <Fold title="Balances">
        <StateBlock state={balances.state} retry={balances.retry} empty={balances.state.status === "ready" && balances.state.data.length === 0}>
          {balances.state.status === "ready" && (
            <ul className="grid grid-cols-4 gap-2 text-center">
              {balances.state.data.map((b) => (
                <li key={b.id} className="relative flex flex-col items-center gap-1" title={b.note}>
                  {b.status === "due" && <span className="absolute -top-1 right-1 grid size-4 place-items-center rounded-full bg-brand text-[10px] text-brand-foreground">1</span>}
                  <span className="text-navy"><Icon name={b.icon} size={30} /></span>
                  <span className="text-[11px] leading-tight">{b.label}</span>
                  <span className="text-[11px] text-brand">{money(b.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </StateBlock>
      </Fold>
      <Fold title="Academic Profile">
        <StateBlock state={academic.state} retry={academic.retry} empty={academic.state.status === "ready" && !academic.state.data}>
          {academic.state.status === "ready" && academic.state.data && (
            <div className="space-y-3 text-xs">
              <a href="https://example.com/kestrel/degree" className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-muted-foreground">DegreePath <ChevronRight className="size-3" /></a>
              <dl className="space-y-2.5">
                {[["Overall GPA", academic.state.data.gpa.toFixed(2)], ["Credits", `${academic.state.data.creditsEarned} / ${academic.state.data.creditsRequired}`], ["Program:", academic.state.data.programme], ["Minor:", academic.state.data.minor], ["Standing:", academic.state.data.standing]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3"><dt>{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
                ))}
              </dl>
              <div className="flex items-center gap-3 pt-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-semibold text-navy-foreground">{academic.state.data.advisor.initials}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs">Meet with your advisor</p>
                  <p className="truncate text-[11px] text-muted-foreground">{academic.state.data.advisor.name}</p>
                  <a className="truncate text-[11px] text-muted-foreground" href={`mailto:${academic.state.data.advisor.email}`}>{academic.state.data.advisor.email}</a>
                </div>
                <CalendarPlus className="size-4 shrink-0 text-brand" aria-label="Book a meeting" />
              </div>
            </div>
          )}
        </StateBlock>
      </Fold>
    </div>
  );
}

function AppLink({ s, className, children }: { s: Shortcut; className: string; children: ReactNode }) {
  if (s.id === "timetable") return <Link to="/timetable" className={className}>{children}</Link>;
  if (s.id === "study-rooms") return <Link to="/study-rooms" className={className}>{children}</Link>;
  if (s.id === "coursework") return <Link to="/coursework" className={className}>{children}</Link>;
  if (s.id === "gpa-calculator") return <Link to="/gpa-calculator" className={className}>{children}</Link>;
  if (s.id === "email") return <Link to="/email" className={className}>{children}</Link>;
  if (s.id === "clubs") return <Link to="/clubs" className={className}>{children}</Link>;
  if (s.id === "library") return <Link to="/library" className={className}>{children}</Link>;
  return <a href={s.href} className={className}>{children}</a>;
}

function OutlineApp({ s }: { s: Shortcut }) {
  return (
    <AppLink s={s} className="flex w-16 flex-col items-center gap-1 text-center text-[11px] leading-tight hover:text-brand">
      <span className="text-navy"><Icon name={s.icon} size={30} /></span>{s.label}
    </AppLink>
  );
}

function Tile({ s }: { s: Shortcut }) {
  return (
    <AppLink s={s} className="group flex flex-col items-center gap-1.5 text-center text-[11px] leading-tight">
      <span className={`grid size-12 place-items-center rounded-lg text-navy-foreground shadow-sm transition-transform group-hover:-translate-y-0.5 ${s.id === "emergency" ? "bg-brand" : "bg-navy"}`}>
        <Icon name={s.icon} size={26} />
      </span>
      {s.label}
    </AppLink>
  );
}

function MenuColumn({ catalogue }: { catalogue: ReturnType<typeof useResource<Shortcut[]>> }) {
  const [menu, setMenu] = useStored<string[]>("kestrel-menu", DEFAULT_MENU);
  const [editing, setEditing] = useState(false);
  const [undo, setUndo] = useState<{ id: string; index: number } | null>(null);
  const all = catalogue.state.status === "ready" ? catalogue.state.data : [];
  const byId = new Map(all.map((s) => [s.id, s]));
  const pinned = menu.map((id) => byId.get(id)).filter((s): s is Shortcut => !!s);
  const remove = (id: string) => { setUndo({ id, index: menu.indexOf(id) }); setMenu(menu.filter((m) => m !== id)); };
  return (
    <div className="space-y-6">
      <section>
        <Heading action={<button aria-label={editing ? "Done editing my menu" : "Edit my menu"} onClick={() => setEditing(!editing)} className="text-brand">{editing ? <span className="text-xs font-semibold">Done</span> : <Pencil className="size-5" />}</button>}>My Menu</Heading>
        <StateBlock state={catalogue.state} retry={catalogue.retry}>
          <div className="flex flex-wrap gap-4 pt-3">
            {pinned.map((s) => (
              <div key={s.id} className="relative">
                <OutlineApp s={s} />
                {editing && <button aria-label={`Remove ${s.label}`} onClick={() => remove(s.id)} className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-brand text-brand-foreground"><X className="size-3" /></button>}
              </div>
            ))}
            {pinned.length === 0 && <p className="text-sm text-muted-foreground">Tap the pencil to pin apps.</p>}
          </div>
          {editing && (
            <div className="mt-3 flex flex-wrap gap-2">
              {all.filter((s) => !menu.includes(s.id)).map((s) => (
                <button key={s.id} onClick={() => setMenu([...menu, s.id])} className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] hover:border-navy"><Plus className="size-3" />{s.label}</button>
              ))}
            </div>
          )}
          {undo && (
            <div role="status" className="mt-3 flex items-center justify-between rounded bg-navy px-3 py-2 text-xs text-navy-foreground">
              Removed {byId.get(undo.id)?.label}
              <button className="font-semibold underline" onClick={() => { const next = [...menu]; next.splice(undo.index, 0, undo.id); setMenu(next); setUndo(null); }}>Undo</button>
            </div>
          )}
        </StateBlock>
      </section>
      {(["student", "campus"] as const).map((g) => (
        <section key={g} id={`${g}-resources`}>
          <Heading>{g === "student" ? "Student Resources" : "Campus Resources"}</Heading>
          <StateBlock state={catalogue.state} retry={catalogue.retry}>
            <div className="grid grid-cols-4 gap-x-2 gap-y-4 pt-4 sm:grid-cols-6">
              {all.filter((s) => s.group === g).map((s) => <Tile key={s.id} s={s} />)}
            </div>
          </StateBlock>
        </section>
      ))}
    </div>
  );
}

function Glance() {
  const inbox = useResource((a) => api.inbox(a));
  const [items, setItems] = useStored<Item[]>("kestrel-coursework-uecs", ITEMS, refreshSampleText);
  const [panel, setPanel] = useState<Kind | null>(null);
  const empty = inbox.state.status === "ready" && inbox.state.data.inbox + inbox.state.data.announcements + inbox.state.data.discussions === 0;
  const shown = empty ? [] : items;
  return (
    <section>
      <Heading action={<button className="text-xs text-muted-foreground underline" onClick={() => setItems(() => ITEMS)}>Reset</button>}>Coursework at a glance</Heading>
      <StateBlock state={inbox.state} retry={inbox.retry}>
        <div className="grid grid-cols-3 pt-4 text-center text-[10px]">
          {(["inbox", "announcements", "discussions"] as const).map((k) => (
            <button key={k} onClick={() => setPanel(k)} className="flex flex-col items-center gap-1 capitalize hover:text-brand">
              <span className="relative text-brand">
                <Icon name={k} size={22} />
                {unreadCount(shown, k) > 0 && <span className="absolute -right-2.5 -top-2 grid size-4 place-items-center rounded-full bg-navy text-[9px] text-navy-foreground">{unreadCount(shown, k)}</span>}
              </span>
              {k}
            </button>
          ))}
        </div>
      </StateBlock>
      {panel && <CourseworkPanel items={shown} setItems={(f) => setItems((all) => f(all))} kind={panel} setKind={setPanel} onClose={() => setPanel(null)} />}
    </section>
  );
}

function MyDay() {
  const now = useNow();
  const [offset, setOffset] = useState(0);
  useEffect(() => { const d = Number(new URLSearchParams(location.search).get("day") ?? 0); if (Number.isFinite(d)) setOffset(d); }, []);
  const date = useMemo(() => { if (!now) return null; const d = new Date(now); d.setDate(d.getDate() + offset); return d; }, [now?.toDateString(), offset]); // eslint-disable-line react-hooks/exhaustive-deps
  const day = useResource((a) => (date ? api.day(date, a) : new Promise<never>(() => {})), [date?.toDateString()]);
  const step = (n: number) => {
    const next = offset + n; setOffset(next);
    const p = new URLSearchParams(location.search); if (next) p.set("day", String(next)); else p.delete("day");
    history.replaceState(null, "", `${location.pathname}${p.toString() ? `?${p}` : ""}`);
  };
  const nowMin = now ? now.getHours() * 60 + now.getMinutes() : 0;
  const clubs = useClubs();
  const dayKey = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` : "";
  const clubEvents: DayEvent[] = clubs.ready && dayKey ? myEventsOn(clubs.state, dayKey) : [];
  const events: DayEvent[] = day.state.status === "ready" ? [...day.state.data.events, ...clubEvents].sort((a, b) => a.start.localeCompare(b.start)) : [];
  return (
    <section>
      <Heading action={
        <div className="flex items-center gap-1">
          <button aria-label="Previous day" onClick={() => step(-1)}><ChevronLeft className="size-4" /></button>
          <span className="font-display text-xl text-navy">{date ? `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` : "--"}</span>
          <button aria-label="Next day" onClick={() => step(1)}><ChevronRight className="size-4" /></button>
        </div>
      }>My Day</Heading>
      <StateBlock state={day.state} retry={day.retry} empty={day.state.status === "ready" && events.length + day.state.data.deadlines.length === 0}>
        {day.state.status === "ready" && (
          <ol className="divide-y divide-border">
            {events.map((e) => {
              const over = offset < 0 || (offset === 0 && mins(e.end) <= nowMin);
              const live = offset === 0 && mins(e.start) <= nowMin && nowMin < mins(e.end);
              return (
                <li key={e.id} className={`relative grid grid-cols-[64px_minmax(0,1fr)_auto] gap-3 py-3 ${over ? "opacity-50" : ""}`}>
                  <div className="text-[11px] leading-5 text-muted-foreground"><div>{ampm(e.start)}</div><div>{ampm(e.end)}</div></div>
                  <div className={`min-w-0 border-l-2 pl-3 ${live ? "border-brand" : "border-navy"}`}>
                    <p className="truncate text-sm">{e.course ? `${e.course} ` : ""}{e.title}{e.id.startsWith("club-") && <span className="ml-1.5 text-[10px] font-medium uppercase text-brand">Club</span>}</p>
                    <p className="truncate text-xs text-muted-foreground">{e.place}{live ? " · now" : ""}{over ? " · finished" : ""}</p>
                  </div>
                  {e.joinUrl && <a href={e.joinUrl} aria-label={`Join ${e.title}`} className="text-brand"><Video className="size-4" /></a>}
                  {live && <span aria-hidden className="absolute inset-x-0 h-0.5 bg-brand" style={{ top: `${((nowMin - mins(e.start)) / (mins(e.end) - mins(e.start))) * 100}%` }} />}
                </li>
              );
            })}
            {day.state.data.deadlines.map((d) => (
              <li key={d.id} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3 py-3">
                <div className="text-[11px] text-muted-foreground">{ampm(d.due)}</div>
                <div className="min-w-0 border-l-2 border-brand pl-3"><p className="truncate text-sm">{d.title} Due</p><p className="text-xs text-muted-foreground">{d.course}</p></div>
              </li>
            ))}
          </ol>
        )}
      </StateBlock>
      <Button asChild variant="outline" size="sm" className="mt-3 w-full"><Link to="/timetable"><Icon name="events" size={16} /> Timetable &amp; Attendance</Link></Button>
      <Button asChild variant="outline" size="sm" className="mt-2 w-full"><Link to="/study-rooms"><Icon name="rooms" size={16} /> Study Rooms</Link></Button>
    </section>
  );
}

function Courses() {
  const courses = useResource((a) => api.courses(a));
  const academic = useResource((a) => api.academic(a));
  const [favs, setFavs] = useStored<string[]>("kestrel-favs", DEFAULT_FAVOURITES);
  const [grades, setGrades] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const allCourses: Course[] = courses.state.status === "ready" ? courses.state.data : [];
  const list: Course[] = allCourses.filter((c) => showAll || favs.includes(c.id));
  const standing = useMemo(() => {
    if (allCourses.length === 0) return null;
    const prior = academic.state.status === "ready" && academic.state.data ? academic.state.data : ACADEMIC;
    return summarizeEnrolledCourses(allCourses, prior.gpa, prior.creditsEarned);
  }, [allCourses, academic.state]);
  return (
    <section>
      <Heading action={<button className="text-xs text-muted-foreground underline" onClick={() => setShowAll(!showAll)}>{showAll ? "Favorites" : "All"}</button>}>My Courses &amp; Grades</Heading>
      {standing && (
        <div className="mt-3 rounded-lg border border-border bg-secondary/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-navy">Academic Standing</span>
            {standing.honours && (
              <span className="rounded bg-navy px-2 py-0.5 text-[10px] font-semibold uppercase text-navy-foreground">
                {standing.honours}
              </span>
            )}
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded border border-border bg-background px-2.5 py-1.5">
              <dt className="text-[10px] text-muted-foreground">Trimester GPA</dt>
              <dd className="font-display text-xl text-navy tabular-nums">
                {standing.trimesterGpa !== null ? standing.trimesterGpa.toFixed(2) : "—"}
              </dd>
            </div>
            <div className="rounded border border-border bg-background px-2.5 py-1.5">
              <dt className="text-[10px] text-muted-foreground">Cumulative CGPA</dt>
              <dd className="font-display text-xl text-brand tabular-nums">
                {standing.cumulativeCgpa !== null ? standing.cumulativeCgpa.toFixed(2) : "—"}
              </dd>
            </div>
          </dl>
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>{standing.enrolledCredits.toFixed(1)} cr enrolled ({standing.totalCreditHours.toFixed(1)} cr graded)</span>
          </div>
          <Button asChild size="sm" variant="outline" className="mt-2.5 w-full border-navy/30 text-xs font-semibold text-navy hover:bg-navy hover:text-navy-foreground">
            <Link to="/gpa-calculator">
              <Calculator className="size-3.5" /> Open GPA Calculator
            </Link>
          </Button>
        </div>
      )}
      <button className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground" aria-pressed={grades} onClick={() => setGrades(!grades)}>
        {grades ? "Hide my grades" : "Show my grades"} {grades ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      </button>
      <StateBlock state={courses.state} retry={courses.retry} empty={courses.state.status === "ready" && list.length === 0}>
        <ul className="mt-2 space-y-3">
          {list.map((c) => (
            <li key={c.id} className="grid grid-cols-[48px_minmax(0,1fr)] gap-3">
              <span className="grid size-12 place-items-center rounded bg-navy font-display text-sm text-navy-foreground">{c.code.slice(-4)}</span>
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-xs font-semibold text-navy">
                  <Link className="truncate hover:underline" to="/coursework" search={{ course: c.id }}>{c.code} {c.title}</Link>
                  <button aria-label={favs.includes(c.id) ? `Unfavorite ${c.code}` : `Favorite ${c.code}`} onClick={() => setFavs(favs.includes(c.id) ? favs.filter((f) => f !== c.id) : [...favs, c.id])}>
                    <Star className={`size-3.5 ${favs.includes(c.id) ? "fill-navy" : ""}`} />
                  </button>
                </p>
                <p className="truncate text-sm">{c.code} {c.group}</p>
                <p className="text-xs italic text-muted-foreground">Current Grade: {grades ? (c.grade ? `${c.grade} (${c.percent}%)` : "Not yet") : "Hidden"}</p>
              </div>
            </li>
          ))}
        </ul>
      </StateBlock>
    </section>
  );
}

function SearchDialog({ open, onClose, catalogue }: { open: boolean; onClose: () => void; catalogue: Shortcut[] }) {
  const [q, setQ] = useState("");
  useEffect(() => { if (!open) setQ(""); }, [open]);
  if (!open) return null;
  const hits = catalogue.filter((s) => `${s.label} ${s.detail}`.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  return (
    <div className="fixed inset-0 z-50 grid place-items-start bg-foreground/40 px-4 pt-24" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div role="dialog" aria-label="Search" className="mx-auto w-full max-w-lg rounded-lg bg-background shadow-xl" onClick={(e) => e.stopPropagation()}>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps and resources" className="w-full border-b border-border bg-transparent px-4 py-3 text-sm outline-hidden" />
        <ul className="max-h-80 overflow-auto p-2">
          {hits.map((s) => (
            <li key={s.id}><AppLink s={s} className="flex items-center gap-3 rounded px-2 py-2 hover:bg-muted"><span className="text-navy"><Icon name={s.icon} /></span><span className="text-sm">{s.label}<span className="block text-xs text-muted-foreground">{s.detail}</span></span></AppLink></li>
          ))}
          {hits.length === 0 && <li className="px-2 py-3 text-sm text-muted-foreground">No matches.</li>}
        </ul>
      </div>
    </div>
  );
}

const NAV = ["My Docs", "Student Resources", "Campus Resources", "My Menu"];

export function Dashboard() {
  const catalogue = useResource((a) => api.shortcuts(a));
  const [search, setSearch] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName);
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) { e.preventDefault(); setSearch(true); }
      if (e.key === "Escape") setSearch(false);
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
  const shortcuts = catalogue.state.status === "ready" ? catalogue.state.data : [];

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-0">
      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="mx-auto hidden h-14 max-w-7xl items-center justify-between px-6 lg:flex">
          <span className="font-display text-2xl font-bold leading-none text-navy"><span className="mr-0.5 align-top text-[9px] text-brand">MY</span>KB</span>
          <nav className="flex gap-7 text-xs text-navy">
            {NAV.map((n) => <button key={n} className="inline-flex items-center gap-1 hover:text-brand">{n}<ChevronDown className="size-3" /></button>)}
            <Link to="/study-rooms" className="inline-flex items-center gap-1 font-medium hover:text-brand">Study Rooms</Link>
          </nav>
          <div className="flex gap-5 text-navy">
            <button aria-label="Search" onClick={() => setSearch(true)}><Search className="size-5" /></button>
            <Button asChild variant="ghost" size="icon"><Link to="/email" aria-label="Student email" title="Student email"><MessageCircle className="size-5" /></Link></Button>
            <Button asChild variant="ghost" size="icon"><Link to="/email" aria-label="Email inbox" title="Email inbox"><Inbox className="size-5" /></Link></Button>
          </div>
        </div>
        <div className="grid h-12 grid-cols-[40px_1fr_40px] items-center px-3 lg:hidden">
          <span />
          <p className="text-center text-sm font-medium">Student</p>
          <CircleUserRound className="size-6 justify-self-end" aria-label="Profile" />
        </div>
      </header>

      <div className="relative h-28 overflow-hidden lg:h-36">
        <img src={banner.url} alt="Kestrel Bay campus at dusk" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0" style={{ background: "var(--banner-overlay)" }} />
        <div className="relative grid h-full place-items-center">
          <p className="font-display font-bold leading-none text-navy-foreground"><span className="block text-sm tracking-widest">MY</span><span className="text-5xl tracking-tight lg:text-6xl">KESTREL</span></p>
        </div>
      </div>

      <main className="mx-auto grid max-w-7xl gap-10 px-5 py-8 lg:grid-cols-[240px_minmax(0,1fr)_300px] lg:px-10">
        <h1 className="sr-only">Student dashboard</h1>
        <ProfileColumn />
        <MenuColumn catalogue={catalogue} />
        <div className="space-y-8"><Glance /><MyDay /><Courses /></div>
      </main>

      <footer className="border-t border-border px-6 py-6 text-center text-[11px] text-muted-foreground">
        Simulation only: Kestrel Bay University and every number here are made up. Try <a className="underline" href="?sim=loading">loading</a>, <a className="underline" href="?sim=empty">empty</a>, <a className="underline" href="?sim=error">error</a> or <a className="underline" href="?now=10:45">?now=10:45</a>.
      </footer>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background py-2 text-[10px] lg:hidden">
        {[[Home, "Home"], [MessageSquare, "Messages"], [Search, "Search"], [Star, "Favorites"], [Grid3x3, "Menu"]].map(([I, label], i) => {
          const G = I as typeof Home;
          if (label === "Messages") return <Button key="Messages" asChild variant="ghost" className="h-auto flex-col gap-0.5 p-0 text-[10px] text-navy"><Link to="/email"><G className="size-5" />Messages</Link></Button>;
          return (
            <button key={label as string} onClick={() => label === "Search" && setSearch(true)} className={`flex flex-col items-center gap-0.5 ${i === 0 ? "text-brand" : "text-navy"}`}>
              <G className="size-5" />{label as string}
            </button>
          );
        })}
      </nav>
      <SearchDialog open={search} onClose={() => setSearch(false)} catalogue={shortcuts} />
    </div>
  );
}
