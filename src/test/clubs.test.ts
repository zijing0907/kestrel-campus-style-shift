import { describe, expect, it } from "vitest";
import { CLUBS, INITIAL_CLUBS_STATE, canModerate, channelLocked, membership, moderateMessage, postMessage, registerActivity, toggleChannelLock, visibleMessages } from "../portal/clubs";

describe("club simulation", () => {
  it("includes the four agreed example societies and important committee positions", () => {
    expect(CLUBS.map((c) => c.name)).toEqual(["MBOT Student Chapter", "Engineering Society", "Finance Society", "Graphic Design and Multimedia Society"]);
    for (const club of CLUBS) expect(club.committee.map((m) => m.position)).toEqual(["Chairperson", "Vice Chairperson", "Secretary", "Treasurer", "Committee Member", "Auditor"]);
  });
  it("joins once and removes event registrations when leaving", () => {
    const joined = membership(membership(INITIAL_CLUBS_STATE, "engineering", true), "engineering", true);
    expect(joined.joined.filter((id) => id === "engineering")).toHaveLength(1);
    const registered = registerActivity(joined, "engineering", "eng-bridge");
    expect(registered.registrations).toContain("eng-bridge");
    const left = membership(registered, "engineering", false);
    expect(left.joined).not.toContain("engineering");
    expect(left.registrations).not.toContain("eng-bridge");
  });
  it("only allows simulated members to register for activities", () => {
    expect(registerActivity(INITIAL_CLUBS_STATE, "finance", "fin-case")).toBe(INITIAL_CLUBS_STATE);
    expect(registerActivity(INITIAL_CLUBS_STATE, "mbot", "fin-case")).toBe(INITIAL_CLUBS_STATE);
  });
  it("posts member messages only to the selected club and ignores blank messages", () => {
    const posted = postMessage(INITIAL_CLUBS_STATE, "mbot", " Hello team! ", "new", "2026-12-02T08:00:00Z");
    expect(posted.messages.at(-1)).toMatchObject({ clubId: "mbot", text: "Hello team!", author: "Zi Jing Chew", role: "Auditor" });
    expect(postMessage(INITIAL_CLUBS_STATE, "finance", "Hello", "new", "today")).toBe(INITIAL_CLUBS_STATE);
    expect(postMessage(INITIAL_CLUBS_STATE, "mbot", " ", "new", "today")).toBe(INITIAL_CLUBS_STATE);
  });
  it("allows the MBOT auditor to read and post committee discussions separately from member chat", () => {
    const posted = postMessage(INITIAL_CLUBS_STATE, "mbot", "Budget approved", "private", "2026-12-02T08:00:00Z", "committee");
    expect(visibleMessages(posted, "mbot", "committee").at(-1)).toMatchObject({ id: "private", channel: "committee", role: "Auditor" });
    expect(visibleMessages(posted, "mbot", "members").some((m) => m.id === "private")).toBe(false);
  });
  it("denies ordinary members committee discussion access and posting", () => {
    const joined = membership(INITIAL_CLUBS_STATE, "finance", true);
    expect(visibleMessages(joined, "finance", "committee")).toEqual([]);
    expect(postMessage(joined, "finance", "Private", "denied", "today", "committee")).toBe(joined);
    expect(postMessage(joined, "finance", "Hello members", "public", "today").messages.at(-1)?.text).toBe("Hello members");
  });
  it("revokes committee access and moderation when the committee member leaves", () => {
    const left = membership(INITIAL_CLUBS_STATE, "mbot", false);
    expect(canModerate(left, "mbot")).toBe(false);
    expect(visibleMessages(left, "mbot", "committee")).toEqual([]);
    expect(postMessage(left, "mbot", "Private", "denied", "today", "committee")).toBe(left);
  });
  it("allows committee members to pin and unpin messages", () => {
    const pinned = moderateMessage(INITIAL_CLUBS_STATE, "mbot", "mbot-hello", "pin", "today");
    expect(pinned.messages.find((m) => m.id === "mbot-hello")?.pinned).toBe(true);
    expect(moderateMessage(pinned, "mbot", "mbot-hello", "pin", "today").messages.find((m) => m.id === "mbot-hello")?.pinned).toBe(false);
  });
  it("removes message contents and preserves a moderation record", () => {
    const removed = moderateMessage(INITIAL_CLUBS_STATE, "mbot", "mbot-hello", "remove", "2026-12-02T08:00:00Z");
    expect(removed.messages.find((m) => m.id === "mbot-hello")).toMatchObject({ text: "", pinned: false, removed: { by: "Zi Jing Chew", date: "2026-12-02T08:00:00Z" } });
    expect(moderateMessage(removed, "mbot", "mbot-hello", "pin", "today")).toBe(removed);
  });
  it("denies ordinary member moderation and cross-club message removal", () => {
    const joined = membership(INITIAL_CLUBS_STATE, "finance", true);
    expect(moderateMessage(joined, "finance", "finance-hello", "pin", "today")).toBe(joined);
    expect(moderateMessage(joined, "finance", "finance-hello", "remove", "today")).toBe(joined);
    expect(toggleChannelLock(joined, "finance", "members")).toBe(joined);
    expect(moderateMessage(joined, "mbot", "finance-hello", "remove", "today")).toBe(joined);
  });
  it("locks each chat separately, blocks posting for everyone and resumes after unlocking", () => {
    for (const channel of ["members", "committee"] as const) {
      const locked = toggleChannelLock(INITIAL_CLUBS_STATE, "mbot", channel);
      expect(channelLocked(locked, "mbot", channel)).toBe(true);
      expect(channelLocked(locked, "mbot", channel === "members" ? "committee" : "members")).toBe(false);
      expect(postMessage(locked, "mbot", "Paused", "blocked", "today", channel)).toBe(locked);
      expect(visibleMessages(locked, "mbot", channel).length).toBeGreaterThan(0);
      const unlocked = toggleChannelLock(locked, "mbot", channel);
      expect(postMessage(unlocked, "mbot", "Resumed", "allowed", "today", channel).messages.at(-1)?.text).toBe("Resumed");
    }
  });
});