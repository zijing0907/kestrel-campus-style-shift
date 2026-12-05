/** The signed-in person as the mailbox sees them: their profile name and email. */
export type MailOwner = { name: string; email: string; greeting: string };
export const EMAIL_STORAGE = "student-email-v1";
export type MailFolder = "inbox" | "sent" | "drafts" | "archive" | "trash";
export type Mail = {
  id: string; from: string; sender: string; to: string; subject: string; body: string;
  date: string; folder: MailFolder; read: boolean; starred: boolean;
};
export type MailView = MailFolder | "starred";
/** Fresh sample mail addressed to the signed-in person. */
export const sampleMail = (owner: MailOwner): Mail[] => [
  { id: "welcome", from: "student.services@example.com", sender: "Student Services", to: owner.email, subject: "Welcome to your new trimester", body: `Hello ${owner.greeting},\n\nWelcome back! Your Year 2 Trimester 1 timetable is ready. Please check your course registrations before the end of the week.\n\nWishing you a great trimester,\nStudent Services`, date: "2026-12-02T07:00:00Z", folder: "inbox", read: false, starred: false },
  { id: "project", from: "project.management@example.com", sender: "Dr Maya Tan", to: owner.email, subject: "Project management plan — submission reminder", body: `Hello ${owner.greeting},\n\nPlease submit your project management plan through Coursework by 10 December. Include your project scope, schedule and risk register.\n\nBest wishes,\nDr Maya Tan`, date: "2026-12-01T08:30:00Z", folder: "inbox", read: false, starred: true },
  { id: "library", from: "library@example.com", sender: "Kestrel Library", to: owner.email, subject: "Your study room booking is confirmed", body: `Hello ${owner.greeting},\n\nYour booking for Library room 2.14 is confirmed for Friday, 4 December, 16:00–17:00.\n\nKestrel Library`, date: "2026-12-01T05:00:00Z", folder: "inbox", read: true, starred: false },
  { id: "team", from: "alex.lee@example.com", sender: "Alex Lee", to: owner.email, subject: "Web application project — team catch-up", body: `Hi ${owner.greeting},\n\nCan we meet after the lab to discuss our web application project? I have finished the first wireframes.\n\nThanks,\nAlex`, date: "2026-11-30T06:00:00Z", folder: "inbox", read: false, starred: false },
  { id: "sent-sample", from: owner.email, sender: owner.name, to: "alex.lee@example.com", subject: "Software design notes", body: "Hi Alex,\n\nI have added my notes to our project outline. Let's review them at our next meeting.\n\n" + owner.greeting, date: "2026-11-29T09:00:00Z", folder: "sent", read: true, starred: false },
];

export function filterMail(mail: Mail[], folder: MailView, query = "") {
  const q = query.trim().toLowerCase();
  return mail.filter((m) => (folder === "starred" ? m.starred && m.folder !== "trash" : m.folder === folder) && `${m.sender} ${m.from} ${m.to} ${m.subject} ${m.body}`.toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date));
}

export function makeMail(input: { to: string; subject: string; body: string }, folder: "sent" | "drafts", id: string, date: string, owner: Pick<MailOwner, "name" | "email">): Mail {
  const to = input.to.trim();
  if (folder === "sent" && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !input.subject.trim() || !input.body.trim())) {
    throw new Error("Enter a valid recipient, subject and message.");
  }
  return { id, from: owner.email, sender: owner.name, to, subject: input.subject.trim(), body: input.body.trim(), date, folder, read: true, starred: false };
}