import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import sharp from "sharp";
import sitemap from "@/app/sitemap";
import blogImage from "@/app/blog/opengraph-image";
import counselorImage from "@/app/for-counselors/opengraph-image";
import searchImage from "@/app/scholarships/opengraph-image";
import directoryImage from "@/app/scholarships/directory/opengraph-image";
import priorityImage from "@/app/scholarships/prioritize/opengraph-image";
import listingImage from "@/app/scholarships/[slug]/opengraph-image";
import topicImage from "@/app/scholarships/topics/[topic]/opengraph-image";
import securityImage from "@/app/security/opengraph-image";
import { LISTINGS, getVerification } from "@/lib/merit/catalog";
import { SCHOLARSHIP_TOPICS } from "@/lib/merit/topics";
import { PLANNER_CHECKED_AT } from "@/lib/merit/seasonal-planner";
import { SITE_URL, listingDescription, listingStructuredData } from "@/lib/merit/seo";

vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("Not found"); } }));

it("keeps discovery on public, canonical pages and the current counselor planner", () => {
  const entries = sitemap();
  expect(entries.find(({ url }) => url === `${SITE_URL}/for-counselors`)?.lastModified)
    .toBe([PLANNER_CHECKED_AT, "2026-12-23"].sort().at(-1));
  const robots = readFileSync("public/robots.txt", "utf8");
  const blocked = Array.from(robots.matchAll(/^Disallow:\s*(\S+)/gm), ([, path]) => path);
  for (const { url } of entries) {
    const { origin, pathname, search, hash } = new URL(url);
    expect(origin).toBe(SITE_URL);
    expect(search + hash).toBe("");
    expect(blocked.some((path) => pathname.startsWith(path))).toBe(false);
  }
});

it("exposes actual sources and review dates without counting failed attempts as reviews", () => {
  const dates = new Map(sitemap().map((entry) => [entry.url, entry.lastModified]));
  for (const listing of LISTINGS) {
    const evidence = getVerification(listing);
    const page = listingStructuredData(listing)["@graph"][0];
    const modified = dates.get(`${SITE_URL}/scholarships/${listing.slug}`);
    expect(page).toMatchObject({ citation: listing.sources, isAccessibleForFree: true, dateModified: modified?.toString().slice(0, 10) });
    if (evidence?.outcome === "verified" || evidence?.outcome === "partial") {
      expect(page).toHaveProperty("lastReviewed", evidence.checkedAt);
    } else {
      expect(page).not.toHaveProperty("lastReviewed");
    }
  }
});

it("omits unsupported dollars, eligibility thresholds and dates from previews", () => {
  const listing = LISTINGS.find((entry) => {
    const checks = getVerification(entry)?.checks;
    return checks?.value === "unconfirmed" && checks.deadline === "unconfirmed" && checks.eligibility === "unconfirmed";
  })!;
  const summary = listingDescription({
    ...listing, value: "$97,432", deadlineDate: "2032-12-11", eligibility: "GPA of 3.981",
  });
  expect(summary).toContain(listing.name);
  expect(summary).not.toMatch(/97,432|2032-12-11|3\.981/);
});

it("renders distinct full-size PNGs for shareable collections and awards", async () => {
  const cards = [
    blogImage(), counselorImage(), searchImage(), directoryImage(), priorityImage(), securityImage(),
    await listingImage({ params: Promise.resolve({ slug: LISTINGS[0].slug }) }),
    await topicImage({ params: Promise.resolve({ topic: SCHOLARSHIP_TOPICS[0].slug }) }),
    await topicImage({ params: Promise.resolve({ topic: SCHOLARSHIP_TOPICS[1].slug }) }),
  ];
  const pixels = new Set<string>();
  for (const card of cards) {
    expect(card.headers.get("content-type")).toBe("image/png");
    const data = Buffer.from(await card.arrayBuffer());
    expect(await sharp(data).metadata()).toMatchObject({ width: 1200, height: 630, format: "png" });
    pixels.add(data.toString("base64"));
  }
  expect(pixels.size).toBe(cards.length);
}, 15000);

it("does not turn missing topics or listing slugs into homepage preview images", async () => {
  await expect(topicImage({ params: Promise.resolve({ topic: "unknown-topic" }) })).rejects.toThrow("Not found");
  await expect(listingImage({ params: Promise.resolve({ slug: "unknown-listing" }) })).rejects.toThrow("Not found");
});
