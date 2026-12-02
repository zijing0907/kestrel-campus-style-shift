export type CommitteeMember = { name: string; position: string; course: string };
export type Club = {
  id: string; name: string; shortName: string; category: string; faculty: string;
  description: string; members: number; location: string; committee: CommitteeMember[];
  activities: { id: string; title: string; date: string; time: string; venue: string }[];
  announcements: { id: string; title: string; body: string; date: string; author: string }[];
};
const committee = (chair: string, vice: string, auditor = "Oliver Yap"): CommitteeMember[] => [
  { name: chair, position: "Chairperson", course: "Software Engineering" },
  { name: vice, position: "Vice Chairperson", course: "Computer Science" },
  { name: "Emma Wong", position: "Secretary", course: "Business Administration" },
  { name: "Daniel Lim", position: "Treasurer", course: "Finance" },
  { name: "Aisha Rahman", position: "Committee Member", course: "Engineering" },
  { name: auditor, position: "Auditor", course: "Software Engineering" },
];
export const CLUBS: Club[] = [
  { id: "mbot", name: "MBOT Student Chapter", shortName: "MBOT", category: "Technology", faculty: "Engineering & Science", members: 86, location: "Kestrel Bay Campus", description: "A community for curious technologists. Build practical skills through robotics, industry conversations and hands-on projects.", committee: committee("Alex Tan", "Chloe Lee", "Zi Jing Chew"), activities: [{ id: "mbot-robot", title: "Build your first robot", date: "12 Dec 2026", time: "10:00–12:00", venue: "Innovation Lab, Block C" }, { id: "mbot-career", title: "Meet a professional technologist", date: "18 Dec 2026", time: "14:00–15:30", venue: "Lecture Hall B2" }], announcements: [{ id: "mbot-welcome", title: "Welcome to the chapter", body: "Our December workshops are open for registration. Bring your curiosity; all equipment will be provided.", date: "2 Dec 2026", author: "Alex Tan · Chairperson" }] },
  { id: "engineering", name: "Engineering Society", shortName: "Engineering", category: "Engineering", faculty: "Engineering & Science", members: 124, location: "Kestrel Bay Campus", description: "Turn ideas into working prototypes with design challenges, maker sessions and student-led engineering projects.", committee: committee("Ryan Goh", "Nadia Aziz"), activities: [{ id: "eng-bridge", title: "Mini bridge design challenge", date: "14 Dec 2026", time: "13:00–16:00", venue: "Engineering Workshop" }], announcements: [{ id: "eng-team", title: "Calling all bridge builders", body: "Teams of three are welcome at our design challenge. First-year students and beginners are encouraged to join.", date: "1 Dec 2026", author: "Ryan Goh · Chairperson" }] },
  { id: "finance", name: "Finance Society", shortName: "Finance", category: "Business", faculty: "Business & Finance", members: 72, location: "Kestrel Bay Campus", description: "Explore financial literacy, investment case studies and career pathways with a friendly community of students.", committee: committee("Grace Chan", "Adam Low"), activities: [{ id: "fin-case", title: "Student investment case night", date: "15 Dec 2026", time: "17:00–19:00", venue: "Seminar Room A1" }], announcements: [{ id: "fin-welcome", title: "Case night registrations are open", body: "No investing experience is needed. Join us for a fictional company case study and a team presentation.", date: "2 Dec 2026", author: "Grace Chan · Chairperson" }] },
  { id: "design", name: "Graphic Design and Multimedia Society", shortName: "Design & Multimedia", category: "Creative", faculty: "Creative Arts", members: 98, location: "Kestrel Bay Campus", description: "Make things that tell a story. Share illustration, motion graphics and digital design through creative workshops and exhibitions.", committee: committee("Sophie Ng", "Isaac Teo"), activities: [{ id: "design-poster", title: "Campus poster jam", date: "16 Dec 2026", time: "15:00–17:00", venue: "Creative Studio D2" }], announcements: [{ id: "design-welcome", title: "Bring your ideas to the poster jam", body: "Sketchbooks and digital tools are both welcome. We will share our work in a small student exhibition.", date: "30 Nov 2026", author: "Sophie Ng · Chairperson" }] },
];
export type ClubMessage = { id: string; clubId: string; author: string; role: string; text: string; date: string };
export type ClubsState = { joined: string[]; registrations: string[]; messages: ClubMessage[] };
export const CLUB_STORAGE = "kestrel-clubs-v1";
export const INITIAL_CLUBS_STATE: ClubsState = {
  joined: ["mbot"], registrations: [],
  messages: CLUBS.map((club) => ({ id: `${club.id}-hello`, clubId: club.id, author: club.committee[0]?.name ?? "Club Committee", role: "Chairperson", text: `Welcome to ${club.name}! Say hello and share your ideas for our next activity.`, date: "2026-12-02T06:00:00Z" })),
};
export function membership(state: ClubsState, clubId: string, join: boolean): ClubsState {
  if (!CLUBS.some((club) => club.id === clubId)) return state;
  return { ...state, joined: join ? [...new Set([...state.joined, clubId])] : state.joined.filter((id) => id !== clubId), registrations: join ? state.registrations : state.registrations.filter((id) => !CLUBS.find((club) => club.id === clubId)?.activities.some((a) => a.id === id)) };
}
export function registerActivity(state: ClubsState, clubId: string, activityId: string): ClubsState {
  if (!state.joined.includes(clubId) || !CLUBS.find((club) => club.id === clubId)?.activities.some((a) => a.id === activityId)) return state;
  return { ...state, registrations: state.registrations.includes(activityId) ? state.registrations.filter((id) => id !== activityId) : [...state.registrations, activityId] };
}
export function postMessage(state: ClubsState, clubId: string, text: string, id: string, date: string): ClubsState {
  if (!state.joined.includes(clubId) || !text.trim() || !CLUBS.some((c) => c.id === clubId)) return state;
  return { ...state, messages: [...state.messages, { id, clubId, author: "Zi Jing Chew", role: clubId === "mbot" ? "Auditor" : "Member", text: text.trim(), date }] };
}