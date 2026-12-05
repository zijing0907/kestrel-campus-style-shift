import { describe, expect, it } from "vitest";
import { filterMail, makeMail, sampleMail } from "../portal/email";

const OWNER = { name: "Chew Zi Jing", email: "chew.zijing@kestrel.edu.my", greeting: "Zi Jing" };
const SAMPLE_MAIL = sampleMail(OWNER);

describe("simulated student email", () => {
  it("places composed email in local sent mail from the signed-in person's address", () => {
    const mail = makeMail({ to: "alex@example.com", subject: "Project", body: "Ready to review" }, "sent", "new", "2026-12-02T08:00:00Z", OWNER);
    expect(mail.from).toBe("chew.zijing@kestrel.edu.my");
    expect(mail.sender).toBe("Chew Zi Jing");
    expect(mail.folder).toBe("sent");
    expect(filterMail([...SAMPLE_MAIL, mail], "sent", "Ready to review")).toEqual([mail]);
  });
  it("addresses fresh sample mail to whoever is signed in", () => {
    const other = sampleMail({ name: "Nur Aisyah Rahman", email: "aisyah.rahman@kestrel.edu.my", greeting: "Aisyah Rahman" });
    expect(other.filter((m) => m.folder === "inbox").every((m) => m.to === "aisyah.rahman@kestrel.edu.my")).toBe(true);
    expect(other.find((m) => m.id === "welcome")?.body).toMatch(/^Hello Aisyah Rahman,/);
    expect(JSON.stringify(other)).not.toContain("Zi Jing");
  });
  it("rejects incomplete messages before simulated sending", () => {
    expect(() => makeMail({ to: "invalid", subject: "Hi", body: "Hello" }, "sent", "new", "today", OWNER)).toThrow();
    expect(() => makeMail({ to: OWNER.email, subject: "", body: "Hello" }, "sent", "new", "today", OWNER)).toThrow();
    expect(() => makeMail({ to: OWNER.email, subject: "Hi", body: " " }, "sent", "new", "today", OWNER)).toThrow();
  });
  it("keeps incomplete drafts and hides trashed mail from starred", () => {
    const draft = makeMail({ to: "", subject: "", body: "Work in progress" }, "drafts", "draft", "2026-12-02T08:00:00Z", OWNER);
    expect(filterMail([draft], "drafts")).toEqual([draft]);
    expect(filterMail([{ ...draft, starred: true, folder: "trash" }], "starred")).toEqual([]);
  });
});
