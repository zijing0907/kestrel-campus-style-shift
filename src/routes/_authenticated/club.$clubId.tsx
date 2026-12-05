import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { CLUBS } from "@/portal/clubs";
import { CLUB_IMAGES } from "@/portal/clubImages";
import { ClubDetailPage, CLUB_TABS } from "@/portal/ClubDetailPage";
export const Route = createFileRoute("/_authenticated/club/$clubId")({
  validateSearch: (search: Record<string, unknown>): { tab?: string; message?: string } => ({ ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}), ...(typeof search["message"] === "string" && search["message"].length <= 100 ? { message: search["message"] } : {}) }),
  loader: ({ params }) => { const club = CLUBS.find((c) => c.id === params.clubId); if (!club) throw notFound(); return club; },
  head: ({ loaderData }) => {
    const title = `${loaderData?.name ?? "Club unavailable"} — My Kestrel`;
    const description = loaderData?.description ?? "Explore student societies at Kestrel Bay Campus.";
    const image = loaderData ? CLUB_IMAGES[loaderData.id] : undefined;
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, ...(image?.startsWith("https://") ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : [])] };
  },
  component: ClubRoute,
  notFoundComponent: () => <main className="px-5 py-12"><h1 className="font-display text-3xl text-navy">Club not found</h1><Link to="/clubs" className="mt-4 inline-block text-brand underline">Back to clubs</Link></main>,
});
function ClubRoute() {
  const club = Route.useLoaderData();
  const { tab, message } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <ClubDetailPage key={club.id} club={club} tab={CLUB_TABS.find((t) => t === tab) ?? "Overview"} selectedMessage={message} onTab={(next) => navigate({ to: ".", search: { tab: next } })} />;
}