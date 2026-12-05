import { createFileRoute } from "@tanstack/react-router";
import { EmailPage } from "@/portal/EmailPage";

export const Route = createFileRoute("/_authenticated/email")({
  head: () => ({ meta: [
    { title: "Student Email — My Kestrel" },
    { name: "description", content: "Your simulated student mailbox at My Kestrel." },
    { property: "og:title", content: "Student Email — My Kestrel" },
    { property: "og:description", content: "Your simulated student mailbox at My Kestrel." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: EmailPage,
});