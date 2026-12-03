import { createFileRoute } from "@tanstack/react-router";
import { StudentLibraryPage } from "@/library/StudentLibraryPage";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({
    meta: [
      { title: "My Library — My Kestrel" },
      {
        name: "description",
        content:
          "Reserve books, track queues, renew loans and manage your Kestrel library account.",
      },
      { property: "og:title", content: "My Library — My Kestrel" },
      {
        property: "og:description",
        content:
          "Reserve books, track queues, renew loans and manage your Kestrel library account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudentLibraryPage,
});
