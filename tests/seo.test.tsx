import { forms } from "@/app/scholarships/shared-applications/data";
import { STATE_GUIDES } from "@/lib/merit/local-guides";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import sharp from "sharp";

vi.stubGlobal("React", React);
vi.mock("@/components/merit/SiteChrome", () => ({ SiteHeader: () => null, SiteFooter: () => null }));
vi.mock("@/app/actions/merit", () => ({ isMeritSaved: async () => false }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("Not found"); } }));

import DirectoryPage from "@/app/scholarships/directory/page";
import CounselorResourcesPage, { metadata as counselorMetadata } from "@/app/for-counselors/page";
import ScholarshipTopicPage, { generateMetadata as topicMetadata } from "@/app/scholarships/topics/[topic]/page";
import { generateMetadata } from "@/app/scholarships/[slug]/page";
import sitemap from "@/app/sitemap";
import blogSitemap from "@/app/blog/sitemap";
import manifest from "@/app/manifest";
import { LISTINGS, MERIT_RECORDS } from "@/lib/merit/catalog";
import { SITE_URL, listingTitle, listingStructuredData, serializeJsonLd, siteStructuredData } from "@/lib/merit/seo";
import { SCHOLARSHIP_TOPICS, TOPIC_BY_TYPE, topicPath, topicListings } from "@/lib/merit/topics";
import { GUIDES, getTopicGuides, guideModifiedAt, guidePath } from "@/lib/merit/blog";
import { TOPIC_GUIDE_PICKS } from "@/lib/merit/blog-discovery";
import { SITE_DESCRIPTION } from "@/lib/merit/site";
import { PRIORITY_PATH, readPriorityLink } from "@/lib/merit/priority-path";

