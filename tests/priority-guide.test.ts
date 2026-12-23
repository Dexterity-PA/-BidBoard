import { metadata as plannerMetadata } from "@/app/scholarships/prioritize/page";
import { expect, it } from "vitest";
import {
  GUIDES, getGuide, guideMetadata, guidePath, guideStructuredData, inlineParts,
} from "@/lib/merit/blog";
import { PRIORITY_GUIDE as guide } from "@/lib/merit/blog-priorities";
import { LISTINGS, getListing, getVerification } from "@/lib/merit/catalog";
import { kitSelection } from "@/lib/merit/kit";
import { isIndividual, readPriorityLink } from "@/lib/merit/priority-path";
import { SITE_URL } from "@/lib/merit/seo";

const links = guide.sections.flatMap((section) => [
  ...(section.paragraphs ?? []), ...(section.table?.rows.flat() ?? []), ...(section.paragraphsAfter ?? []),
]).flatMap(inlineParts).flatMap(({ href }) => href ? [href] : []);

it("publishes the time-budget guide under a distinct search title and canonical article URL", () => {
  const path = "/blog/which-scholarships-are-worth-your-time";
  expect(getGuide(guide.slug)).toBe(guide);
  expect(guidePath(guide.slug)).toBe(path);
  const title = "Which scholarships are worth your time? | Meritously";
  expect(plannerMetadata.title).not.toEqual(title);
  expect(GUIDES.filter((entry) => guideMetadata(entry).title === title)).toEqual([guide]);
  expect(guideMetadata(guide)).toMatchObject({ title, alternates: { canonical: path } });
  expect(guideStructuredData(guide)["@graph"][0]).toMatchObject({
    "@type": "BlogPosting", headline: guide.title, description: guide.description,
    mainEntityOfPage: SITE_URL + path, url: SITE_URL + path,
  });
});

it("opens exactly the three reviewed awards in both tools and links their official sources", () => {
  const paths = links.filter((href) => /^\/scholarships\/o\d+-/.test(href));
  const awards = paths.map((path) => getListing(path.slice("/scholarships/".length))!);
  const ids = awards.map((award) => award.id);
  expect(ids).toEqual(["O1405", "O1411", "O1412"]);
  expect(awards.map((award) => award.deadlineDate)).toEqual(["2027-02-14", "2027-03-15", "2027-03-15"]);
  for (const award of awards) {
    expect(getVerification(award)?.outcome).toBe("verified");
    expect(links).toContain(award.sources[0]);
  }

  const priority = new URL(links.find((href) => href.startsWith("/scholarships/prioritize#"))!, SITE_URL);
  const available = new Set(LISTINGS.filter(isIndividual).map((award) => award.id));
  expect(readPriorityLink(priority.hash, available)).toEqual({ ids, minutes: 120, skipped: false, hasList: true });
  const kit = new URL(links.find((href) => href.startsWith("/scholarships/application-kit?"))!, SITE_URL);
  expect(kitSelection(kit.searchParams.get("awards")!, LISTINGS)).toEqual(awards);
});

it("counts shared recommendation requests once and keeps the worked schedule inside two hours", () => {
  const estimates = guide.sections.find((section) => section.id === "check-the-rules")!.table!.rows;
  const schedule = guide.sections.find((section) => section.id === "two-hours")!.table!.rows;
  const minutes = schedule.map(([duration]) => Number.parseInt(duration, 10));
  expect(minutes.reduce((sum, n) => sum + n, 0)).toBe(120);
  expect(estimates.reduce((sum, row) => sum + Number.parseInt(row[2], 10), minutes[0])).toBe(170);
});
