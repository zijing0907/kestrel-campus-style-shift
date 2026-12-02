import { describe, expect, it } from "vitest";
import { filterMail, makeMail, SAMPLE_MAIL, STUDENT_EMAIL } from "../portal/email";

describe("simulated student email", () => {
  it("places composed email in local sent mail with the selected student address", () => {
    const mail = makeMail({ to: "alex@example.com", subject: "Project", body: "Ready to review" }, "sent", "new", "2026-12-02T08:00:00Z");
    expect(mail.from).toBe("zijing0907@1utar.my");
    expect(mail.folder).toBe("sent");
    expect(filterMail([...SAMPLE_MAIL, mail], "sent", "Ready to review")).toEqual([mail]);
  });
  it("rejects incomplete messages before simulated sending", () => {
    expect(() => makeMail({ to: "invalid", subject: "Hi", body: "Hello" }, "sent", "new", "today")).toThrow();
    expect(() => makeMail({ to: STUDENT_EMAIL, subject: "", body: "Hello" }, "sent", "new", "today")).toThrow();
    expect(() => makeMail({ to: STUDENT_EMAIL, subject: "Hi", body: " " }, "sent", "new", "today")).toThrow();
  });
  it("keeps incomplete drafts and hides trashed mail from starred", () => {
    const draft = makeMail({ to: "", subject: "", body: "Work in progress" }, "drafts", "draft", "2026-12-02T08:00:00Z");
    expect(filterMail([draft], "drafts")).toEqual([draft]);
    expect(filterMail([{ ...draft, starred: true, folder: "trash" }], "starred")).toEqual([]);
  });
});