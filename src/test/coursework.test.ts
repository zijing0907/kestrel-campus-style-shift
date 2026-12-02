import { describe, expect, it } from "vitest";
import { ITEMS, addReply, markRead, unreadCount } from "@/portal/coursework";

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
import { ASSIGNMENTS, whatIfGrade } from "@/portal/assignments";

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

describe("what-if grades", () => {
  it("combines graded and hypothetical marks by weight", () => {
    // cs2104: as1 graded 88 (10%), as2 open (20%)
    expect(whatIfGrade(ASSIGNMENTS, "cs2104", { as2: 70 })).toEqual({ average: 76, final: 76, counted: 30, total: 30 });
    expect(whatIfGrade(ASSIGNMENTS, "cs2104", {}).final).toBe(29);
  });
  it("ignores marks outside 0–100 and what-ifs on graded work", () => {
    expect(whatIfGrade(ASSIGNMENTS, "cs2104", { as1: 0, as2: 150 }).average).toBe(88);
  });
});
