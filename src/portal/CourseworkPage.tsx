import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, FileText, PlayCircle, BookOpen, Upload, Lock } from "lucide-react";
import { COURSES } from "./mock";
import {
  ACCEPTED_FILES, ASSIGNMENTS, LECTURES, MAX_FILE_MB, canSubmit, courseAverage, fileProblem, formatSize, formatWhen,
  isPastDue, simulatedNow, submit, timeLeft, whatIfGrade, type Assignment, type WhatIf,
} from "./assignments";
import { clearFiles, loadFile, saveFile } from "./submissionFiles";
import { ITEMS, refreshSampleText, unreadCount, type Item, type Kind } from "./coursework";
import { CourseworkPanel } from "./CourseworkPanel";
import { Button } from "@/components/ui/button";

function useStored<T>(key: string, initial: T, restore?: (saved: T) => T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => { try { const r = localStorage.getItem(key); if (r) { const saved = JSON.parse(r) as T; setValue(restore ? restore(saved) : saved); } } catch { /* ignore */ } setReady(true); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ } }, [key, value, ready]);
  return [value, setValue] as const;
}

/** The time deadlines are judged against: real time, or the pinned ?now= value. Starts in the browser only. */
function useClock(fixed: string | undefined) {
  const [now, setNow] = useState<Date | null>(null);
  const read = useCallback(() => simulatedNow(fixed, new Date()), [fixed]);
  useEffect(() => {
    setNow(read());
    const t = setInterval(() => setNow(read()), 15000);
    return () => clearInterval(t);
  }, [read]);
  return { now, read };
}

const TABS = ["Modules", "Assignments", "Grades"] as const;
type Tab = (typeof TABS)[number];
const KIND_ICON = { Slides: FileText, Recording: PlayCircle, Reading: BookOpen };

export function CourseworkPage({ courseId, tab, now: pinnedNow, onSelect }: {
  courseId: string; tab: Tab; now?: string | undefined; onSelect: (course: string, tab: Tab) => void;
}) {
  const course = COURSES.find((c) => c.id === courseId) ?? COURSES[0];
  const [work, setWork] = useStored<Assignment[]>("kestrel-assignments-uecs-v2", ASSIGNMENTS);
  const [items, setItems] = useStored<Item[]>("kestrel-coursework-uecs", ITEMS, refreshSampleText);
  const [panel, setPanel] = useState<Kind | null>(null);
  const [whatIf, setWhatIf] = useState<WhatIf>({});
  const clock = useClock(pinnedNow);
  const [storedFiles, setStoredFiles] = useState<Map<string, Blob>>(new Map());
  useEffect(() => {
    let active = true;
    void Promise.all(work.filter((a) => a.submission).map(async (a) => {
      const blob = await loadFile(a.id).catch(() => undefined);
      return [a.id, blob] as const;
    })).then((files) => {
      if (active) setStoredFiles(new Map(files.filter((entry): entry is readonly [string, Blob] => entry[1] !== undefined)));
    });
    return () => { active = false; };
  }, [work]);
  if (!course) return null;

  // The deadline is checked again here, at the moment of submitting, not only when the button was drawn.
  async function handIn(a: Assignment, file: File): Promise<string | null> {
    const at = clock.read();
    if (!canSubmit(a, at)) return "The deadline has passed, so this assignment no longer accepts submissions.";
    const problem = fileProblem(file);
    if (problem) return problem;
    try { await saveFile(a.id, file); } catch { return "Your browser couldn't store the file. Free up some space and try again."; }
    setStoredFiles((files) => new Map(files).set(a.id, file));
    setWork((w) => submit(w, a.id, { fileName: file.name, size: file.size, submittedAt: at.toISOString() }));
    return null;
  }

  async function download(a: Assignment): Promise<string | null> {
    const blob = storedFiles.get(a.id);
    if (!blob || !a.submission) return "This file is no longer stored in this browser.";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = a.submission.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return null;
  }
  const mine = work.filter((a) => a.course === course.id);
  const avg = courseAverage(work, course.id);
  const projected = whatIfGrade(work, course.id, whatIf);
  const tried = mine.some((a) => a.status !== "graded" && whatIf[a.id] !== undefined);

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
        <nav aria-label="Courses" className="min-w-0">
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

        <section className="min-w-0">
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
            <>
              <p className="mt-4 text-xs text-muted-foreground">PDF, Word, PowerPoint, ZIP or TXT · Maximum {MAX_FILE_MB} MB · Saved on this device</p>
              <ul className="mt-3 space-y-2">
                {mine.map((a) => (
                  <AssignmentRow key={a.id} a={a} now={clock.now} onHandIn={(file) => handIn(a, file)} onDownload={() => download(a)} />
                ))}
              </ul>
            </>
          )}

          {tab === "Grades" && (
            <div className="mt-4 space-y-4">
              <div className="rounded border border-border p-4">
                <p className="text-xs text-muted-foreground">Current average (graded work)</p>
                <p className="font-display text-4xl text-navy">{avg === null ? "—" : `${avg}%`}</p>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-2">Item</th><th>Weight</th><th className="text-right">Mark</th><th className="text-right">What if</th></tr></thead>
                <tbody>
                  {mine.map((a) => (
                    <tr key={a.id} className="border-b border-border"><td className="py-2">{a.title}</td><td>{a.weight}%</td><td className="text-right">{a.status === "graded" ? `${a.mark}%` : a.status === "submitted" ? "Awaiting mark" : "Not submitted"}</td>
                      <td className="py-1 text-right">{a.status === "graded" ? <span className="text-xs text-muted-foreground">Final</span> : (
                        <input type="number" min={0} max={100} inputMode="numeric" aria-label={`What-if mark for ${a.title}`} placeholder="%" value={whatIf[a.id] ?? ""}
                          onChange={(e) => { const v = e.target.value; setWhatIf((w) => ({ ...w, [a.id]: v === "" ? undefined : Math.min(100, Math.max(0, Number(v))) })); }}
                          className="w-16 rounded border border-input px-2 py-1 text-right text-sm outline-hidden focus:border-navy" />
                      )}</td></tr>
                  ))}
                </tbody>
              </table>
              <div className="rounded border border-brand/40 bg-muted p-4" aria-live="polite">
                <p className="text-xs font-semibold uppercase text-brand">What-if calculator</p>
                {tried ? (
                  <>
                    <p className="mt-1 text-sm">With these marks your average would be <strong>{projected.average}%</strong> across {projected.counted}% of the course.</p>
                    <p className="text-sm">Final course grade if nothing else is marked: <strong>{projected.final}%</strong>{projected.counted < projected.total ? ` (${projected.total - projected.counted}% of the course still has no mark and counts as 0)` : ""}.</p>
                  </>
                ) : <p className="mt-1 text-sm text-muted-foreground">Type a mark for any ungraded item to see the grade you would finish with. Nothing is saved.</p>}
                {tried && <button onClick={() => setWhatIf({})} className="mt-2 text-xs text-navy underline">Clear what-if marks</button>}
              </div>
            </div>
          )}

          <button onClick={() => { setWork(ASSIGNMENTS); setItems(ITEMS); clearFiles().catch(() => {}); }} className="mt-6 text-xs text-muted-foreground underline">Reset simulation</button>
          {pinnedNow && clock.now && <p className="mt-1 text-xs text-muted-foreground">Clock pinned to {formatWhen(clock.now)} by ?now= in the address.</p>}
        </section>
      </main>
      {panel && <CourseworkPanel items={items} setItems={(f) => setItems((all) => f(all))} kind={panel} setKind={setPanel} onClose={() => setPanel(null)} />}
    </div>
  );
}

