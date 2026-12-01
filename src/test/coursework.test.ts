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
