import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, FileText, PlayCircle, BookOpen, Upload } from "lucide-react";
import { COURSES } from "./mock";
import { ASSIGNMENTS, LECTURES, courseAverage, submit, type Assignment } from "./assignments";
import { ITEMS, unreadCount, type Item, type Kind } from "./coursework";
import { CourseworkPanel } from "./CourseworkPanel";

function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => { try { const r = localStorage.getItem(key); if (r) setValue(JSON.parse(r) as T); } catch { /* ignore */ } setReady(true); }, [key]);
  useEffect(() => { if (ready) try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ } }, [key, value, ready]);
  return [value, setValue] as const;
}

const TABS = ["Modules", "Assignments", "Grades"] as const;
type Tab = (typeof TABS)[number];
const KIND_ICON = { Slides: FileText, Recording: PlayCircle, Reading: BookOpen };

export function CourseworkPage({ courseId, tab, onSelect }: { courseId: string; tab: Tab; onSelect: (course: string, tab: Tab) => void }) {
  const course = COURSES.find((c) => c.id === courseId) ?? COURSES[0];
  const [work, setWork] = useStored<Assignment[]>("kestrel-assignments-uecs", ASSIGNMENTS);
  const [items, setItems] = useStored<Item[]>("kestrel-coursework-uecs", ITEMS);
  const [panel, setPanel] = useState<Kind | null>(null);
  if (!course) return null;
  const mine = work.filter((a) => a.course === course.id);
  const avg = courseAverage(work, course.id);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5 lg:px-10">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-navy hover:text-brand"><ArrowLeft className="size-4" />My Kestrel</Link>
          <span className="font-display text-xl uppercase text-navy">Coursework</span>
          <div className="flex gap-3 text-[11px]">
            {(["inbox", "announcements", "discussions"] as const).map((k) => (
              <button key={k} onClick={() => setPanel(k)} className="hidden capitalize text-navy hover:text-brand sm:inline">
                {k}{unreadCount(items, k) > 0 && <span className="ml-1 rounded-full bg-brand px-1.5 text-[9px] text-brand-foreground">{unreadCount(items, k)}</span>}
              </button>
            ))}
            <button onClick={() => setPanel("inbox")} className="text-navy sm:hidden">Messages</button>
          </div>
        </div>
      </header>

      <div className="bg-navy text-navy-foreground">
        <div className="mx-auto max-w-7xl px-5 py-6 lg:px-10">
          <p className="text-xs opacity-80">{course.code} · {course.group} · {course.credits.toFixed(1)} credits</p>
          <h1 className="font-display text-3xl uppercase tracking-tight">{course.title}</h1>
        </div>
      </div>

      <main className="mx-auto grid max-w-7xl gap-8 px-5 py-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:px-10">
        <nav aria-label="Courses">
          <h2 className="border-b border-border pb-1.5 font-display text-xl uppercase text-brand">My Courses</h2>
          <ul className="mt-2 flex gap-2 overflow-x-auto lg:block lg:space-y-1">
            {COURSES.map((c) => (
              <li key={c.id} className="shrink-0">
                <button onClick={() => onSelect(c.id, tab)} aria-current={c.id === course.id ? "page" : undefined}
                  className={`w-full rounded px-3 py-2 text-left text-sm ${c.id === course.id ? "bg-navy text-navy-foreground" : "hover:bg-muted"}`}>
                  <span className="block text-xs font-semibold">{c.code}</span><span className="hidden lg:block">{c.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <section>
          <div role="tablist" className="flex gap-6 border-b border-border">
            {TABS.map((t) => (
              <button key={t} role="tab" aria-selected={t === tab} onClick={() => onSelect(course.id, t)}
                className={`-mb-px pb-2 font-display text-lg uppercase ${t === tab ? "border-b-2 border-brand text-brand" : "text-navy"}`}>{t}</button>
            ))}
          </div>

          {tab === "Modules" && (
            <ol className="mt-4 space-y-2">
              {LECTURES.filter((l) => l.course === course.id).map((l) => {
                const I = KIND_ICON[l.kind];
                return (
                  <li key={l.id} className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 rounded border border-border p-3">
                    <span className="grid size-10 place-items-center rounded-lg bg-navy text-navy-foreground"><I className="size-5" /></span>
                    <span className="min-w-0"><span className="block text-xs text-muted-foreground">Week {l.week} · {l.kind}</span><span className="block truncate text-sm">{l.title}</span></span>
                    <a href={`https://example.com/kestrel/coursework/${course.id}/${l.id}`} className="text-xs text-brand underline">Open</a>
                  </li>
                );
              })}
            </ol>
          )}

          {tab === "Assignments" && (
            <ul className="mt-4 space-y-2">
              {mine.map((a) => (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded border border-border p-3">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.title}</span><span className="block text-xs text-muted-foreground">Due {a.due} · {a.weight}% of grade</span></span>
                  {a.status === "open" ? (
                    <button onClick={() => setWork((w) => submit(w, a.id))} className="inline-flex items-center gap-1 rounded bg-brand px-3 py-1.5 text-xs text-brand-foreground"><Upload className="size-3.5" />Submit</button>
                  ) : a.status === "submitted" ? (
                    <span className="inline-flex items-center gap-1 text-xs text-navy"><CheckCircle2 className="size-4" />Submitted</span>
                  ) : (
                    <span className="text-xs font-semibold text-navy">Graded: {a.mark}%</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {tab === "Grades" && (
            <div className="mt-4 space-y-4">
              <div className="rounded border border-border p-4">
                <p className="text-xs text-muted-foreground">Current average (graded work)</p>
                <p className="font-display text-4xl text-navy">{avg === null ? "—" : `${avg}%`}</p>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-2">Item</th><th>Weight</th><th className="text-right">Mark</th></tr></thead>
                <tbody>
                  {mine.map((a) => (
                    <tr key={a.id} className="border-b border-border"><td className="py-2">{a.title}</td><td>{a.weight}%</td><td className="text-right">{a.status === "graded" ? `${a.mark}%` : a.status === "submitted" ? "Awaiting mark" : "Not submitted"}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button onClick={() => { setWork(ASSIGNMENTS); setItems(ITEMS); }} className="mt-6 text-xs text-muted-foreground underline">Reset simulation</button>
        </section>
      </main>
      {panel && <CourseworkPanel items={items} setItems={(f) => setItems((all) => f(all))} kind={panel} setKind={setPanel} onClose={() => setPanel(null)} />}
    </div>
  );
}
