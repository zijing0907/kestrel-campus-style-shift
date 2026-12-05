import { createFileRoute } from "@tanstack/react-router";
import { CourseworkPage } from "@/portal/CourseworkPage";

const TABS = ["Modules", "Assignments", "Grades"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/_authenticated/coursework")({
  validateSearch: (search: Record<string, unknown>): { course?: string; tab?: string; now?: string } => ({
    ...(typeof search["course"] === "string" ? { course: search["course"] } : {}),
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
    // Optional pinned clock for trying deadlines, e.g. ?now=2026-12-11T09:00
    ...(typeof search["now"] === "string" ? { now: search["now"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Coursework — My Kestrel" },
      { name: "description", content: "Modules, assignments and grades for your Kestrel Bay courses." },
      { property: "og:title", content: "Coursework — My Kestrel" },
      { property: "og:description", content: "Modules, assignments and grades for your Kestrel Bay courses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CourseworkRoute,
});

function CourseworkRoute() {
  const { course, tab, now } = Route.useSearch();
  const navigate = Route.useNavigate();
  const t: Tab = TABS.find((x) => x === tab) ?? "Modules";
  return (
    <CourseworkPage
      courseId={course ?? "cs2104"}
      tab={t}
      now={now}
      onSelect={(c, nt) => navigate({ to: ".", search: (prev) => ({ ...prev, course: c, tab: nt }) })}
    />
  );
}
