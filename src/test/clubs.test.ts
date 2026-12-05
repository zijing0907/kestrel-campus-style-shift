import { describe, expect, it } from "vitest";
import { CLUBS, INITIAL_CLUBS_STATE as FRESH_STATE, SAMPLE_REPORTS, committeePosition, withMember, canModerate, canReport, channelLocked, hasReported, membership, moderateMessage, postMessage, registerActivity, reportMessage, reportsToReview, restoreClubsState, reviewReports, toggleChannelLock, visibleMessages } from "../portal/clubs";

// Chew Zi Jing signed in: the MBOT Auditor seat is linked to Student ID 24UEB01176.
const CHEW = { id: "user-chew", name: "Chew Zi Jing", studentId: "24UEB01176" };
const INITIAL_CLUBS_STATE = withMember(FRESH_STATE, CHEW);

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
    expect(posted.messages.at(-1)).toMatchObject({ clubId: "mbot", text: "Hello team!", author: "Chew Zi Jing", authorId: "user-chew", role: "Auditor" });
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
    expect(removed.messages.find((m) => m.id === "mbot-hello")).toMatchObject({ text: "", pinned: false, removed: { by: "Chew Zi Jing", date: "2026-12-02T08:00:00Z" } });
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

describe("club sample conversations", () => {
  it("gives every club a sample conversation with unique message ids", () => {
    const ids = INITIAL_CLUBS_STATE.messages.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const club of CLUBS) expect(INITIAL_CLUBS_STATE.messages.filter((m) => m.clubId === club.id && (m.channel ?? "members") === "members").length).toBeGreaterThanOrEqual(5);
  });
  it("shows messages in time order even when they were saved out of order", () => {
    const posted = postMessage(INITIAL_CLUBS_STATE, "mbot", "Early", "early", "2026-12-01T00:00:00Z");
    const dates = visibleMessages(posted, "mbot", "members").map((m) => m.date);
    expect(dates).toEqual([...dates].sort());
    expect(visibleMessages(posted, "mbot", "members")[0]?.id).toBe("early");
  });
  it("adds new sample messages and reports to older saved activity without losing it", () => {
    const older = { joined: ["mbot", "finance"], registrations: ["mbot-robot"], lockedChannels: ["mbot:members"], messages: [{ id: "mbot-hello", clubId: "mbot", author: "Alex Tan", role: "Chairperson", text: "Welcome", date: "2026-12-02T06:00:00Z" }, { id: "mine", clubId: "mbot", author: "Zi Jing Chew", role: "Auditor", text: "Hi", date: "2026-12-02T09:00:00Z" }] };
    const restored = restoreClubsState(older);
    expect(restored?.joined).toEqual(["mbot", "finance"]);
    expect(restored?.lockedChannels).toEqual(["mbot:members"]);
    expect(restored?.messages.filter((m) => m.id === "mbot-hello")).toHaveLength(1);
    expect(restored?.messages.find((m) => m.id === "mbot-hello")?.text).toBe("Welcome");
    expect(restored?.messages.some((m) => m.id === "mine")).toBe(true);
    expect(restored?.messages.some((m) => m.id === "finance-chat-1")).toBe(true);
    expect(restored?.reports?.map((r) => r.id)).toEqual(SAMPLE_REPORTS.map((r) => r.id));
  });
  it("rejects unrecognised saved activity and drops malformed reports", () => {
    expect(restoreClubsState(null)).toBeNull();
    expect(restoreClubsState({ joined: "mbot", registrations: [], messages: [] })).toBeNull();
    const restored = restoreClubsState({ joined: [], registrations: [], messages: [], reports: [{ id: "bad", reason: "Because" }] });
    expect(restored?.reports?.some((r) => r.id === "bad")).toBe(false);
  });
});

