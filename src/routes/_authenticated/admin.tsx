import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/portal/AdminPage";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Accounts & roles — Kestrel Campus" },
      { name: "description", content: "Administrator tools for Kestrel Campus accounts, roles and student details." },
      { property: "og:title", content: "Accounts & roles — Kestrel Campus" },
      { property: "og:description", content: "Administrator tools for Kestrel Campus accounts, roles and student details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});
