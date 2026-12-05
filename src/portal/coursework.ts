// Simulated coursework messages. Everything here is fictional.
export type Kind = "inbox" | "announcements" | "discussions";
export type Reply = { id: string; author: string; body: string; when: string };
export type Item = { id: string; kind: Kind; course: string; author: string; subject: string; body: string; when: string; unread: boolean; replies: Reply[] };

/** Fresh sample messages, greeting the signed-in person by their given name. */
export const courseworkItems = (greeting: string): Item[] => [
  { id: "m1", kind: "inbox", course: "UECS2194", author: "Dr Mei Lin", subject: "Lab 4 feedback is ready", body: `Hi ${greeting}, your Lab 4 submission has been marked. Good form validation work; check the comments on question 3 about input handling.`, when: "Today, 9:12 AM", unread: true, replies: [] },
  { id: "m2", kind: "inbox", course: "UECS2344", author: "Tutor Sam Okoye", subject: "Tutorial moved to room 1.09", body: "This week's tutorial will be in Block A, room 1.09 because of a projector fault.", when: "Yesterday", unread: true, replies: [] },
  { id: "m3", kind: "inbox", course: "UECS2354", author: "Prof Hana Weiss", subject: "Test plan draft guidance", body: "Please keep the draft under 1,500 words and include a reference list.", when: "Mon", unread: false, replies: [] },
  { id: "a1", kind: "announcements", course: "UECS2033", author: "Dr Arun Pillai", subject: "Midterm date confirmed", body: "The midterm will run in Hall B2 during the normal lecture slot in week 8. It covers lectures 1 to 12.", when: "Today, 8:00 AM", unread: true, replies: [] },
  { id: "a2", kind: "announcements", course: "UECS2194", author: "Dr Mei Lin", subject: "Web application project released", body: "Web application project is now available. Submit through Coursework before Wednesday 23:59.", when: "Last week", unread: false, replies: [] },
  { id: "d1", kind: "discussions", course: "UECS2033", author: "Jordan Tan", subject: "How should we prioritise project risks?", body: "For our project plan, should we prioritise risks by likelihood or impact?", when: "Today, 10:02 AM", unread: true, replies: [{ id: "r1", author: "Aisha Noor", body: "Consider both likelihood and impact, then record a mitigation for each high-priority risk.", when: "10:20 AM" }] },
  { id: "d2", kind: "discussions", course: "UECS2194", author: "Leo Martins", subject: "Lab 4 Q3 – form validation", body: "Does anyone know if we should validate the form on both the client and server?", when: "Yesterday", unread: true, replies: [] },
  { id: "d3", kind: "discussions", course: "UECS2344", author: "Nina Park", subject: "Design patterns study group", body: "Meeting in the library room 2.14 on Thursday at 5pm, all welcome.", when: "Yesterday", unread: true, replies: [] },
  { id: "d4", kind: "discussions", course: "UECS2354", author: "Omar Haddad", subject: "Test plan citation style?", body: "Are we using APA or IEEE for the report?", when: "Mon", unread: true, replies: [{ id: "r2", author: "Prof Hana Weiss", body: "IEEE, please.", when: "Mon" }] },
];

/**
 * Saved coursework keeps the student's read state, replies and own threads, but the sample
 * wording always comes from the current samples, so text fixes reach browsers that saved the old ones.
 */
export function refreshSampleText(items: Item[], samples: Item[]): Item[] {
  if (!Array.isArray(items)) return samples;
  return items.map((i) => {
    const sample = samples.find((s) => s.id === i.id);
    return sample ? { ...i, course: sample.course, author: sample.author, subject: sample.subject, body: sample.body } : i;
  });
}

export const unreadCount = (items: Item[], kind: Kind) => items.filter((i) => i.kind === kind && i.unread).length;

export function markRead(items: Item[], id: string): Item[] {
  return items.map((i) => (i.id === id ? { ...i, unread: false } : i));
}

export function addReply(items: Item[], id: string, author: string, body: string, when: string): Item[] {
  const text = body.trim();
  if (!text) return items;
  return items.map((i) => (i.id === id ? { ...i, replies: [...i.replies, { id: `${id}-${i.replies.length + 1}-${when}`, author, body: text, when }] } : i));
}

export type NewThread = { course: string; subject: string; body: string };

/** Why a new discussion can't be posted yet, or null when it's ready. */
export function threadProblem(t: NewThread): string | null {
  if (!t.course) return "Choose a course.";
  if (!t.subject.trim()) return "Add a subject.";
  if (!t.body.trim()) return "Write your question.";
  return null;
}

/** Starts a discussion thread at the top of the list; invalid drafts change nothing. */
export function startThread(items: Item[], t: NewThread, author: string, when: string, id: string): Item[] {
  if (threadProblem(t)) return items;
  return [{ id, kind: "discussions", course: t.course, author, subject: t.subject.trim(), body: t.body.trim(), when, unread: false, replies: [] }, ...items];
}
