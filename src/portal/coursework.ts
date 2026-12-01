// Simulated coursework messages. Everything here is fictional.
export type Kind = "inbox" | "announcements" | "discussions";
export type Reply = { id: string; author: string; body: string; when: string };
export type Item = { id: string; kind: Kind; course: string; author: string; subject: string; body: string; when: string; unread: boolean; replies: Reply[] };

export const ITEMS: Item[] = [
  { id: "m1", kind: "inbox", course: "CS2120", author: "Dr Mei Lin", subject: "Lab 4 feedback is ready", body: "Hi Priya, your Lab 4 submission has been marked. Good normalisation work; check the comments on question 3 about foreign keys.", when: "Today, 9:12 AM", unread: true, replies: [] },
  { id: "m2", kind: "inbox", course: "MA2001", author: "Tutor Sam Okoye", subject: "Tutorial moved to room 1.09", body: "This week's tutorial will be in Block A, room 1.09 because of a projector fault.", when: "Yesterday", unread: true, replies: [] },
  { id: "m3", kind: "inbox", course: "EN1003", author: "Prof Hana Weiss", subject: "Draft report guidance", body: "Please keep the draft under 1,500 words and include a reference list.", when: "Mon", unread: false, replies: [] },
  { id: "a1", kind: "announcements", course: "CS2104", author: "Dr Arun Pillai", subject: "Midterm date confirmed", body: "The midterm will run in Hall B2 during the normal lecture slot in week 8. It covers lectures 1 to 12.", when: "Today, 8:00 AM", unread: true, replies: [] },
  { id: "a2", kind: "announcements", course: "CS2120", author: "Dr Mei Lin", subject: "Assignment 3 released", body: "Assignment 3 is now available. Submit through Coursework before Wednesday 23:59.", when: "Last week", unread: false, replies: [] },
  { id: "d1", kind: "discussions", course: "CS2104", author: "Jordan Tan", subject: "Heap vs balanced BST for top-k?", body: "For the top-k problem, is a min-heap always better than a balanced BST?", when: "Today, 10:02 AM", unread: true, replies: [{ id: "r1", author: "Aisha Noor", body: "Heap is O(n log k) and simpler; BST helps if you also need deletes.", when: "10:20 AM" }] },
  { id: "d2", kind: "discussions", course: "CS2120", author: "Leo Martins", subject: "Lab 4 Q3 – composite keys", body: "Does anyone know if we should use a composite key for enrolments?", when: "Yesterday", unread: true, replies: [] },
  { id: "d3", kind: "discussions", course: "MA2001", author: "Nina Park", subject: "Eigenvalues study group", body: "Meeting in the library room 2.14 on Thursday at 5pm, all welcome.", when: "Yesterday", unread: true, replies: [] },
  { id: "d4", kind: "discussions", course: "EN1003", author: "Omar Haddad", subject: "Citation style?", body: "Are we using APA or IEEE for the report?", when: "Mon", unread: true, replies: [{ id: "r2", author: "Prof Hana Weiss", body: "IEEE, please.", when: "Mon" }] },
];

export const unreadCount = (items: Item[], kind: Kind) => items.filter((i) => i.kind === kind && i.unread).length;

export function markRead(items: Item[], id: string): Item[] {
  return items.map((i) => (i.id === id ? { ...i, unread: false } : i));
}

export function addReply(items: Item[], id: string, author: string, body: string, when: string): Item[] {
  const text = body.trim();
  if (!text) return items;
  return items.map((i) => (i.id === id ? { ...i, replies: [...i.replies, { id: `${id}-${i.replies.length + 1}-${when}`, author, body: text, when }] } : i));
}
