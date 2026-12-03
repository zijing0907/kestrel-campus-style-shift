import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/library/AuthPage";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Library sign in — My Kestrel" },
      { name: "description", content: "Sign in to your Kestrel library student or staff account." },
      { property: "og:title", content: "Library sign in — My Kestrel" },
      {
        property: "og:description",
        content: "Sign in to your Kestrel library student or staff account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});
