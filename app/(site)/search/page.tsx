import { Suspense } from "react";
import { SearchView } from "@/features/catalog/components/search-view";
import { Heading, Section } from "@/components/site/section";

// Result pages repeat other pages, so they stay out of search engines but their links are followed.
export const metadata = { title: "Search", robots: { index: false, follow: true } };

export default function SearchPage() {
  return (
    <Section className="min-h-[60vh]">
      <Heading as="h1" label="Search" title="What are you looking for?" />
      <Suspense><SearchView /></Suspense>
    </Section>
  );
}
