import { describe, expect, it } from "vitest";
import { CLUBS, INITIAL_CLUBS_STATE, membership, postMessage, registerActivity } from "../portal/clubs";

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
});