import { describe, expect, it } from "vitest";
import { destinationAfterSignIn, safeReturnPath } from "@/lib/return-url";

const ORIGIN = "https://campus.kestrel.edu.my";

describe("return link after sign-in", () => {
  it("returns to the page the visitor came from", () => {
    expect(safeReturnPath("/library", ORIGIN)).toBe("/library");
    expect(safeReturnPath("/club/mbot?tab=Group%20chat#msg-1", ORIGIN)).toBe("/club/mbot?tab=Group%20chat#msg-1");
  });
  it("allows colons in the query string", () => {
    expect(safeReturnPath("/coursework?now=2026-12-10T09:00", ORIGIN)).toBe("/coursework?now=2026-12-10T09:00");
    expect(safeReturnPath("/coursework?course=cs2120&tab=Assignments&now=2026-12-10T09:00", ORIGIN)).toBe(
      "/coursework?course=cs2120&tab=Assignments&now=2026-12-10T09:00",
    );
    expect(safeReturnPath("/?now=10:45", ORIGIN)).toBe("/?now=10:45");
  });
  it("refuses other origins and paths that do not start with a single slash", () => {
    for (const bad of [
      "https://evil.example/library",
      "//evil.example/library",
      "/\\evil.example/library",
      "\\\\evil.example",
      "javascript:alert(1)",
      "library",
      "",
      "https://campus.kestrel.edu.my/library",
    ]) expect(safeReturnPath(bad, ORIGIN)).toBeNull();
    expect(safeReturnPath(undefined, ORIGIN)).toBeNull();
    expect(safeReturnPath(42, ORIGIN)).toBeNull();
  });
  it("never returns to the sign-in or password reset pages", () => {
    expect(safeReturnPath("/auth", ORIGIN)).toBeNull();
    expect(safeReturnPath("/auth?redirect=/library", ORIGIN)).toBeNull();
    expect(safeReturnPath("/reset-password", ORIGIN)).toBeNull();
  });
  it("falls back to the dashboard", () => {
    expect(destinationAfterSignIn(undefined, ORIGIN)).toBe("/");
    expect(destinationAfterSignIn("https://evil.example", ORIGIN)).toBe("/");
    expect(destinationAfterSignIn("/study-rooms", ORIGIN)).toBe("/study-rooms");
  });
});
