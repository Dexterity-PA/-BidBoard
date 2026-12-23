import { getVerification, LISTINGS, verificationState } from "./catalog";
import { formatISODate, TYPE_LABEL } from "./listing";
import { SITE_URL } from "./site";

export const UPDATE_PATH = "/scholarships/updates";
export const FEED_PATH = "/scholarships/feed.xml";
export const UPDATE_TITLE = "Recently checked scholarships and competitions";
export const UPDATE_DESCRIPTION = "Explore upcoming scholarship deadlines with recently checked award terms, eligibility and application steps. Subscribe to the free RSS feed.";

export function latestAwards(today: string) {
  const items = LISTINGS.flatMap(listing => {
    const review = getVerification(listing);
    if (!listing.deadlineDate || listing.deadlineDate < today || listing.tags.includes("needs-split") ||
        !["live", "mixed-need"].includes(listing.status) || review?.outcome !== "verified" ||
        !["corrected","supported"].includes(review.checks?.deadline ?? "") ||
        review.checkedAt > today || verificationState(review.checkedAt, today) !== "current") return [];
    return [{ listing, checked: review.checkedAt, day: listing.deadlineDate }];
  });
  return items.sort((a,b) => b.checked.localeCompare(a.checked) || a.day.localeCompare(b.day) ||
    a.listing.name.localeCompare(b.listing.name,"en") || a.listing.id.localeCompare(b.listing.id)).slice(0,60);
}

function xml(value: string) {
  return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
}

export function awardFeed(today: string) {
  const items = latestAwards(today).map(({ listing, day, checked }) => {
    const url = SITE_URL + "/scholarships/" + listing.slug;
    const text = [listing.value, listing.deadline, listing.eligibility, "Source check on " + formatISODate(checked) + ". Confirm deadlines and eligibility with the provider."].join(" ");
    return `<item>
      <title>${xml(formatISODate(day) + " · " + listing.name + " — " + listing.provider)}</title>
      <link>${xml(url)}</link>
      <guid isPermaLink="true">${xml(url)}</guid>
      <category>${TYPE_LABEL[listing.type]}</category>
      <description>${xml(text)}</description>
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
  <title>Meritously | ${UPDATE_TITLE}</title>
  <link>${SITE_URL + UPDATE_PATH}</link>
  <description>${UPDATE_DESCRIPTION}</description>
  <language>en-US</language>
  <atom:link href="${SITE_URL + FEED_PATH}" rel="self" type="application/rss+xml" />
  ${items.join("\n")}
</channel></rss>`;
}
