import { expect, it } from "vitest";
import { getGuide, inlineParts } from "@/lib/merit/blog";
import { SPRING_GUIDES } from "@/lib/merit/blog-spring-deadlines";
import { SPRING_TRANSFER_GUIDE } from "@/lib/merit/blog-spring-transfer";
import { getListing } from "@/lib/merit/catalog";

it.each([...SPRING_GUIDES, SPRING_TRANSFER_GUIDE])("keeps $slug linked to the right awards and sponsors", (guide) => {
  expect(getGuide(guide.slug)).toBe(guide);
  const links = guide.sections.flatMap((section) => [
    ...(section.table?.rows.flat() ?? []),
    ...(section.paragraphs ?? []),
    ...(section.paragraphsAfter ?? []),
  ]).flatMap(inlineParts).flatMap(({ href }) => href ? [href] : []);
  const awardLinks = links.filter((href) => /^\/scholarships\/[a-z]\d+-/.test(href));
  expect(new Set(awardLinks).size).toBe(5);
  for (const link of awardLinks) {
    const award = getListing(link.slice("/scholarships/".length));
    expect(award, link).toBeDefined();
    expect(award!.sources.some((source) => links.includes(source)), link).toBe(true);
  }
});
