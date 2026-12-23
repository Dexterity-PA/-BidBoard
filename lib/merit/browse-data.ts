import { createHash } from "node:crypto";
import { getVerification, LISTINGS, awardTier, coverageHint } from "./catalog";
import { SCHOLARSHIP_TOPICS } from "./topics";

// Pass just the date of a substantiated primary deadline for calendar downloads. Keep the source list, notes
// and verification ledger on the server, including the rules for award size.
export const browseListings = LISTINGS.map((listing) => {
  const review = getVerification(listing);
  const checked = listing.deadlineDate && !listing.tags.includes("needs-split") &&
    review?.sourceUrls.includes(listing.sources[0]) && ["supported", "corrected"].includes(review.checks?.deadline ?? "");
  return {
    ...(checked && review ? { dateChecked: review.checkedAt } : {}),
    verified: review?.outcome === "verified",
    ...listing, notes: "", sources: listing.sources.slice(0, 1),
    topics: SCHOLARSHIP_TOPICS.filter((topic) => topic.includes(listing)).map((topic) => topic.slug),
    tier: awardTier(listing), hint: coverageHint(listing),
  };
});

export const revision = createHash("sha256").update(JSON.stringify(browseListings)).digest("hex").slice(0,20);
