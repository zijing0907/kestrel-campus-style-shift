import { describe, expect, it } from "vitest";
import { COURSES } from "@/portal/mock";
import { ASSIGNMENTS, LECTURES } from "@/portal/assignments";
import { courseworkItems } from "@/portal/coursework";

const ITEMS = courseworkItems("Zi Jing");

describe("user-provided course catalogue", () => {
  it.each([
    ["UECS2033", "Software Project Management", 3],
    ["UECS2194", "Web Application Development", 4],
    ["UECS2344", "Software Design", 4],
    ["UECS2354", "Software Testing", 4],
    ["UECS2403", "Operating Systems", 3],
  ])("uses the supplied name and credits for %s", (code, title, credits) => {
    expect(COURSES.find((course) => course.code === code)).toMatchObject({ title, credits });
  });

  it("contains five courses totalling 18 credits", () => {
    expect(COURSES).toHaveLength(5);
    expect(COURSES.reduce((total, course) => total + course.credits, 0)).toBe(18);
  });

  it("keeps coursework connected to every course", () => {
    for (const course of COURSES) {
      expect(LECTURES.some((lecture) => lecture.course === course.id)).toBe(true);
      expect(ASSIGNMENTS.some((assignment) => assignment.course === course.id)).toBe(true);
    }
    expect(ITEMS.every((item) => COURSES.some((course) => course.code === item.course))).toBe(true);
  });
});