describe("reporting club messages", () => {
  const finance = membership(INITIAL_CLUBS_STATE, "finance", true);
  it("lets a member report someone else's message once with a reason", () => {
    const reported = reportMessage(finance, "finance", "finance-chat-3", "Spam or scams", "  Keeps posting links  ", "r1", "2026-12-02T08:00:00Z");
    expect(reported.reports?.at(-1)).toMatchObject({ id: "r1", clubId: "finance", messageId: "finance-chat-3", reporter: "Chew Zi Jing", reporterId: "user-chew", reason: "Spam or scams", details: "Keeps posting links", status: "open" });
    expect(hasReported(reported, "finance", "finance-chat-3")).toBe(true);
    expect(canReport(reported, "finance", "finance-chat-3")).toBe(false);
    expect(reportMessage(reported, "finance", "finance-chat-3", "Spam or scams", "", "r2", "today")).toBe(reported);
  });
  it("refuses unknown reasons, missing details for other reasons, own messages and clubs the student has not joined", () => {
    expect(reportMessage(finance, "finance", "finance-chat-3", "Boring", "", "r", "today")).toBe(finance);
    expect(reportMessage(finance, "finance", "finance-chat-3", "Something else", "   ", "r", "today")).toBe(finance);
    expect(reportMessage(finance, "finance", "finance-chat-3", "Something else", "Off-topic advertising", "r", "today").reports?.at(-1)?.details).toBe("Off-topic advertising");
    const mine = postMessage(finance, "finance", "Hello", "mine", "today");
    expect(reportMessage(mine, "finance", "mine", "Spam or scams", "", "r", "today")).toBe(mine);
    expect(reportMessage(INITIAL_CLUBS_STATE, "design", "design-chat-1", "Spam or scams", "", "r", "today")).toBe(INITIAL_CLUBS_STATE);
    expect(reportMessage(finance, "finance", "mbot-chat-1", "Spam or scams", "", "r", "today")).toBe(finance);
  });
  it("keeps report details within the limit", () => {
    const reported = reportMessage(finance, "finance", "finance-chat-3", "Something else", "x".repeat(900), "r", "today");
    expect(reported.reports?.at(-1)?.details).toHaveLength(500);
  });
  it("shows open reports to the committee only", () => {
    expect(reportsToReview(INITIAL_CLUBS_STATE, "mbot", "members").map((item) => item.message.id)).toEqual(["mbot-chat-5"]);
    expect(reportsToReview(INITIAL_CLUBS_STATE, "mbot", "committee")).toEqual([]);
    const reported = reportMessage(finance, "finance", "finance-chat-3", "Spam or scams", "", "r1", "today");
    expect(reportsToReview(reported, "finance", "members")).toEqual([]);
  });
  it("lets the committee remove a reported message and closes its reports", () => {
    const reviewed = reviewReports(INITIAL_CLUBS_STATE, "mbot", "mbot-chat-5", "remove", "2026-12-02T08:00:00Z");
    expect(reviewed.messages.find((m) => m.id === "mbot-chat-5")).toMatchObject({ text: "", removed: { by: "Chew Zi Jing" } });
    expect(reviewed.reports?.find((r) => r.messageId === "mbot-chat-5")).toMatchObject({ status: "removed", reviewedBy: "Chew Zi Jing", reviewedAt: "2026-12-02T08:00:00Z" });
    expect(reportsToReview(reviewed, "mbot", "members")).toEqual([]);
  });
  it("lets the committee keep a reported message", () => {
    const reviewed = reviewReports(INITIAL_CLUBS_STATE, "mbot", "mbot-chat-5", "dismiss", "today");
    expect(reviewed.messages.find((m) => m.id === "mbot-chat-5")?.removed).toBeUndefined();
    expect(reviewed.reports?.find((r) => r.messageId === "mbot-chat-5")?.status).toBe("dismissed");
    expect(reportsToReview(reviewed, "mbot", "members")).toEqual([]);
  });
  it("closes open reports when the committee removes a message directly", () => {
    const removed = moderateMessage(INITIAL_CLUBS_STATE, "mbot", "mbot-chat-5", "remove", "today");
    expect(removed.reports?.find((r) => r.messageId === "mbot-chat-5")?.status).toBe("removed");
    expect(moderateMessage(INITIAL_CLUBS_STATE, "mbot", "mbot-chat-5", "pin", "today").reports?.find((r) => r.messageId === "mbot-chat-5")?.status).toBe("open");
  });
  it("denies report review to ordinary members and to committee members who have left", () => {
    const reported = reportMessage(finance, "finance", "finance-chat-3", "Spam or scams", "", "r1", "today");
    expect(reviewReports(reported, "finance", "finance-chat-3", "remove", "today")).toBe(reported);
    const left = membership(INITIAL_CLUBS_STATE, "mbot", false);
    expect(reviewReports(left, "mbot", "mbot-chat-5", "dismiss", "today")).toBe(left);
  });
});