function AssignmentRow({ a, now, onHandIn, onDownload }: {
  a: Assignment; now: Date | null; onHandIn: (file: File) => Promise<string | null>; onDownload: () => Promise<string | null>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [staged, setStaged] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Until the clock starts in the browser, neither state is shown.
  const open = now !== null && canSubmit(a, now);
  const closed = now !== null && isPastDue(a, now);

  const pick = (file: File | undefined) => {
    if (!file) return;
    const problem = fileProblem(file);
    setError(problem);
    setStaged(problem ? null : file);
  };
  const send = async () => {
    if (!staged) return;
    setBusy(true);
    const problem = await onHandIn(staged);
    setBusy(false);
    setError(problem);
    if (!problem) setStaged(null);
  };
  const choose = () => input.current?.click();

  return (
    <li className="rounded border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="min-w-0 flex-1 basis-48">
          <span className="block break-words text-sm font-medium">{a.title}</span>
          <span className="block text-xs text-muted-foreground">
            Due {formatWhen(new Date(a.due))} · {a.weight}% of grade
            {a.status !== "graded" && now && (closed ? " · Closed" : ` · ${timeLeft(a, now)}`)}
          </span>
        </span>
        <span className="flex items-center gap-3">
          {a.status === "graded" ? (
            <span className="text-xs font-semibold text-navy">Graded: {a.mark}%</span>
          ) : a.status === "submitted" ? (
            <>
              <span className="inline-flex items-center gap-1 text-xs text-navy"><CheckCircle2 className="size-4" />Submitted</span>
              {open && !staged && <Button variant="ghost" size="sm" onClick={choose} aria-label={`Replace file for ${a.title}`} className="text-xs text-brand underline">Replace file</Button>}
            </>
          ) : open ? (
            !staged && <Button variant="ghost" size="sm" onClick={choose} aria-label={`Upload file for ${a.title}`} className="inline-flex items-center gap-1 rounded bg-brand px-3 py-1.5 text-xs text-brand-foreground"><Upload className="size-3.5" />Upload</Button>
          ) : closed ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3.5" />Not submitted</span>
          ) : null}
        </span>
      </div>

      {a.submission && (
        <p aria-live="polite" className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          <FileText className="size-3.5" />
          <span className="break-all text-foreground">{a.submission.fileName}</span>
          <span>· {formatSize(a.submission.size)} · submitted {formatWhen(new Date(a.submission.submittedAt))}</span>
          <Button variant="ghost" size="sm" onClick={() => void onDownload().then(setError)} className="ml-1 text-brand underline">Download</Button>
        </p>
      )}

      {open && staged && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded bg-muted px-3 py-2 text-xs">
          <FileText className="size-3.5 text-navy" />
          <span className="min-w-0 flex-1 truncate">{staged.name} · {formatSize(staged.size)}</span>
          <Button variant="ghost" size="sm" onClick={() => void send()} disabled={busy} className="rounded bg-brand px-3 py-1.5 text-brand-foreground disabled:opacity-50">{busy ? "Submitting…" : "Submit"}</Button>
          <Button variant="ghost" size="sm" onClick={() => { setStaged(null); setError(null); }} disabled={busy} className="text-navy underline disabled:opacity-50">Cancel</Button>
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
      <input ref={input} type="file" hidden accept={ACCEPTED_FILES.join(",")} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
    </li>
  );
}
