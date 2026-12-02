import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CourseworkPage } from "@/portal/CourseworkPage";

// jsdom has no IndexedDB, so files go to a map instead; the page needs no router for these checks.
const saved = new Map<string, Blob>();
vi.mock("@/portal/submissionFiles", () => ({
  saveFile: async (id: string, file: Blob) => { saved.set(id, file); },
  loadFile: async (id: string) => saved.get(id),
  clearFiles: async () => { saved.clear(); },
}));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a> }));

// UECS2194 "Web application project" (as4) is due 2026-12-03T23:59:59.
const page = (now?: string) => render(<CourseworkPage courseId="cs2120" tab="Assignments" now={now} onSelect={() => {}} />);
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
    expect(saved.get("as4")).toBeInstanceOf(Blob);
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
    expect(saved.has("as4")).toBe(false);
    expect(screen.queryByText("Submitted")).toBeNull();
  });
});
