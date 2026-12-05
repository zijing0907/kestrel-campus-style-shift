import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CourseworkPage } from "@/portal/CourseworkPage";
import { AccountProvider } from "@/hooks/use-account";
import type { Account } from "@/lib/account";

const ACCOUNT: Account = { userId: "user-chew", fullName: "Chew Zi Jing", email: "chew.zijing@kestrel.edu.my", studentId: "24UEB01176", staffId: null, programme: "BSc Computer Science", yearOfStudy: 2, createdAt: "2026-12-01T00:00:00Z", roles: ["student"] };

// jsdom has no IndexedDB, so files go to a map instead; the page needs no router for these checks.
const saved = new Map<string, Blob>();
vi.mock("@/portal/submissionFiles", () => ({
  saveFile: async (userId: string, id: string, file: Blob) => { saved.set(`${userId}:${id}`, file); },
  loadFile: async (userId: string, id: string) => saved.get(`${userId}:${id}`),
  clearFiles: async () => { saved.clear(); },
}));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a> }));

// UECS2194 "Web application project" (as4) is due 2026-12-03T23:59:59.
const page = (now?: string, account: Account = ACCOUNT) => render(<AccountProvider account={account}><CourseworkPage courseId="cs2120" tab="Assignments" now={now} onSelect={() => {}} /></AccountProvider>);
const row = () => screen.getByText("Web application project").closest("li") as HTMLElement;
const choose = (name: string, size = 5) =>
  fireEvent.change(row().querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [new File(["x".repeat(size)], name)] } });

beforeEach(() => { localStorage.clear(); saved.clear(); });
afterEach(() => { vi.useRealTimers(); });

describe("assignment upload", () => {
  it("submits a chosen file before the deadline and offers it back", async () => {
    page("2026-12-03T20:00");
    await screen.findByRole("button", { name: "Upload file for Web application project" });
    choose("app.zip");
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("app.zip")).toBeInTheDocument();
    expect(screen.getByText("Submitted")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Replace file for Web application project" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download" })).toBeInTheDocument();
    expect(saved.get("user-chew:as4")).toBeInstanceOf(Blob);
  });

  it("rejects a file type that isn't accepted", async () => {
    page("2026-12-03T20:00");
    await screen.findByRole("button", { name: "Upload file for Web application project" });
    choose("setup.exe");
    expect(screen.getByRole("alert")).toHaveTextContent("isn't accepted");
    expect(screen.queryByRole("button", { name: "Submit" })).toBeNull();
  });

  it("offers no upload once the deadline has passed", async () => {
    page("2026-12-04T00:00");
    expect(await screen.findByText("Not submitted")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Upload file/ })).toBeNull();
  });

  it("refuses a file staged before the deadline but sent after it", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 3, 23, 59, 0));
    page();
    await screen.findByRole("button", { name: "Upload file for Web application project" });
    choose("app.zip");

    vi.setSystemTime(new Date(2026, 11, 4, 0, 0, 5));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("deadline has passed");
    expect(saved.has("user-chew:as4")).toBe(false);
    expect(screen.queryByText("Submitted")).toBeNull();
  });

  it("keeps one student's submission out of another student's account on the same browser", async () => {
    const first = page("2026-12-03T20:00");
    await screen.findByRole("button", { name: "Upload file for Web application project" });
    choose("app.zip");
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(await screen.findByText("Submitted")).toBeInTheDocument();
    first.unmount();

    const other: Account = { ...ACCOUNT, userId: "user-aisyah", fullName: "Nur Aisyah Rahman", email: "aisyah.rahman@kestrel.edu.my", studentId: "25UEB00412" };
    const second = page("2026-12-03T20:00", other);
    expect(await screen.findByRole("button", { name: "Upload file for Web application project" })).toBeInTheDocument();
    expect(screen.queryByText("app.zip")).toBeNull();
    expect(screen.queryByText("Submitted")).toBeNull();
    second.unmount();

    page("2026-12-03T20:00");
    expect(await screen.findByText("app.zip")).toBeInTheDocument();
  });
});
