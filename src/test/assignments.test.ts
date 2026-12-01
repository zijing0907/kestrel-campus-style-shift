import { describe, expect, it } from "vitest";
import { ASSIGNMENTS, courseAverage, submit } from "@/portal/assignments";

describe("assignments", () => {
  it("submitting marks an open assignment submitted", () => {
    expect(submit(ASSIGNMENTS, "as2").find((a) => a.id === "as2")?.status).toBe("submitted");
  });
  it("submitting a graded one changes nothing", () => {
    expect(submit(ASSIGNMENTS, "as1").find((a) => a.id === "as1")?.status).toBe("graded");
  });
  it("average uses graded work only", () => {
    expect(courseAverage(ASSIGNMENTS, "cs2104")).toBe(88);
    expect(courseAverage(ASSIGNMENTS, "cs2200")).toBeNull();
  });
});
