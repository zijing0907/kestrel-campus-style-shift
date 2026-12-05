import { describe, expect, it } from "vitest";
import { courseworkItems, addReply, markRead, unreadCount } from "@/portal/coursework";
import { givenName } from "@/lib/account";

// Samples as the signed-in student Chew Zi Jing sees them.
const ITEMS = courseworkItems(givenName("Chew Zi Jing"));

describe("coursework simulation", () => {
  it("counts unread per kind", () => {
    expect(unreadCount(ITEMS, "inbox")).toBe(2);
    expect(unreadCount(ITEMS, "discussions")).toBe(4);
  });
  it("opening a message lowers the badge", () => {
    expect(unreadCount(markRead(ITEMS, "m1"), "inbox")).toBe(1);
  });
  it("adds replies but ignores blank ones", () => {
    expect(addReply(ITEMS, "d2", "You", "Yes", "1 PM").find((i) => i.id === "d2")?.replies).toHaveLength(1);
    expect(addReply(ITEMS, "d2", "You", "  ", "1 PM")).toBe(ITEMS);
  });
});

import { startThread, threadProblem } from "@/portal/coursework";

describe("new discussions", () => {
  it("adds a thread that can be replied to", () => {
    const after = startThread(ITEMS, { course: "UECS2194", subject: "Lab 5?", body: "When is it out?" }, "You", "Just now", "t1");
    expect(after[0]).toMatchObject({ id: "t1", kind: "discussions", course: "UECS2194" });
    expect(addReply(after, "t1", "Aisha", "Friday", "1 PM").find((i) => i.id === "t1")?.replies).toHaveLength(1);
  });
  it("needs a course, subject and question", () => {
    expect(threadProblem({ course: "", subject: "a", body: "b" })).toMatch(/course/);
    expect(startThread(ITEMS, { course: "UECS2194", subject: " ", body: "b" }, "You", "now", "t2")).toBe(ITEMS);
  });
});

import { refreshSampleText } from "@/portal/coursework";

describe("coursework sample wording", () => {
  it("greets the signed-in student by their given name", () => {
    const firstName = givenName("Chew Zi Jing"); // Chew Zi Jing → Zi Jing
    expect(firstName).toBe("Zi Jing");
    expect(courseworkItems(givenName("Daniel Wong")).find((i) => i.id === "m1")?.body).toMatch(/^Hi Daniel,/);
    for (const item of ITEMS) {
      const greeting = /^(Hi|Hello|Dear) ([^,]+),/.exec(item.body);
      if (greeting) expect(greeting[2]).toBe(firstName);
    }
  });
  it("updates old saved wording but keeps read state, replies and the student's own threads", () => {
    const saved = startThread(
      addReply(markRead(ITEMS.map((i) => (i.id === "m1" ? { ...i, body: "Hi Priya, old text" } : i)), "m1"), "d2", "You", "Both", "1 PM"),
      { course: "UECS2194", subject: "Lab 5?", body: "When is it out?" }, "You", "Just now", "t1",
    );
    const restored = refreshSampleText(saved, ITEMS);
    const m1 = restored.find((i) => i.id === "m1");
    expect(m1?.body).toMatch(/^Hi Zi Jing,/);
    expect(m1?.unread).toBe(false);
    expect(restored.find((i) => i.id === "d2")?.replies).toHaveLength(1);
    expect(restored.find((i) => i.id === "t1")?.subject).toBe("Lab 5?");
  });
  it("falls back to the samples when saved data is not a list", () => {
    expect(refreshSampleText(null as unknown as typeof ITEMS, ITEMS)).toBe(ITEMS);
  });
});
