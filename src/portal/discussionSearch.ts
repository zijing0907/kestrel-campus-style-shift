import { z } from "zod";
import { canReadChannel, CLUBS, type ChatChannel, type ClubsState } from "./clubs";

export const searchMessageSchema = z.object({
  id: z.string().min(1).max(100), clubId: z.string().min(1).max(50),
  channel: z.enum(["members", "committee"]), text: z.string().trim().min(1).max(2000),
  author: z.string().max(100), date: z.string().max(50),
});
export const discussionSearchSchema = z.object({
  query: z.string().trim().min(3, "Describe a topic using at least 3 characters.").max(500),
  joined: z.array(z.string().max(50)).max(4),
  messages: z.array(searchMessageSchema).max(40),
}).refine((data) => data.messages.reduce((sum, m) => sum + m.text.length, 0) <= 32000, "Search contains too much text.");
export type SearchMessage = z.infer<typeof searchMessageSchema>;
export type DiscussionMatch = SearchMessage & { score: number };

// Fictional, browser-local membership; committee access follows the signed-in Student ID.
export function searchCandidates(state: ClubsState): SearchMessage[] {
  const candidates: SearchMessage[] = [];
  let characters = 0;
  const sorted = [...state.messages].sort((a, b) => b.date.localeCompare(a.date));
  for (const m of sorted) {
    const channel: ChatChannel = m.channel ?? "members";
    if (m.removed || !m.text.trim() || !canReadChannel(state, m.clubId, channel)) continue;
    const text = m.text.trim().slice(0, 2000);
    if (candidates.length >= 40 || characters + text.length > 32000) break;
    characters += text.length;
    candidates.push({ id: m.id, clubId: m.clubId, channel, text, author: m.author, date: m.date });
  }
  return candidates;
}
/** Keeps only messages the caller may read: joined clubs, and committee channels where their Student ID holds a seat. */
export function accessibleSearchMessages(joined: string[], messages: SearchMessage[], studentId: string | null): SearchMessage[] {
  const state: ClubsState = { me: { id: "caller", name: "", studentId }, joined, registrations: [], messages: [] };
  return messages.filter((m) => canReadChannel(state, m.clubId, m.channel));
}
export function discussionInput(message: SearchMessage): string {
  const club = CLUBS.find((c) => c.id === message.clubId);
  return `${club?.name ?? "Club"} · ${message.channel === "committee" ? "Committee discussion" : "Group chat"}\n${message.text}`;
}
export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) throw new Error("Invalid search vectors.");
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) throw new Error("Invalid search vectors.");
    dot += x * y; aa += x * x; bb += y * y;
  }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}
export function rankDiscussions(messages: SearchMessage[], query: number[], vectors: number[][]): DiscussionMatch[] {
  if (messages.length !== vectors.length) throw new Error("Incomplete search vectors.");
  const ranked = messages.map((m, i) => {
    const vector = vectors[i];
    if (!vector) throw new Error("Missing search vector.");
    return { ...m, score: cosineSimilarity(query, vector) };
  }).sort((a, b) => b.score - a.score);
  const strongest = ranked[0]?.score ?? 0;
  return ranked.filter((m) => m.score >= Math.max(0.35, strongest - 0.08)).slice(0, 6);
}