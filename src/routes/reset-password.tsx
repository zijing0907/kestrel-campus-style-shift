import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/library/ResetPasswordPage";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Kestrel Campus" },
      { name: "description", content: "Choose a new password for your Kestrel Campus account." },
      { property: "og:title", content: "Reset password — Kestrel Campus" },
      {
        property: "og:description",
        content: "Choose a new password for your Kestrel Campus account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});
