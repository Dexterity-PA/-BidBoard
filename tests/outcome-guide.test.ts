import { expect, it } from "vitest";
import {
  GUIDES, getGuide, guideFeed, guideMetadata, guidePath, guideStructuredData, inlineParts,
} from "@/lib/merit/blog";
import { OUTCOMES_GUIDE as guide } from "@/lib/merit/blog-outcomes";
import { LISTINGS, getListing, getVerification } from "@/lib/merit/catalog";
import { kitSelection } from "@/lib/merit/kit";
import { emptyOutcome, summary, type Outcome } from "@/lib/merit/outcomes";
import { readPriorityLink } from "@/lib/merit/priority-path";
import { SITE_URL } from "@/lib/merit/seo";

const links = [
  ...guide.intro,
  ...guide.sections.flatMap(section => [
    ...(section.paragraphs ?? []), ...(section.list ?? []),
    ...(section.table?.rows.flat() ?? []), ...(section.paragraphsAfter ?? []),
  ]),
].flatMap(inlineParts).flatMap(part => part.href ? [part.href] : []);

it("publishes the time and results guide with its own canonical URL, search title and feed entry", () => {
  const path = "/blog/track-scholarship-application-time-and-results";
  const title = "Track scholarship application time and wins | Meritously";
  expect(getGuide(guide.slug)).toBe(guide);
  expect(guidePath(guide.slug)).toBe(path);
  expect(GUIDES.filter(entry => guideMetadata(entry).title === title)).toEqual([guide]);
  expect(guideMetadata(guide)).toMatchObject({ title, alternates: { canonical: path } });
  expect(guideStructuredData(guide)["@graph"][0]).toMatchObject({
    "@type": "BlogPosting", url: SITE_URL + path, headline: guide.title,
    datePublished: "2026-12-23T15:30:00Z",
  });
  expect(guideFeed()).toContain("<link>" + SITE_URL + path + "</link>");
  expect(links).toEqual(expect.arrayContaining(["/scholarships/outcomes", "/tracker"]));
});

it("connects all three real awards to the same checklist, planner and provider sources", () => {
  const listings = links.filter(href => /^\/scholarships\/o\d+-/.test(href))
    .map(href => getListing(href.slice("/scholarships/".length))!);
  const ids = listings.map(row => row.id);
  expect(ids).toEqual(["O1412", "O1411", "O1405"]);
  for (const row of listings) {
    expect(getVerification(row)?.outcome).toBe("verified");
    expect(links).toContain(row.sources[0]);
  }
  const planner = new URL(links.find(href => href.startsWith("/scholarships/prioritize#"))!, SITE_URL);
  expect(readPriorityLink(planner.hash, new Set(ids))).toEqual({ ids, minutes:45, hasList:true, skipped:false });
  const kit = new URL(links.find(href => href.startsWith("/scholarships/application-kit?"))!, SITE_URL);
  expect(kitSelection(kit.searchParams.get("awards")!, LISTINGS)).toEqual(listings);
});

it("nets faster and slower recorded applications and isolates the estimate overrun", () => {
  const example = guide.sections.find(section => section.id === "work-through-the-numbers")!;
  expect(example.paragraphs?.join(" ")).toMatch(/hypothetical/);
  const rows = example.table!.rows;
  const records = rows.map(([award, comparison, actual]): Outcome => {
    const id = getListing(inlineParts(award)[0].href!.slice("/scholarships/".length))!.id;
    return {
      ...emptyOutcome(id),
      status: "submitted",
      baselineKind: comparison.includes("logged previously") ? "logged" : "estimate",
      baselineMinutes: Number.parseInt(comparison, 10),
      seconds: Number.parseInt(actual, 10) * 60,
    };
  });
  const stats = summary(records);
  expect(stats).toMatchObject({
    logged: { pairs: 2, net: 10 * 60 },
    estimate: { pairs: 1, net: -15 * 60 },
    seconds: 250 * 60, submitted: 3, decided: 0, won: 0,
  });
  expect(example.paragraphsAfter?.join(" ")).toContain(stats.logged.net / 60 + " minutes faster");
  const withSkip = summary([...records, { ...emptyOutcome("P016"), seconds: 300, status: "skipped" }]);
  expect(withSkip).toEqual({ ...stats, seconds: stats.seconds + 300 });
});
