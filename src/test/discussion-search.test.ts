import { describe, expect, it } from "vitest";
import { INITIAL_CLUBS_STATE as FRESH_STATE, membership, moderateMessage, postMessage, withMember } from "../portal/clubs";
import { accessibleSearchMessages, discussionSearchSchema, rankDiscussions, searchCandidates } from "../portal/discussionSearch";

const INITIAL_CLUBS_STATE = withMember(FRESH_STATE, { id: "user-chew", name: "Chew Zi Jing", studentId: "24UEB01176" });

describe("AI discussion search", () => {
  it("includes only joined clubs and accessible committee channels", () => {
    const joined = membership(INITIAL_CLUBS_STATE, "finance", true);
    const messages = searchCandidates(joined);
    const ids = messages.map((m) => m.id);
    expect(ids).toEqual(expect.arrayContaining(["finance-hello", "finance-chat-1", "mbot-committee-hello", "mbot-committee-1", "mbot-hello", "mbot-chat-1"]));
    expect(messages.every((m) => m.clubId === "finance" ? m.channel === "members" : m.clubId === "mbot")).toBe(true);
    const financeOnly = accessibleSearchMessages(["finance"], messages, "24UEB01176");
    expect(financeOnly.length).toBeGreaterThan(1);
    expect(financeOnly.every((m) => m.clubId === "finance" && m.channel === "members")).toBe(true);
    // Committee channels are released only to the Student ID that holds a committee seat.
    expect(accessibleSearchMessages(["mbot"], messages, "24UEB01176").some((m) => m.channel === "committee")).toBe(true);
    expect(accessibleSearchMessages(["mbot"], messages, "25UEB00412").some((m) => m.channel === "committee")).toBe(false);
    expect(accessibleSearchMessages(["mbot"], messages, null).some((m) => m.channel === "committee")).toBe(false);
  });
  it("excludes removed messages and revokes search access after leaving", () => {
    const removed = moderateMessage(INITIAL_CLUBS_STATE, "mbot", "mbot-hello", "remove", "today");
    expect(searchCandidates(removed).map((m) => m.id)).not.toContain("mbot-hello");
    expect(searchCandidates(removed).map((m) => m.id)).toContain("mbot-committee-hello");
    expect(searchCandidates(membership(removed, "mbot", false))).toEqual([]);
  });
  it("ranks discussions by vector meaning rather than word overlap", () => {
    const messages = searchCandidates(postMessage(INITIAL_CLUBS_STATE, "mbot", "robotics", "robot", "today"));
    const ranked = rankDiscussions(messages, [1, 0], messages.map((m) => m.id === "robot" ? [1, 0] : [0, 1]));
    expect(ranked.map((m) => m.id)).toEqual(["robot"]);
    expect(ranked[0]?.score).toBe(1);
  });
  it("bounds search input and rejects blank descriptions before model calls", () => {
    expect(discussionSearchSchema.safeParse({ query: " ", joined: ["mbot"], messages: [] }).success).toBe(false);
    expect(discussionSearchSchema.safeParse({ query: "a".repeat(501), joined: [], messages: [] }).success).toBe(false);
    expect(discussionSearchSchema.safeParse({ query: "budget", joined: ["mbot"], messages: searchCandidates(INITIAL_CLUBS_STATE) }).success).toBe(true);
  });
  it("omits weak matches instead of filling results with unrelated discussions", () => {
    const messages = searchCandidates(INITIAL_CLUBS_STATE);
    expect(rankDiscussions(messages, [1, 0], messages.map((_, i) => i === 0 ? [1, 0] : [0.5, Math.sqrt(0.75)])).map((m) => m.id)).toEqual([messages[0]?.id]);
    expect(rankDiscussions(messages, [1, 0], messages.map(() => [0, 1]))).toEqual([]);
  });
});