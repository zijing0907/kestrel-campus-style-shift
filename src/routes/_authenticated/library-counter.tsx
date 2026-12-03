import { createFileRoute } from "@tanstack/react-router";
import { StaffCounterPage } from "@/library/StaffCounterPage";

export const Route = createFileRoute("/_authenticated/library-counter")({
  head: () => ({
    meta: [
      { title: "Library Counter — My Kestrel" },
      {
        name: "description",
        content:
          "Staff tools for Kestrel library loans, returns, holds, copies and student records.",
      },
      { property: "og:title", content: "Library Counter — My Kestrel" },
      {
        property: "og:description",
        content:
          "Staff tools for Kestrel library loans, returns, holds, copies and student records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StaffCounterPage,
});
