import { createFileRoute } from "@tanstack/react-router";
import { GpaCalculatorPage } from "@/portal/GpaCalculatorPage";

export const Route = createFileRoute("/_authenticated/gpa-calculator")({
  head: () => ({
    meta: [
      { title: "UTAR GPA & CGPA Calculator — My Kestrel" },
      {
        name: "description",
        content: "Calculate your Trimester GPA, Cumulative CGPA, and honours classification with the UTAR FEGT grading scale.",
      },
      { property: "og:title", content: "UTAR GPA & CGPA Calculator — My Kestrel" },
      {
        property: "og:description",
        content: "Calculate your Trimester GPA, Cumulative CGPA, and honours classification with the UTAR FEGT grading scale.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GpaCalculatorPage,
});