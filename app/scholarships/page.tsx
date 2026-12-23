import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import CatalogBrowser from "@/components/merit/CatalogBrowser";
import BrowseLoader from "@/components/merit/BrowseLoader";
import { browseIndex, filterRows, sortResults, PAGE_SIZE } from "@/lib/merit/browse-results";
import { browseListings, revision } from "@/lib/merit/browse-data";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import { SCHOLARSHIP_TOPICS } from "@/lib/merit/topics";
import { parseSearch } from "@/lib/merit/search";
import { ArrowUpRight } from "lucide-react";
import { PRIORITY_PATH } from "@/lib/merit/priority-path";

export const metadata = pageMetadata(
  "/scholarships",
  "Browse merit scholarships and competitions | Meritously",
  "Search college merit programs, national scholarships and competitions. Filter by deadline and eligibility, then compare requirements and estimated application time.",
);

const topics = SCHOLARSHIP_TOPICS.map(({ slug, title }) => ({ slug, title }));

const index = browseIndex(browseListings);

const schema = {
  "@context": "https://schema.org", "@type": "CollectionPage",
  name: "Merit scholarships", url: SITE_URL + "/scholarships",
  description: metadata.description, isAccessibleForFree: true, inLanguage: "en-US",
  isPartOf: { "@id": SITE_URL + "/#website" },
  breadcrumb: {
    "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Scholarships", item: SITE_URL + "/scholarships" },
    ],
  },
};

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const initial = parseSearch(params, topics);
  const today = new Date().toISOString().slice(0, 10);
  const results = sortResults(filterRows(browseListings,index,initial,today),today,initial.sort);

  return (
    <div className="m-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      <SiteHeader />
      <main className="m-main">
        <div className="m-wrap">
          <header className="m-search-head">
            <div>
              <h1 className="m-h2">Merit scholarships</h1>
              <p className="m-lede">
                Search {browseListings.length.toLocaleString("en-US")} awards and compare up to three side by side.
              </p>
            </div>
            <nav className="m-discovery-links" aria-label="More ways to browse">
              <Link href="/scholarships/by-state">By state <ArrowUpRight size={15} aria-hidden /></Link>
              <Link href="/scholarships/providers" prefetch={false}>By provider <ArrowUpRight size={15} aria-hidden /></Link>
              <Link href={PRIORITY_PATH} prefetch={false}>Prioritize all awards <ArrowUpRight size={15} aria-hidden /></Link>
            </nav>
          </header>
          {params.render === "full" ?
            <CatalogBrowser key={JSON.stringify(initial)} topics={topics} listings={browseListings} initial={initial} todayUTC={today} /> :
            <BrowseLoader key={revision + JSON.stringify(initial)} topics={topics} initial={initial} todayUTC={today}
              count={results.length} total={browseListings.length} revision={revision} preview={results.slice(0,PAGE_SIZE)} />}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
