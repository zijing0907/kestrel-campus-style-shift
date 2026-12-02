// Simulated coursework content per course. Fictional.
export type Submission = { fileName: string; size: number; submittedAt: string };
export type Assignment = {
  id: string;
  course: string;
  title: string;
  /** Deadline in local time, e.g. "2026-12-03T23:59:59". Work is accepted up to and including this moment. */
  due: string;
  weight: number;
  status: "open" | "submitted" | "graded";
  mark?: number;
  submission?: Submission;
};
export type Lecture = { id: string; course: string; week: number; title: string; kind: "Slides" | "Recording" | "Reading" };

export const LECTURES: Lecture[] = [
  { id: "l1", course: "cs2104", week: 1, title: "Project initiation and scope", kind: "Slides" },
  { id: "l2", course: "cs2104", week: 2, title: "Scheduling and milestones", kind: "Recording" },
  { id: "l3", course: "cs2104", week: 3, title: "Risk management", kind: "Slides" },
  { id: "l4", course: "cs2120", week: 1, title: "HTML and CSS foundations", kind: "Slides" },
  { id: "l5", course: "cs2120", week: 2, title: "JavaScript and browser events", kind: "Recording" },
  { id: "l6", course: "cs2120", week: 3, title: "Server-side web development", kind: "Reading" },
  { id: "l7", course: "ma2001", week: 1, title: "Software architecture", kind: "Slides" },
  { id: "l8", course: "ma2001", week: 2, title: "Design patterns", kind: "Recording" },
  { id: "l9", course: "en1003", week: 1, title: "Testing fundamentals", kind: "Reading" },
  { id: "l10", course: "en1003", week: 2, title: "Test planning and coverage", kind: "Slides" },
  { id: "l11", course: "cs2200", week: 1, title: "Processes and threads", kind: "Slides" },
];

export const ASSIGNMENTS: Assignment[] = [
  { id: "as1", course: "cs2104", title: "Project scope exercise", due: "2026-09-12T23:59:59", weight: 10, status: "graded", mark: 88 },
  { id: "as2", course: "cs2104", title: "Project management plan", due: "2026-12-10T23:59:59", weight: 20, status: "open" },
  { id: "as3", course: "cs2120", title: "Lab 4: Server-side web development", due: "2026-11-28T23:59:59", weight: 15, status: "graded", mark: 78 },
  { id: "as4", course: "cs2120", title: "Web application project", due: "2026-12-03T23:59:59", weight: 20, status: "open" },
  { id: "as5", course: "ma2001", title: "Design patterns exercise", due: "2026-12-05T17:00:00", weight: 10, status: "open" },
  { id: "as6", course: "ma2001", title: "Architecture exercise", due: "2026-11-21T23:59:59", weight: 10, status: "graded", mark: 74 },
  { id: "as7", course: "en1003", title: "Test plan draft", due: "2026-12-04T12:00:00", weight: 30, status: "submitted" },
  { id: "as8", course: "cs2200", title: "Process scheduling quiz", due: "2026-12-15T23:59:59", weight: 5, status: "open" },
];

export const ACCEPTED_FILES = [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".zip", ".txt"];
export const MAX_FILE_MB = 20;

export const isPastDue = (a: Assignment, now: Date) => now.getTime() > new Date(a.due).getTime();

/** Work can be handed in, or replaced, until the deadline passes. Graded work is final. */
export const canSubmit = (a: Assignment, now: Date) => a.status !== "graded" && !isPastDue(a, now);

/** Why a file can't be handed in, or null when it's fine. */
export function fileProblem(file: { name: string; size: number }): string | null {
  const dot = file.name.lastIndexOf(".");
  const ext = dot === -1 ? "" : file.name.slice(dot).toLowerCase();
  if (!ACCEPTED_FILES.includes(ext)) return `That file type isn't accepted. Upload one of: ${ACCEPTED_FILES.join(", ")}.`;
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `Files must be ${MAX_FILE_MB} MB or smaller.`;
  return null;
}

/** Records a submission, judged against the deadline at the moment it was submitted. Late or graded work is refused. */
export function submit(list: Assignment[], id: string, submission: Submission): Assignment[] {
  const at = new Date(submission.submittedAt);
  return list.map((a) => (a.id === id && canSubmit(a, at) ? { ...a, status: "submitted", submission } : a));
}

/** Weighted average of graded work, or null when nothing is graded. */
export function courseAverage(list: Assignment[], course: string): number | null {
  const graded = list.filter((a) => a.course === course && a.status === "graded" && a.mark !== undefined);
  const w = graded.reduce((t, a) => t + a.weight, 0);
  return w ? Math.round(graded.reduce((t, a) => t + (a.mark ?? 0) * a.weight, 0) / w) : null;
}

/**
 * The time to judge deadlines against. ?now=2026-12-11T09:00 (or ?now=09:00 for today)
 * pins the clock so the closed state can be tried without waiting; anything else is the real time.
 */
export function simulatedNow(param: string | undefined, real: Date): Date {
  const full = param?.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/);
  if (full) return new Date(Number(full[1]), Number(full[2]) - 1, Number(full[3]), Number(full[4] ?? 0), Number(full[5] ?? 0));
  const time = param?.match(/^(\d{1,2}):(\d{2})$/);
  if (time) { const d = new Date(real); d.setHours(Number(time[1]), Number(time[2]), 0, 0); return d; }
  return real;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");

/** "3 Dec 2026, 23:59" in local time, built by hand so the server and browser render the same text. */
export const formatWhen = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "Closes in 1 day 6 hours", down to "Closes in under a minute". */
export function timeLeft(a: Assignment, now: Date): string {
  const mins = Math.floor((new Date(a.due).getTime() - now.getTime()) / 60000);
  if (mins < 1) return "Closes in under a minute";
  const part = (n: number, unit: string) => (n ? `${n} ${unit}${n === 1 ? "" : "s"}` : "");
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  const parts = d ? [part(d, "day"), part(h, "hour")] : h ? [part(h, "hour"), part(m, "minute")] : [part(m, "minute")];
  return `Closes in ${parts.filter(Boolean).join(" ")}`;
}

/** Marks a student is trying out, by assignment id. Only marks from 0 to 100 count. */
export type WhatIf = Record<string, number | undefined>;
const validMark = (m: number | undefined): m is number => m !== undefined && Number.isFinite(m) && m >= 0 && m <= 100;

/**
 * Projected course result: graded marks plus what-if marks for ungraded work, weighted.
 * `final` assumes 0 for any work still without a mark, so it is the grade the student would finish with.
 */
export function whatIfGrade(list: Assignment[], course: string, marks: WhatIf): { average: number | null; final: number; counted: number; total: number } {
  const mine = list.filter((a) => a.course === course);
  const total = mine.reduce((t, a) => t + a.weight, 0);
  let counted = 0, points = 0;
  for (const a of mine) {
    const m = a.status === "graded" ? a.mark : marks[a.id];
    if (validMark(m)) { counted += a.weight; points += m * a.weight; }
  }
  return { average: counted ? Math.round(points / counted) : null, final: total ? Math.round(points / total) : 0, counted, total };
}
