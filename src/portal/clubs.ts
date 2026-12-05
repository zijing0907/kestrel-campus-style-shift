import { LEGACY_OWNER_STUDENT_ID } from "@/lib/account";
// A committee seat held by a real portal account is linked by Student ID, never by name.
export type CommitteeMember = { name: string; position: string; course: string; studentId?: string };
/** The signed-in person as the clubs see them. */
export type ClubMember = { id: string; name: string; studentId: string | null };
export type Club = {
  id: string; name: string; shortName: string; category: string; faculty: string;
  description: string; members: number; location: string; committee: CommitteeMember[];
  activities: Activity[];
  announcements: Announcement[];
};
// date is "12 Dec 2026", time is "10:00–12:00" (24h, en dash). registered counts other students already signed up.
export type Activity = { id: string; title: string; date: string; time: string; venue: string; capacity: number; registered: number };
export type Announcement = { id: string; title: string; body: string; date: string; author: string };
export type CreatedActivity = Activity & { clubId: string };
export type CreatedAnnouncement = Announcement & { clubId: string };
const committee = (chair: string, vice: string, auditor: Pick<CommitteeMember, "name" | "studentId"> = { name: "Oliver Yap" }): CommitteeMember[] => [
  { name: chair, position: "Chairperson", course: "Software Engineering" },
  { name: vice, position: "Vice Chairperson", course: "Computer Science" },
  { name: "Emma Wong", position: "Secretary", course: "Business Administration" },
  { name: "Daniel Lim", position: "Treasurer", course: "Finance" },
  { name: "Aisha Rahman", position: "Committee Member", course: "Engineering" },
  { ...auditor, position: "Auditor", course: "Software Engineering" },
];
export const CLUBS: Club[] = [
  { id: "mbot", name: "MBOT Student Chapter", shortName: "MBOT", category: "Technology", faculty: "Engineering & Science", members: 86, location: "Kestrel Bay Campus", description: "A community for curious technologists. Build practical skills through robotics, industry conversations and hands-on projects.", committee: committee("Alex Tan", "Chloe Lee", { name: "Chew Zi Jing", studentId: LEGACY_OWNER_STUDENT_ID }), activities: [{ id: "mbot-robot", title: "Build your first robot", date: "12 Dec 2026", time: "10:00–12:00", venue: "Innovation Lab, Block C", capacity: 20, registered: 15 }, { id: "mbot-career", title: "Meet a professional technologist", date: "18 Dec 2026", time: "14:00–15:30", venue: "Lecture Hall B2", capacity: 60, registered: 41 }], announcements: [{ id: "mbot-welcome", title: "Welcome to the chapter", body: "Our December workshops are open for registration. Bring your curiosity; all equipment will be provided.", date: "2 Dec 2026", author: "Alex Tan · Chairperson" }] },
  { id: "engineering", name: "Engineering Society", shortName: "Engineering", category: "Engineering", faculty: "Engineering & Science", members: 124, location: "Kestrel Bay Campus", description: "Turn ideas into working prototypes with design challenges, maker sessions and student-led engineering projects.", committee: committee("Ryan Goh", "Nadia Aziz"), activities: [{ id: "eng-bridge", title: "Mini bridge design challenge", date: "14 Dec 2026", time: "13:00–16:00", venue: "Engineering Workshop", capacity: 30, registered: 22 }], announcements: [{ id: "eng-team", title: "Calling all bridge builders", body: "Teams of three are welcome at our design challenge. First-year students and beginners are encouraged to join.", date: "1 Dec 2026", author: "Ryan Goh · Chairperson" }] },
  { id: "finance", name: "Finance Society", shortName: "Finance", category: "Business", faculty: "Business & Finance", members: 72, location: "Kestrel Bay Campus", description: "Explore financial literacy, investment case studies and career pathways with a friendly community of students.", committee: committee("Grace Chan", "Adam Low"), activities: [{ id: "fin-case", title: "Student investment case night", date: "15 Dec 2026", time: "17:00–19:00", venue: "Seminar Room A1", capacity: 40, registered: 27 }], announcements: [{ id: "fin-welcome", title: "Case night registrations are open", body: "No investing experience is needed. Join us for a fictional company case study and a team presentation.", date: "2 Dec 2026", author: "Grace Chan · Chairperson" }] },
  { id: "design", name: "Graphic Design and Multimedia Society", shortName: "Design & Multimedia", category: "Creative", faculty: "Creative Arts", members: 98, location: "Kestrel Bay Campus", description: "Make things that tell a story. Share illustration, motion graphics and digital design through creative workshops and exhibitions.", committee: committee("Sophie Ng", "Isaac Teo"), activities: [{ id: "design-poster", title: "Campus poster jam", date: "16 Dec 2026", time: "15:00–17:00", venue: "Creative Studio D2", capacity: 25, registered: 19 }], announcements: [{ id: "design-welcome", title: "Bring your ideas to the poster jam", body: "Sketchbooks and digital tools are both welcome. We will share our work in a small student exhibition.", date: "30 Nov 2026", author: "Sophie Ng · Chairperson" }] },
];
export type ChatChannel = "members" | "committee";
export type ClubMessage = { id: string; clubId: string; author: string; authorId?: string; role: string; text: string; date: string; channel?: ChatChannel; pinned?: boolean; replyTo?: string; removed?: { by: string; date: string } };
export const REPORT_REASONS = ["Harassment or bullying", "Hate or discrimination", "Threats or violence", "Sexual or explicit content", "Spam or scams", "Academic dishonesty", "Something else"] as const;
export type ReportReason = typeof REPORT_REASONS[number];
export const REPORT_DETAILS_MAX = 500;
export type MessageReport = { id: string; clubId: string; messageId: string; reporter: string; reporterId?: string; reason: ReportReason; details: string; date: string; status: "open" | "removed" | "dismissed"; reviewedBy?: string; reviewedAt?: string };
// `me` is the signed-in person; it is set from their account on every load, never trusted from saved data.
export type ClubsState = { me?: ClubMember; joined: string[]; registrations: string[]; messages: ClubMessage[]; lockedChannels?: string[]; reports?: MessageReport[]; createdActivities?: CreatedActivity[]; createdAnnouncements?: CreatedAnnouncement[] };
// How the legacy owner's own posts were signed before accounts existed.
const LEGACY_AUTHOR_NAME = "Zi Jing Chew";
export const withMember = (state: ClubsState, me: ClubMember): ClubsState => ({ ...state, me });
const isLegacyMember = (me: ClubMember) => me.studentId === LEGACY_OWNER_STUDENT_ID;
/** Whether the signed-in person wrote a message. */
export function isOwnMessage(state: ClubsState, message: ClubMessage): boolean {
  const me = state.me;
  if (!me) return false;
  return message.authorId ? message.authorId === me.id : isLegacyMember(me) && message.author === LEGACY_AUTHOR_NAME;
}
export const COMMITTEE_MESSAGES: ClubMessage[] = CLUBS.map((club) => ({ id: `${club.id}-committee-hello`, clubId: club.id, channel: "committee", author: club.committee[0]?.name ?? "Club Committee", role: "Chairperson", text: "Committee meeting: please review the workshop schedule and budget before our next meeting.", date: "2026-12-02T07:00:00Z" }));
// Fictional sample conversations on 2 Dec 2026 (UTC times; shown in Malaysia time).
const sample = (clubId: string, n: number, time: string, author: string, role: string, text: string, channel: ChatChannel = "members"): ClubMessage => ({ id: `${clubId}-${channel === "committee" ? "committee" : "chat"}-${n}`, clubId, channel, author, role, text, date: `2026-12-02T${time}:00Z` });
export const SAMPLE_MESSAGES: ClubMessage[] = [
  sample("mbot", 1, "06:12", "Hannah Lee", "Member", "Hi everyone! First-year Computer Science here. Is the robot workshop okay for someone who has never built anything before?"),
  sample("mbot", 2, "06:20", "Chloe Lee", "Vice Chairperson", "Definitely, Hannah. We pair beginners with someone who has built one before, and the kits snap together, so there is no soldering."),
  sample("mbot", 3, "06:34", "Marcus Ong", "Member", "Should we bring our own laptops on the 12th, or will the lab PCs have the software installed?"),
  sample("mbot", 4, "06:41", "Alex Tan", "Chairperson", "Bring a laptop if you have one so you can keep your code afterwards. The Innovation Lab PCs will have everything installed too."),
  sample("mbot", 5, "06:58", "Jun Wei Lim", "Member", "Selling full answers for ANY assignment this semester, guaranteed A!! DM me for cheap prices, limited slots"),
  sample("mbot", 6, "07:15", "Priya Nair", "Member", "For the talk on the 18th, can we send questions to the speaker beforehand?"),
  sample("mbot", 7, "07:22", "Emma Wong", "Secretary", "Yes! Reply here with your questions by 15 Dec and I will pass them on."),
  sample("mbot", 8, "07:40", "Hannah Lee", "Member", "Thanks! See you all at the workshop."),
  sample("mbot", 1, "07:10", "Daniel Lim", "Treasurer", "The robot kits came to RM 1,240 for 20 sets, RM 160 under budget. Receipts are in the shared folder.", "committee"),
  sample("mbot", 2, "07:18", "Emma Wong", "Secretary", "Innovation Lab is confirmed for 12 Dec. I still need two helpers at the registration desk from 9:30.", "committee"),
  sample("mbot", 3, "07:26", "Alex Tan", "Chairperson", "Zi Jing, could you check the kit receipts before Friday so we can close the claim?", "committee"),
  sample("mbot", 4, "07:48", "Chloe Lee", "Vice Chairperson", "Heads up: a member reported a message in the group chat about selling assignment answers. Could someone review it today?", "committee"),
  sample("engineering", 1, "06:15", "Farah Iskandar", "Member", "Is anyone still looking for a third teammate for the bridge challenge? First-year Mechanical here."),
  sample("engineering", 2, "06:22", "Kevin Ho", "Member", "Arjun and I are! Want to join us, Farah?"),
  sample("engineering", 3, "06:25", "Farah Iskandar", "Member", "Yes please! I will message you both."),
  sample("engineering", 4, "06:47", "Arjun Menon", "Member", "Are there limits on materials? Can we use hot glue?"),
  sample("engineering", 5, "06:55", "Nadia Aziz", "Vice Chairperson", "Each team gets 100 ice-cream sticks, white glue and string. No hot glue this time, so every team works with the same materials."),
  sample("engineering", 6, "07:30", "Ryan Goh", "Chairperson", "Reminder: closed-toe shoes are required in the Engineering Workshop."),
  sample("finance", 1, "06:10", "Mei Ling Tan", "Member", "Hello! Accounting student here. Is case night suitable if I have never studied investing?"),
  sample("finance", 2, "06:18", "Adam Low", "Vice Chairperson", "Absolutely. We will walk through the fictional company's numbers together before the teams start."),
  sample("finance", 3, "06:40", "Ethan Koh", "Member", "Will the case pack be shared before the night?"),
  sample("finance", 4, "06:46", "Grace Chan", "Chairperson", "We will post it here on 13 Dec so everyone has two days to read it."),
  sample("finance", 5, "07:05", "Sarah Yusof", "Member", "Is there a dress code for the team presentation?"),
  sample("finance", 6, "07:12", "Daniel Lim", "Treasurer", "Smart casual is fine. No need for a suit."),
  sample("design", 1, "06:14", "Nur Aina", "Member", "Can we use an iPad for the poster jam, or is it paper only?"),
  sample("design", 2, "06:20", "Isaac Teo", "Vice Chairperson", "Both are welcome. We will have a printer for digital posters."),
  sample("design", 3, "06:38", "Bryan Chua", "Member", "What is the theme this year?"),
  sample("design", 4, "06:45", "Sophie Ng", "Chairperson", "\"Small moments on campus\". Interpret it however you like."),
  sample("design", 5, "07:02", "Nur Aina", "Member", "Love it. I am drawing the canteen queue at 12:59."),
  sample("design", 6, "07:20", "Aisha Rahman", "Committee Member", "Finished posters will be displayed in the Block D foyer for a week after the jam."),
];
export const SAMPLE_REPORTS: MessageReport[] = [{ id: "mbot-report-1", clubId: "mbot", messageId: "mbot-chat-5", reporter: "Hannah Lee", reason: "Academic dishonesty", details: "Offering to sell assignment answers to members.", date: "2026-12-02T07:05:00Z", status: "open" }];
export const CLUB_STORAGE = "clubs-v1";
export const INITIAL_CLUBS_STATE: ClubsState = {
  joined: ["mbot"], registrations: [], lockedChannels: [], reports: SAMPLE_REPORTS,
  messages: [...CLUBS.map((club) => ({ id: `${club.id}-hello`, clubId: club.id, author: club.committee[0]?.name ?? "Club Committee", role: "Chairperson", text: `Welcome to ${club.name}! Say hello and share your ideas for our next activity.`, date: "2026-12-02T06:00:00Z" })), ...COMMITTEE_MESSAGES, ...SAMPLE_MESSAGES],
};
const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");
const isMessage = (m: unknown): m is ClubMessage => {
  if (!m || typeof m !== "object") return false;
  const v = m as Record<string, unknown>;
  const removed = v["removed"] as Record<string, unknown> | undefined;
  return ["id", "clubId", "text", "author", "role", "date"].every((key) => typeof v[key] === "string") && (v["channel"] === undefined || v["channel"] === "members" || v["channel"] === "committee") && (v["pinned"] === undefined || typeof v["pinned"] === "boolean") && (v["replyTo"] === undefined || typeof v["replyTo"] === "string") && (removed === undefined || (Boolean(removed) && typeof removed["by"] === "string" && typeof removed["date"] === "string"));
};
const isReport = (r: unknown): r is MessageReport => {
  if (!r || typeof r !== "object") return false;
  const v = r as Record<string, unknown>;
  return ["id", "clubId", "messageId", "reporter", "details", "date"].every((key) => typeof v[key] === "string") && REPORT_REASONS.includes(v["reason"] as ReportReason) && (v["status"] === "open" || v["status"] === "removed" || v["status"] === "dismissed");
};
const isCreatedActivity = (a: unknown): a is CreatedActivity => {
  if (!a || typeof a !== "object") return false;
  const v = a as Record<string, unknown>;
  return ["id", "clubId", "title", "date", "time", "venue"].every((key) => typeof v[key] === "string") && typeof v["capacity"] === "number" && typeof v["registered"] === "number";
};
const isCreatedAnnouncement = (a: unknown): a is CreatedAnnouncement => {
  if (!a || typeof a !== "object") return false;
  const v = a as Record<string, unknown>;
  return ["id", "clubId", "title", "body", "date", "author"].every((key) => typeof v[key] === "string");
};
// Reads saved browser state and adds any sample messages or reports it does not have yet. Returns null when the shape is not recognised.
export function restoreClubsState(saved: unknown): ClubsState | null {
  if (!saved || typeof saved !== "object") return null;
  const s = saved as Record<string, unknown>;
  const messages = s["messages"];
  if (!isStringList(s["joined"]) || !isStringList(s["registrations"]) || !Array.isArray(messages) || !messages.every(isMessage)) return null;
  const reports = Array.isArray(s["reports"]) ? s["reports"].filter(isReport) : [];
  return {
    joined: s["joined"], registrations: s["registrations"],
    lockedChannels: Array.isArray(s["lockedChannels"]) ? s["lockedChannels"].filter((key): key is string => typeof key === "string") : [],
    messages: [...messages, ...INITIAL_CLUBS_STATE.messages.filter((seed) => !messages.some((m) => m.id === seed.id))],
    reports: [...reports, ...SAMPLE_REPORTS.filter((seed) => !reports.some((r) => r.id === seed.id))],
    createdActivities: Array.isArray(s["createdActivities"]) ? s["createdActivities"].filter(isCreatedActivity) : [],
    createdAnnouncements: Array.isArray(s["createdAnnouncements"]) ? s["createdAnnouncements"].filter(isCreatedAnnouncement) : [],
  };
}
export function membership(state: ClubsState, clubId: string, join: boolean): ClubsState {
  if (!CLUBS.some((club) => club.id === clubId)) return state;
  return { ...state, joined: join ? [...new Set([...state.joined, clubId])] : state.joined.filter((id) => id !== clubId), registrations: join ? state.registrations : state.registrations.filter((id) => !clubActivities(state, clubId).some((a) => a.id === id)) };
}
export function clubActivities(state: ClubsState, clubId: string): Activity[] {
  const base = CLUBS.find((club) => club.id === clubId)?.activities ?? [];
  const created = (state.createdActivities ?? []).filter((a) => a.clubId === clubId);
  return [...base, ...created].sort((a, b) => activityStart(a) - activityStart(b));
}
export function clubAnnouncements(state: ClubsState, clubId: string): Announcement[] {
  const base = CLUBS.find((club) => club.id === clubId)?.announcements ?? [];
  const created = (state.createdAnnouncements ?? []).filter((a) => a.clubId === clubId);
  return [...created.slice().reverse(), ...base];
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "12 Dec 2026" -> "2026-12-12"; empty string when unreadable.
export function activityDayKey(date: string): string {
  const [d, m, y] = date.split(" ");
  const month = MONTHS.indexOf(m ?? "");
  if (!d || month < 0 || !y) return "";
  return `${y}-${String(month + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
}
export function formatActivityDate(isoDay: string): string {
  const [y, m, d] = isoDay.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}
export function activityTimes(time: string): { start: string; end: string } {
  const [start = "00:00", end = start] = time.split(/\s*[–-]\s*/);
  return { start, end };
}
function activityStart(a: Activity): number {
  return new Date(`${activityDayKey(a.date)}T${activityTimes(a.time).start}:00`).getTime() || 0;
}
// Spots taken includes the student when registered.
export function spotsTaken(state: ClubsState, activity: Activity): number {
  return activity.registered + (state.registrations.includes(activity.id) ? 1 : 0);
}
export function isFull(state: ClubsState, activity: Activity): boolean {
  return !state.registrations.includes(activity.id) && spotsTaken(state, activity) >= activity.capacity;
}
export type MyEvent = { club: Club; activity: Activity };
// Activities the student is registered for, soonest first.
export function myEvents(state: ClubsState): MyEvent[] {
  return CLUBS.flatMap((club) => clubActivities(state, club.id).filter((a) => state.registrations.includes(a.id)).map((activity) => ({ club, activity }))).sort((a, b) => activityStart(a.activity) - activityStart(b.activity));
}
// Registered activities on one calendar day (YYYY-MM-DD), shaped for the My Day timeline.
export function myEventsOn(state: ClubsState, dayKey: string) {
  return myEvents(state).filter((e) => activityDayKey(e.activity.date) === dayKey).map(({ club, activity }) => ({ id: `club-${activity.id}`, ...activityTimes(activity.time), title: `${club.shortName} · ${activity.title}`, place: activity.venue, kind: "meeting" as const }));
}
export type NewActivity = { title: string; day: string; start: string; end: string; venue: string; capacity: number };
// Committee members of a joined club can add activities.
export function createActivity(state: ClubsState, clubId: string, input: NewActivity, id: string): ClubsState {
  const title = input.title.trim(); const venue = input.venue.trim();
  if (!canModerate(state, clubId) || !title || !venue || !/^\d{4}-\d{2}-\d{2}$/.test(input.day) || !/^\d{2}:\d{2}$/.test(input.start) || !/^\d{2}:\d{2}$/.test(input.end) || input.end <= input.start || !Number.isInteger(input.capacity) || input.capacity < 1) return state;
  const activity: CreatedActivity = { id, clubId, title, venue, date: formatActivityDate(input.day), time: `${input.start}–${input.end}`, capacity: input.capacity, registered: 0 };
  return { ...state, createdActivities: [...(state.createdActivities ?? []), activity] };
}
export function postAnnouncement(state: ClubsState, clubId: string, title: string, body: string, id: string, date: Date): ClubsState {
  const position = committeePosition(state, clubId);
  if (!state.me || !canModerate(state, clubId) || !position || !title.trim() || !body.trim()) return state;
  const announcement: CreatedAnnouncement = { id, clubId, title: title.trim(), body: body.trim(), author: `${state.me.name} · ${position}`, date: date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kuala_Lumpur" }) };
  return { ...state, createdAnnouncements: [...(state.createdAnnouncements ?? []), announcement] };
}
export function registerActivity(state: ClubsState, clubId: string, activityId: string): ClubsState {
  const activity = clubActivities(state, clubId).find((a) => a.id === activityId);
  if (!state.joined.includes(clubId) || !activity || isFull(state, activity)) return state;
  return { ...state, registrations: state.registrations.includes(activityId) ? state.registrations.filter((id) => id !== activityId) : [...state.registrations, activityId] };
}
export function committeePosition(state: ClubsState, clubId: string): string | undefined {
  const studentId = state.me?.studentId;
  if (!studentId) return undefined;
  return CLUBS.find((club) => club.id === clubId)?.committee.find((member) => member.studentId === studentId)?.position;
}
export function canModerate(state: ClubsState, clubId: string): boolean {
  return state.joined.includes(clubId) && Boolean(committeePosition(state, clubId));
}
export function canReadChannel(state: ClubsState, clubId: string, channel: ChatChannel): boolean {
  return CLUBS.some((club) => club.id === clubId) && state.joined.includes(clubId) && (channel === "members" || canModerate(state, clubId));
}
export function channelLocked(state: ClubsState, clubId: string, channel: ChatChannel): boolean {
  return state.lockedChannels?.includes(`${clubId}:${channel}`) ?? false;
}
export function visibleMessages(state: ClubsState, clubId: string, channel: ChatChannel): ClubMessage[] {
  return canReadChannel(state, clubId, channel) ? state.messages.filter((m) => m.clubId === clubId && (m.channel ?? "members") === channel).sort((a, b) => a.date.localeCompare(b.date)) : [];
}
export function postMessage(state: ClubsState, clubId: string, text: string, id: string, date: string, channel: ChatChannel = "members", replyTo?: string): ClubsState {
  const me = state.me;
  if (!me || !canReadChannel(state, clubId, channel) || channelLocked(state, clubId, channel) || !text.trim()) return state;
  const quoted = replyTo && state.messages.some((m) => m.id === replyTo && m.clubId === clubId && (m.channel ?? "members") === channel && !m.removed) ? replyTo : undefined;
  return { ...state, messages: [...state.messages, { id, clubId, channel, author: me.name, authorId: me.id, role: committeePosition(state, clubId) ?? "Member", text: text.trim(), date, ...(quoted ? { replyTo: quoted } : {}) }] };
}
export function moderateMessage(state: ClubsState, clubId: string, messageId: string, action: "pin" | "remove", date: string): ClubsState {
  const message = state.messages.find((m) => m.id === messageId && m.clubId === clubId);
  const me = state.me;
  if (!me || !canModerate(state, clubId) || !message || message.removed) return state;
  const messages = state.messages.map((m) => m.id !== messageId ? m : action === "pin" ? { ...m, pinned: !m.pinned } : { ...m, text: "", pinned: false, removed: { by: me.name, date } });
  return action === "pin" ? { ...state, messages } : { ...state, messages, reports: closeReports(state, clubId, messageId, "removed", date) };
}
function closeReports(state: ClubsState, clubId: string, messageId: string, status: "removed" | "dismissed", date: string): MessageReport[] {
  return (state.reports ?? []).map((r) => r.clubId === clubId && r.messageId === messageId && r.status === "open" ? { ...r, status, reviewedBy: state.me?.name ?? "Committee", reviewedAt: date } : r);
}
export function hasReported(state: ClubsState, clubId: string, messageId: string): boolean {
  const me = state.me;
  if (!me) return false;
  return (state.reports ?? []).some((r) => r.clubId === clubId && r.messageId === messageId && (r.reporterId ? r.reporterId === me.id : isLegacyMember(me) && r.reporter === LEGACY_AUTHOR_NAME));
}
// Any member who can read a message may report it once, except their own messages and removed ones.
export function canReport(state: ClubsState, clubId: string, messageId: string): boolean {
  const message = state.messages.find((m) => m.id === messageId && m.clubId === clubId);
  return Boolean(message && !message.removed && state.me && !isOwnMessage(state, message) && canReadChannel(state, clubId, message.channel ?? "members") && !hasReported(state, clubId, messageId));
}
export function reportMessage(state: ClubsState, clubId: string, messageId: string, reason: string, details: string, id: string, date: string): ClubsState {
  const note = details.trim().slice(0, REPORT_DETAILS_MAX);
  const me = state.me;
  if (!me || !canReport(state, clubId, messageId) || !REPORT_REASONS.includes(reason as ReportReason) || (reason === "Something else" && !note)) return state;
  return { ...state, reports: [...(state.reports ?? []), { id, clubId, messageId, reporter: me.name, reporterId: me.id, reason: reason as ReportReason, details: note, date, status: "open" }] };
}
export type ReportedMessage = { message: ClubMessage; reports: MessageReport[] };
// Open reports for one channel, grouped by message; committee members only.
export function reportsToReview(state: ClubsState, clubId: string, channel: ChatChannel): ReportedMessage[] {
  if (!canModerate(state, clubId)) return [];
  const open = (state.reports ?? []).filter((r) => r.clubId === clubId && r.status === "open");
  return visibleMessages(state, clubId, channel).filter((m) => !m.removed).map((message) => ({ message, reports: open.filter((r) => r.messageId === message.id) })).filter((item) => item.reports.length > 0);
}
export function reviewReports(state: ClubsState, clubId: string, messageId: string, decision: "remove" | "dismiss", date: string): ClubsState {
  if (!canModerate(state, clubId) || !(state.reports ?? []).some((r) => r.clubId === clubId && r.messageId === messageId && r.status === "open")) return state;
  return decision === "remove" ? moderateMessage(state, clubId, messageId, "remove", date) : { ...state, reports: closeReports(state, clubId, messageId, "dismissed", date) };
}
export function toggleChannelLock(state: ClubsState, clubId: string, channel: ChatChannel): ClubsState {
  if (!canModerate(state, clubId)) return state;
  const key = `${clubId}:${channel}`;
  const locks = state.lockedChannels ?? [];
  return { ...state, lockedChannels: locks.includes(key) ? locks.filter((lock) => lock !== key) : [...locks, key] };
}