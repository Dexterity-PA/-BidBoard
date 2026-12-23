import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import CatalogBrowser from "@/components/merit/CatalogBrowser";
import { LISTINGS, awardTier, coverageHint } from "@/lib/merit/catalog";
import { pageMetadata } from "@/lib/merit/seo";
import { SCHOLARSHIP_TOPICS } from "@/lib/merit/topics";
import { parseSearch } from "@/lib/merit/search";

export const metadata = pageMetadata(
  "/scholarships",
  "Browse merit scholarships and competitions | Meritously",
  "Search college merit programs, national scholarships and competitions. Filter by deadline, how you apply and who is eligible.",
);

const topics = SCHOLARSHIP_TOPICS.map(({ slug, title }) => ({ slug, title }));

// Only the comparison view needs an official URL. Keep the source list, notes
// and verification ledger on the server, including the rules for award size.
const browseListings = LISTINGS.map((listing) => ({
  ...listing, notes: "", sources: listing.sources.slice(0, 1),
  topics: SCHOLARSHIP_TOPICS.filter((topic) => topic.includes(listing)).map((topic) => topic.slug),
  tier: awardTier(listing), hint: coverageHint(listing),
}));

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const initial = parseSearch(await searchParams, topics);

  return (
    <div className="m-page">
      <SiteHeader />
      <main className="m-main">
        <div className="m-wrap">
          <div className="m-browse-head">
            <h1 className="m-h2">Merit scholarships</h1>
            <p className="m-lede">
              Search {LISTINGS.length.toLocaleString("en-US")} awards by college, topic or deadline. Compare up to three side by side.
            </p>
            <nav className="m-discovery-links" aria-label="More ways to browse">
              <Link href="/scholarships/by-state">By state</Link>
              <Link href="/scholarships/calendar">Calendar</Link>
              <Link href="/scholarships/offer-calculator">Offer calculator</Link>
              <Link href="/scholarships/directory">Full directory</Link>
            </nav>
          </div>
          <CatalogBrowser key={JSON.stringify(initial)} topics={topics} listings={browseListings} initial={initial} todayUTC={new Date().toISOString().slice(0, 10)} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
