import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/portal/Dashboard";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "My Kestrel — Student Portal" },
      { name: "description", content: "Your day, balances, courses and campus apps at Kestrel Bay University." },
      { property: "og:title", content: "My Kestrel — Student Portal" },
      { property: "og:description", content: "Your day, balances, courses and campus apps at Kestrel Bay University." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
