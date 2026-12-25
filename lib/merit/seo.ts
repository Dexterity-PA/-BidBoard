import { formByAward, FORMS_PUBLISHED } from "./shared-forms";
import type { Metadata } from "next";
import { getVerification, type MeritListing } from "./catalog";
import { getScholarshipTopic, TOPIC_BY_TYPE, topicPath } from "./topics";
import { deadlineLabel } from "./deadline-status";
import { SCHOOL_USE, SCHOOL_USE_PUBLISHED, schoolUse } from "./college-use";
import { isIndividual } from "./priority-path";
import { SITE_DESCRIPTION, SITE_URL } from "./site";

export { SITE_URL };

/** Publication of the time estimates changed individual award pages without rechecking their sources. */
export const PRIORITY_PUBLISHED = "2026-12-23";

export function listingModifiedDate(listing: MeritListing): string | undefined {
  const reviewed = getVerification(listing)?.checkedAt;
  const published = [
    PRIORITY_PUBLISHED,
    formByAward.has(listing.id) ? FORMS_PUBLISHED : "",
    listing.type !== "competition" ? SCHOOL_USE_PUBLISHED : "",
  ].reduce((latest, date) => latest > date ? latest : date);
  return isIndividual(listing) && (!reviewed || reviewed < published) ? published : reviewed;
}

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

// Use names students recognize when an official program name omits the college or sponsor.
// The dated summaries only apply to this particular source review.
const highlights: Record<string, [title: string, summary: string]> = {
  P646: ["Create a Greeting Card Scholarship 2027 | Meritously", "Submit an original design for a $10,000 scholarship. Check age and enrollment rules, file requirements and the March 8, 2027 deadline."],
  P015: ["Unigo Top Ten List Scholarship 2026 | Meritously", "Review the $1,500 award, age minimum, writing prompt and December 31, 2026 cutoff at 11:59 p.m. Pacific."],
  P035: ["New York Life Award | Scholastic Art & Writing | Meritously", "See who can enter, what the 100-word minimum means and how to find your regional deadline for the 2027 Scholastic Awards."],
  P577: ["Tailhook Scholarship 2027 | Eligibility and dates | Meritously", "Check family service requirements and choose the correct application. Forms and documents are due February 16, 2027 at noon Pacific."],
  C066: ["University of Toledo Presidential Scholarship | Meritously", "The fall 2027 deadline passed November 1, 2026. See the $28,000 annual award, GPA minimum and expected August 2027 reopening."],
  C090A: ["Carthage Presidential Scholarship 2027 | Meritously", "Carthage closed applications December 3, 2026. Review the second round, award amounts and next application window."],
  C090B: ["Carthage Business and Economics Scholarships | Meritously", "See the two full-tuition awards, eligible majors and next steps after the fall 2027 application deadline."],
  C119: ["Haslam Leadership Scholars at UT Knoxville | Meritously", "The fall 2027 application closed November 20, 2026. Check the selection schedule, video requirements and four years of tuition and housing."],
  C222: ["Montana State Achievement Awards for nonresidents | Meritously", "Compare 2027 tuition awards of $9,000 to $18,000 per year by GPA and learn how admission timing affects scholarship review."],
};

function highlight(listing: MeritListing) {
  const review = getVerification(listing);
  return listing.status !== "excluded" && review?.checkedAt === "2026-12-22" && review.outcome === "verified"
    ? highlights[listing.id] : undefined;
}

export function listingTitle(listing: MeritListing) {
  return highlight(listing)?.[0] ?? `${listing.name}, ${listing.provider} | Meritously`;
}

export function listingDescription(listing: MeritListing): string {
  const feature = highlight(listing);
  if (feature) return listing.name + ". " + feature[1];
  const use = schoolUse(listing);
  const choice = use === "unknown" ? "" : SCHOOL_USE[use].badge + ". ";
  const lead = listing.name + ". " + choice + listingPreviewDate(listing);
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
        name: listingTitle(listing),
        description: listingDescription(listing),
        inLanguage: "en-US", isAccessibleForFree: true,
        citation: listing.sources,
        dateModified: listingModifiedDate(listing),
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

type CollectionLink = { name: string; path: string };
export function collectionStructuredData(
  path: string, title: string, description: string,
  listings: (MeritListing | CollectionLink)[], parent?: CollectionLink,
) {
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
            "@type": "ListItem", position: index + 1, name: "path" in listing ? listing.name : `${listing.name}, ${listing.provider}`,
            url: "path" in listing ? SITE_URL + listing.path : `${SITE_URL}/scholarships/${listing.slug}`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Meritously", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Scholarships and competitions", item: `${SITE_URL}/scholarships` },
          ...(parent ? [{ "@type": "ListItem", position: 3, name: parent.name, item: SITE_URL + parent.path }] : []),
          { "@type": "ListItem", position: parent ? 4 : 3, name: title, item: url },
        ],
      },
    ],
  };
}
