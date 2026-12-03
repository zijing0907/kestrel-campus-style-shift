import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/library/ResetPasswordPage";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset library password — My Kestrel" },
      { name: "description", content: "Choose a new password for your Kestrel library account." },
      { property: "og:title", content: "Reset library password — My Kestrel" },
      {
        property: "og:description",
        content: "Choose a new password for your Kestrel library account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});