import { describe as d2, expect as e2, it as i2 } from "vitest";
import * as C from "@/portal/clubs";
d2("club schedule, committee posts and replies", () => {
  const base = C.withMember(C.INITIAL_CLUBS_STATE, { id: "user-chew", name: "Chew Zi Jing", studentId: "24UEB01176" });
  i2("registered activities show in My events and on that day's timeline", () => {
    const s = C.registerActivity(base, "mbot", "mbot-robot");
    e2(C.myEvents(s).map((e) => e.activity.id)).toEqual(["mbot-robot"]);
    e2(C.myEventsOn(s, "2026-12-12")).toMatchObject([{ start: "10:00", end: "12:00", place: "Innovation Lab, Block C" }]);
    e2(C.myEventsOn(s, "2026-12-13")).toEqual([]);
  });
  i2("spot count includes the student and full activities cannot be joined", () => {
    const a = C.clubActivities(base, "mbot").find((x) => x.id === "mbot-robot")!;
    e2(C.spotsTaken(base, a)).toBe(15);
    e2(C.spotsTaken(C.registerActivity(base, "mbot", "mbot-robot"), a)).toBe(16);
    let s = C.createActivity(base, "mbot", { title: "Tiny", day: "2026-12-20", start: "09:00", end: "10:00", venue: "Lab", capacity: 1 }, "t1");
    s = { ...s, createdActivities: s.createdActivities!.map((x) => ({ ...x, registered: 1 })) };
    e2(C.registerActivity(s, "mbot", "t1").registrations).not.toContain("t1");
  });
  i2("only committee members of a joined club can create activities and announcements", () => {
    const input = { title: "Hack night", day: "2026-12-20", start: "18:00", end: "21:00", venue: "Lab", capacity: 20 };
    e2(C.clubActivities(C.createActivity(base, "mbot", input, "x"), "mbot").some((a) => a.id === "x")).toBe(true);
    e2(C.createActivity(C.membership(base, "engineering", true), "engineering", input, "y").createdActivities ?? []).toEqual([]);
    e2(C.clubAnnouncements(C.postAnnouncement(base, "mbot", "Hi", "Body", "an", new Date()), "mbot")[0]?.author).toBe("Chew Zi Jing · Auditor");
    e2(C.postAnnouncement(C.membership(base, "finance", true), "finance", "Hi", "Body", "an", new Date()).createdAnnouncements ?? []).toEqual([]);
  });
  i2("replies keep a link to a message in the same channel", () => {
    const s = C.postMessage(base, "mbot", "Yes", "r1", "2026-12-02T08:00:00Z", "members", "mbot-chat-3");
    e2(s.messages.find((m) => m.id === "r1")?.replyTo).toBe("mbot-chat-3");
    const bad = C.postMessage(base, "mbot", "Yes", "r2", "2026-12-02T08:00:00Z", "members", "engineering-chat-1");
    e2(bad.messages.find((m) => m.id === "r2")?.replyTo).toBeUndefined();
  });
});


describe("club identity comes from the signed-in account", () => {
  const AISYAH = { id: "user-aisyah", name: "Nur Aisyah Rahman", studentId: "25UEB00412" };
  const other = withMember(FRESH_STATE, AISYAH);
  it("links the MBOT Auditor seat to Student ID 24UEB01176, not to a name", () => {
    expect(CLUBS.find((c) => c.id === "mbot")?.committee.find((m) => m.position === "Auditor")).toMatchObject({ studentId: "24UEB01176" });
    expect(committeePosition(INITIAL_CLUBS_STATE, "mbot")).toBe("Auditor");
    // Same name, different Student ID: no committee seat.
    expect(committeePosition(withMember(FRESH_STATE, { ...CHEW, id: "imposter", studentId: "26UEB00001" }), "mbot")).toBeUndefined();
    // Same Student ID after a name change: the seat stays.
    expect(committeePosition(withMember(FRESH_STATE, { ...CHEW, name: "Z. J. Chew" }), "mbot")).toBe("Auditor");
  });
  it("gives other students member access only", () => {
    expect(committeePosition(other, "mbot")).toBeUndefined();
    expect(canModerate(other, "mbot")).toBe(false);
    expect(visibleMessages(other, "mbot", "committee")).toEqual([]);
    expect(moderateMessage(other, "mbot", "mbot-hello", "remove", "today")).toBe(other);
    expect(postMessage(other, "mbot", "Hello", "a1", "2026-12-02T08:00:00Z").messages.at(-1)).toMatchObject({ author: "Nur Aisyah Rahman", authorId: "user-aisyah", role: "Member" });
  });
  it("does nothing when nobody is signed in", () => {
    expect(postMessage(FRESH_STATE, "mbot", "Hello", "x", "today")).toBe(FRESH_STATE);
    expect(canModerate(FRESH_STATE, "mbot")).toBe(false);
  });
  it("treats a person's own messages as theirs, including the legacy owner's earlier posts", () => {
    const posted = postMessage(other, "mbot", "Mine", "a2", "2026-12-02T08:00:00Z");
    expect(canReport(posted, "mbot", "a2")).toBe(false);
    expect(canReport(withMember(posted, CHEW), "mbot", "a2")).toBe(true);
    const legacy = { ...INITIAL_CLUBS_STATE, messages: [...INITIAL_CLUBS_STATE.messages, { id: "old", clubId: "mbot", author: "Zi Jing Chew", role: "Auditor", text: "Saved before accounts", date: "2026-12-01T00:00:00Z" }] };
    expect(canReport(legacy, "mbot", "old")).toBe(false);
    expect(canReport(withMember(legacy, AISYAH), "mbot", "old")).toBe(true);
  });
});