it("links every public award from server-rendered HTML and excludes retired awards", () => {
  const html = renderToStaticMarkup(<DirectoryPage />);
  const links = [...html.matchAll(/href="(\/scholarships\/[^/"?#]+)"/g)].map((match) => match[1]);
  expect(links).toHaveLength(LISTINGS.length);
  expect(new Set(links)).toEqual(new Set(LISTINGS.map((listing) => `/scholarships/${listing.slug}`)));
  expect(MERIT_RECORDS.some((record) => record.status === "excluded")).toBe(true);
});

it("includes exactly the public catalog and directory in the production sitemap", () => {
  const urls = sitemap().map((entry) => entry.url);
  expect(new Set(urls).size).toBe(urls.length);
  expect(new Set(urls)).toEqual(new Set([
    SITE_URL, `${SITE_URL}/scholarships`, `${SITE_URL}/scholarships/directory`,
    `${SITE_URL}/scholarships/application-kit`, `${SITE_URL}/scholarships/updates`, `${SITE_URL}/scholarships/providers`, `${SITE_URL}/scholarships/application-planner`,
    `${SITE_URL}/scholarships/prioritize`, `${SITE_URL}/scholarships/outcomes`,
    `${SITE_URL}/scholarships/by-state`, `${SITE_URL}/scholarships/calendar`, `${SITE_URL}/scholarships/offer-calculator`,
    `${SITE_URL}/blog`, `${SITE_URL}/for-counselors`, ...GUIDES.map((guide) => `${SITE_URL}${guidePath(guide.slug)}`),
    SITE_URL + "/scholarships/shared-applications", ...forms.map(form => SITE_URL + form.path),
    ...STATE_GUIDES.map(g => SITE_URL + g.path),
    ...SCHOLARSHIP_TOPICS.map((topic) => `${SITE_URL}${topicPath(topic.slug)}`),
    ...LISTINGS.map((listing) => `${SITE_URL}/scholarships/${listing.slug}`),
  ]));
});

it("connects the home page and counselor activity to time-based planning without indexing personal selections", () => {
  expect(SITE_DESCRIPTION).toMatch(/schedule|time/i);
  expect(siteStructuredData["@graph"][1].description).toBe(SITE_DESCRIPTION);
  expect(counselorMetadata.description).toContain("prioritize");
  const html = renderToStaticMarkup(<CounselorResourcesPage />);
  expect(html).toContain(`href="${PRIORITY_PATH}"`);
  const exercise = html.match(/href="(\/scholarships\/prioritize#[^"]+)"/)?.[1];
  expect(exercise).toBeDefined();
  const url = new URL(exercise!, SITE_URL);
  expect(url.search).toBe("");
  expect(readPriorityLink(url.hash, new Set())).toMatchObject({ minutes: 60, ids: [] });
  const pages = sitemap();
  expect(pages.filter(({ url }) => url.startsWith(SITE_URL + PRIORITY_PATH)).map(({ url }) => url)).toEqual([SITE_URL + PRIORITY_PATH]);
  for (const path of ["", "/scholarships", PRIORITY_PATH, "/scholarships/application-kit", "/for-counselors"]) {
    const lastModified = pages.find(({ url }) => url === SITE_URL + path)?.lastModified;
    expect(Date.parse(String(lastModified))).toBeGreaterThanOrEqual(Date.parse("2026-12-23"));
  }
});

it("offers a blog-only sitemap with the same canonical URLs and editorial dates as the main sitemap", () => {
  const entries = blogSitemap();
  const main = new Map(sitemap().map((entry) => [entry.url, entry]));
  expect(entries).toHaveLength(GUIDES.length);
  expect(new Set(entries.map((entry) => entry.url)).size).toBe(GUIDES.length);
  for (const guide of GUIDES) {
    const entry = entries.find((item) => item.url === `${SITE_URL}${guidePath(guide.slug)}`);
    expect(entry?.lastModified).toBe(guideModifiedAt(guide));
    expect(main.get(entry!.url)?.lastModified).toBe(entry?.lastModified);
  }
  expect(readFileSync("public/robots.txt", "utf8")).toContain(`Sitemap: ${SITE_URL}/blog/sitemap.xml`);
});

it("gives every award matching search and social metadata with its own canonical URL", async () => {
  for (const listing of LISTINGS) {
    const metadata = await generateMetadata({ params: Promise.resolve({ slug: listing.slug }) });
    expect(metadata.title).toBe(listingTitle(listing));
    expect(metadata.title).toMatch(/ \| Meritously$/);
    expect(listingStructuredData(listing)["@graph"][0]).toMatchObject({ name: metadata.title });
    if (!["C066","C090A","C090B","C119","C222","P015","P035","P577","P646"].includes(listing.id)) {
      expect(metadata.title).toBe(`${listing.name}, ${listing.provider} | Meritously`);
    }
    expect(metadata.description).toContain(listing.name);
    expect(metadata.description!.length).toBeLessThanOrEqual(300);
    expect(metadata.alternates?.canonical).toBe(`/scholarships/${listing.slug}`);
    expect(metadata.openGraph).toMatchObject({
      title: metadata.title, description: metadata.description,
      url: `${SITE_URL}/scholarships/${listing.slug}`,
    });
    expect(metadata.twitter).toMatchObject({ title: metadata.title, description: metadata.description });
  }
});

it("retains noindex on reviewed retirements and rejects unknown award URLs", async () => {
  const metadata = await generateMetadata({ params: Promise.resolve({ slug: "c319-american-university-frederick-douglass-distinguished-scholars-program" }) });
  expect(metadata.robots).toEqual({ index: false, follow: true });
  await expect(generateMetadata({ params: Promise.resolve({ slug: "does-not-exist" }) })).rejects.toThrow("Not found");
});

it("provides truthful breadcrumbs and safely embeds arbitrary catalog text", () => {
  const listing = { ...LISTINGS[0], name: "Example </script><script>alert(1)</script>" };
  const structured = listingStructuredData(listing);
  const serialized = serializeJsonLd(structured);
  expect(serialized).not.toContain("<");
  expect(JSON.parse(serialized)).toEqual(structured);
  expect(structured["@graph"][1]).toMatchObject({
    "@type": "BreadcrumbList",
    itemListElement: expect.arrayContaining([
      expect.objectContaining({ position: 4, name: listing.name, item: `${SITE_URL}/scholarships/${listing.slug}` }),
    ]),
  });
  expect(siteStructuredData["@graph"][0].logo).toMatchObject({ url: `${SITE_URL}/meritously-mark.png`, width: 512, height: 512 });
});

const allAwardPaths = new Set(LISTINGS.map(listing => "/scholarships/" + listing.slug));
const guideTitles = new Set(GUIDES.map(guide => (guide.seoTitle ?? guide.title) + " | Meritously"));

it.each(SCHOLARSHIP_TOPICS)("renders $slug with indexable links and matching schema", async topic => {
  const params = Promise.resolve({ topic: topic.slug });
  const html = renderToStaticMarkup(await ScholarshipTopicPage({ params }));
  const links = new Set([...html.matchAll(/href="(\/scholarships\/[^/"?#]+)"/g)].map((match) => match[1]));
  links.delete("/scholarships/directory");
  expect(links.size).toBeGreaterThan(10);
  expect([...links].filter(link => !allAwardPaths.has(link))).toEqual([]);
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  const items = schema["@graph"][0].mainEntity;
  expect(items.numberOfItems).toBe(links.size);
  expect(items.itemListElement.map((item: { url: string }) => item.url)).toEqual(
    [...links].map((path) => `${SITE_URL}${path}`),
  );
  const metadata = await topicMetadata({ params });
  expect(metadata.alternates?.canonical).toBe(topicPath(topic.slug));
  expect(metadata.robots).toBeUndefined();
  expect(guideTitles.has(String(metadata.title))).toBe(false);
  expect(html).toContain("official sources");
  const guideLinks = [...html.matchAll(/href="(\/blog\/[^"?#]+)"/g)].map((match) => match[1]);
  expect(guideLinks).toEqual(getTopicGuides(topic.slug).map((guide) => guidePath(guide.slug)));
  for (const slug of TOPIC_GUIDE_PICKS[topic.slug] ?? []) {
    expect(GUIDES.find((guide) => guide.slug === slug)?.topics).toContain(topic.slug);
    expect(guideLinks).toContain(guidePath(slug));
  }
});

it("keeps collection titles unique and links each listing to its primary collection", async () => {
  const titles = await Promise.all(SCHOLARSHIP_TOPICS.map(async topic =>
    (await topicMetadata({ params: Promise.resolve({ topic: topic.slug }) })).title
  ));
  expect(new Set(titles).size).toBe(SCHOLARSHIP_TOPICS.length);
  const primary = new Set(Object.values(TOPIC_BY_TYPE));
  const membership = new Map(SCHOLARSHIP_TOPICS.filter(topic => primary.has(topic.slug))
    .map(topic => [topic.slug, new Set(topicListings(topic).map(entry => entry.id))]));
  expect(LISTINGS.filter(listing => !membership.get(TOPIC_BY_TYPE[listing.type])?.has(listing.id))).toEqual([]);
});

it("rejects an unknown collection in both the page and its metadata", async () => {
  await expect(ScholarshipTopicPage({ params: Promise.resolve({ topic: "unlisted-topic" }) })).rejects.toThrow("Not found");
  await expect(topicMetadata({ params: Promise.resolve({ topic: "unlisted-topic" }) })).rejects.toThrow("Not found");
});

it("supplies actual square PNG files and a multi-size ICO for search and devices", async () => {
  for (const [path, size] of [
    ["public/favicon-96.png", 96], ["app/apple-icon.png", 180],
    ["public/meritously-mark.png", 512], ["public/icon-192.png", 192], ["public/icon-512.png", 512],
  ] as const) {
    expect(await sharp(readFileSync(path)).metadata()).toMatchObject({ format: "png", width: size, height: size });
  }
  const ico = readFileSync("public/favicon.ico");
  expect(ico.readUInt16LE(2)).toBe(1);
  expect(ico.readUInt16LE(4)).toBe(3);
  for (let index = 0; index < 3; index++) {
    const entry = 6 + index * 16;
    const offset = ico.readUInt32LE(entry + 12);
    const length = ico.readUInt32LE(entry + 8);
    expect(await sharp(ico.subarray(offset, offset + length)).metadata()).toMatchObject({
      format: "png", width: ico[entry], height: ico[entry + 1],
    });
  }
  expect(manifest().icons?.map((icon) => icon.src)).toEqual(["/icon-192.png", "/icon-512.png"]);
});
