// Simulated coursework content per course. Fictional.
export type Assignment = { id: string; course: string; title: string; due: string; weight: number; status: "open" | "submitted" | "graded"; mark?: number };
export type Lecture = { id: string; course: string; week: number; title: string; kind: "Slides" | "Recording" | "Reading" };

export const LECTURES: Lecture[] = [
  { id: "l1", course: "cs2104", week: 1, title: "Arrays, lists and Big-O", kind: "Slides" },
  { id: "l2", course: "cs2104", week: 2, title: "Stacks and queues", kind: "Recording" },
  { id: "l3", course: "cs2104", week: 3, title: "Heaps and priority queues", kind: "Slides" },
  { id: "l4", course: "cs2120", week: 1, title: "The relational model", kind: "Slides" },
  { id: "l5", course: "cs2120", week: 2, title: "SQL joins", kind: "Recording" },
  { id: "l6", course: "cs2120", week: 3, title: "Normalisation", kind: "Reading" },
  { id: "l7", course: "ma2001", week: 1, title: "Vectors and matrices", kind: "Slides" },
  { id: "l8", course: "ma2001", week: 2, title: "Eigenvalues", kind: "Recording" },
  { id: "l9", course: "en1003", week: 1, title: "Writing for engineers", kind: "Reading" },
  { id: "l10", course: "en1003", week: 2, title: "Structuring a report", kind: "Slides" },
  { id: "l11", course: "cs2200", week: 1, title: "Binary and logic gates", kind: "Slides" },
];

export const ASSIGNMENTS: Assignment[] = [
  { id: "as1", course: "cs2104", title: "Problem set 1", due: "12 Sep", weight: 10, status: "graded", mark: 88 },
  { id: "as2", course: "cs2104", title: "Heap implementation", due: "10 Dec", weight: 20, status: "open" },
  { id: "as3", course: "cs2120", title: "Lab 4: Normalisation", due: "28 Nov", weight: 15, status: "graded", mark: 78 },
  { id: "as4", course: "cs2120", title: "Assignment 3", due: "3 Dec", weight: 20, status: "open" },
  { id: "as5", course: "ma2001", title: "Problem set 7", due: "5 Dec", weight: 10, status: "open" },
  { id: "as6", course: "ma2001", title: "Problem set 6", due: "21 Nov", weight: 10, status: "graded", mark: 74 },
  { id: "as7", course: "en1003", title: "Draft report", due: "4 Dec", weight: 30, status: "submitted" },
  { id: "as8", course: "cs2200", title: "Logic circuits quiz", due: "15 Dec", weight: 5, status: "open" },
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
