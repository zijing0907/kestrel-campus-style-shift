import { createFileRoute } from "@tanstack/react-router";
import { ClubsPage } from "@/portal/ClubsPage";
export const Route = createFileRoute("/_authenticated/clubs")({
  head: () => ({ meta: [
    { title: "Clubs & Societies — My Kestrel" },
    { name: "description", content: "Explore student societies, activities and committee members at Kestrel Bay Campus." },
    { property: "og:title", content: "Clubs & Societies — My Kestrel" },
    { property: "og:description", content: "Explore student societies, activities and committee members at Kestrel Bay Campus." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: ClubsPage,
});