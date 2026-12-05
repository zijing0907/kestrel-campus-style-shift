import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/library/AuthPage";

export const Route = createFileRoute("/auth")({
  // The page a signed-out visitor came from. It is only carried here; AuthPage checks it
  // against this site's origin before following it.
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const back = search["redirect"];
    return typeof back === "string" && back.length <= 2000 ? { redirect: back } : {};
  },
  head: () => ({
    meta: [
      { title: "Kestrel Campus sign in" },
      { name: "description", content: "Sign in once to the Kestrel Campus portal with your student or staff account." },
      { property: "og:title", content: "Kestrel Campus sign in" },
      {
        property: "og:description",
        content: "Sign in once to the Kestrel Campus portal with your student or staff account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthRoute,
});

function AuthRoute() {
  const { redirect } = Route.useSearch();
  return <AuthPage returnUrl={redirect} />;
}
