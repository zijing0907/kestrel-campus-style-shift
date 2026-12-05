import { createFileRoute } from "@tanstack/react-router";
import { TimetablePage } from "@/portal/TimetablePage";
export const Route = createFileRoute("/_authenticated/timetable")({
  head: () => ({
    meta: [
      { title: "Timetable & Attendance — My Kestrel" },
      {
        name: "description",
        content:
          "Your weekly classes, venues, and 14-week attendance tracker with the UTAR 80% minimum.",
      },
      { property: "og:title", content: "Timetable & Attendance — My Kestrel" },
      {
        property: "og:description",
        content: "Weekly classes and private attendance tracking for your five courses.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TimetablePage,
});
