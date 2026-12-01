// Simulated coursework content per course. Fictional.
export type Assignment = { id: string; course: string; title: string; due: string; weight: number; status: "open" | "submitted" | "graded"; mark?: number };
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
  { id: "as1", course: "cs2104", title: "Project scope exercise", due: "12 Sep", weight: 10, status: "graded", mark: 88 },
  { id: "as2", course: "cs2104", title: "Project management plan", due: "10 Dec", weight: 20, status: "open" },
  { id: "as3", course: "cs2120", title: "Lab 4: Server-side web development", due: "28 Nov", weight: 15, status: "graded", mark: 78 },
  { id: "as4", course: "cs2120", title: "Web application project", due: "3 Dec", weight: 20, status: "open" },
  { id: "as5", course: "ma2001", title: "Design patterns exercise", due: "5 Dec", weight: 10, status: "open" },
  { id: "as6", course: "ma2001", title: "Architecture exercise", due: "21 Nov", weight: 10, status: "graded", mark: 74 },
  { id: "as7", course: "en1003", title: "Test plan draft", due: "4 Dec", weight: 30, status: "submitted" },
  { id: "as8", course: "cs2200", title: "Process scheduling quiz", due: "15 Dec", weight: 5, status: "open" },
];

/** Submitting only changes an open assignment. */
export function submit(list: Assignment[], id: string): Assignment[] {
  return list.map((a) => (a.id === id && a.status === "open" ? { ...a, status: "submitted" } : a));
}

/** Weighted average of graded work, or null when nothing is graded. */
export function courseAverage(list: Assignment[], course: string): number | null {
  const graded = list.filter((a) => a.course === course && a.status === "graded" && a.mark !== undefined);
  const w = graded.reduce((t, a) => t + a.weight, 0);
  return w ? Math.round(graded.reduce((t, a) => t + (a.mark ?? 0) * a.weight, 0) / w) : null;
}
