import type { Metadata } from "next";
import { getVerification, type MeritListing } from "./catalog";
import { getScholarshipTopic, TOPIC_BY_TYPE, topicPath } from "./topics";
import { deadlineLabel } from "./deadline-status";
import { SITE_DESCRIPTION, SITE_URL } from "./site";

export { SITE_URL };

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title, description, url: `${SITE_URL}${path}`, siteName: "Meritously", type: "website", locale: "en_US",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

function compact(value: string, limit: number) {
  if (limit < 2) return "";
  const text = value.replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1).replace(/\s+\S*$/, "")}…`;
}

/** Keep previews from advertising an old cycle or a figure whose caveat would be clipped. */
export function listingPreviewDate(listing: MeritListing): string {
  if (listing.status === "excluded") return "This program has ended.";
  if (!listing.deadlineDate || getVerification(listing)?.checks?.deadline === "unconfirmed") {
    return "Confirm current dates with the provider.";
  }
  return `${deadlineLabel(listing)} ${listing.deadlineDate}.`;
}

export function listingDescription(listing: MeritListing): string {
  const lead = `${listing.name}. ${listingPreviewDate(listing)}`;
  if (listing.status === "excluded") return lead;
  const checks = getVerification(listing)?.checks;
  if (checks?.value === "unconfirmed" && checks.eligibility === "unconfirmed") {
    return compact(`${listing.name}. Check current award terms, eligibility and application dates with ${listing.provider}.`, 300);
  }
  const value = checks?.value === "unconfirmed" ? "Confirm the award amount." : listing.value;
  const eligibility = checks?.eligibility === "unconfirmed"
    ? "Review eligibility on the official page."
    : `Who can apply? ${listing.eligibility}`;
  const budget = 297 - lead.length;
  const award = compact(value, Math.min(88, Math.floor(budget * 0.55)));
  const period = award && !/[.!?…]$/.test(award) ? "." : "";
  return `${lead} ${award}${period} ${compact(eligibility, budget - award.length)}`.trim();
}

/** Escape catalog text before embedding it in an HTML script element. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization", "@id": `${SITE_URL}/#organization`,
      name: "Meritously", url: SITE_URL, description: SITE_DESCRIPTION,
      logo: {
        "@type": "ImageObject", url: `${SITE_URL}/meritously-mark.png`, width: 512, height: 512,
      },
    },
    {
      "@type": "WebSite", "@id": `${SITE_URL}/#website`,
      name: "Meritously", url: SITE_URL, description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` }, inLanguage: "en-US",
    },
  ],
};

export function listingStructuredData(listing: MeritListing) {
  const url = `${SITE_URL}/scholarships/${listing.slug}`;
  const topic = getScholarshipTopic(TOPIC_BY_TYPE[listing.type])!;
  const evidence = getVerification(listing);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage", "@id": `${url}#webpage`, url,
        name: `${listing.name}, ${listing.provider} | Meritously`,
        description: listingDescription(listing),
        inLanguage: "en-US", isAccessibleForFree: true,
        citation: listing.sources,
        ...(evidence?.outcome === "verified" || evidence?.outcome === "partial"
          ? { lastReviewed: evidence.checkedAt }
          : {}),
        isPartOf: { "@id": `${SITE_URL}/#website` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Meritously", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Scholarships and competitions", item: `${SITE_URL}/scholarships` },
          { "@type": "ListItem", position: 3, name: topic.title, item: `${SITE_URL}${topicPath(topic.slug)}` },
          { "@type": "ListItem", position: 4, name: listing.name, item: url },
        ],
      },
    ],
  };
}

export function collectionStructuredData(path: string, title: string, description: string, listings: MeritListing[]) {
  const url = `${SITE_URL}${path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage", "@id": `${url}#webpage`, url, name: title, description,
        inLanguage: "en-US", isAccessibleForFree: true,
        publisher: { "@id": `${SITE_URL}/#organization` },
        isPartOf: { "@id": `${SITE_URL}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        mainEntity: {
          "@type": "ItemList", numberOfItems: listings.length,
          itemListElement: listings.map((listing, index) => ({
            "@type": "ListItem", position: index + 1, name: `${listing.name}, ${listing.provider}`,
            url: `${SITE_URL}/scholarships/${listing.slug}`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Meritously", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Scholarships and competitions", item: `${SITE_URL}/scholarships` },
          { "@type": "ListItem", position: 3, name: title, item: url },
        ],
      },
    ],
  };
}
