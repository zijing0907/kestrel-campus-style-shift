import { createFileRoute } from "@tanstack/react-router";
import { StudyRoomsPage } from "@/portal/StudyRoomsPage";

export const Route = createFileRoute("/_authenticated/study-rooms")({
  head: () => ({
    meta: [
      { title: "Study Rooms — My Kestrel" },
      {
        name: "description",
        content:
          "Book Mary Tan Library group discussion rooms (3–8 pax) and individual quiet pods for 1-hour or 1.5-hour study slots.",
      },
      { property: "og:title", content: "Study Rooms — My Kestrel" },
      {
        property: "og:description",
        content: "Browse library study rooms, validate partner student IDs, and manage your bookings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudyRoomsPage,
});