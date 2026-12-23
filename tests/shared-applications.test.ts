import { describe, expect, it } from "vitest";
import groups from "@/data/merit/shared-applications.json";
import { getVerification, isFullyVerified, LISTINGS } from "@/lib/merit/catalog";

const listings = new Map(LISTINGS.map(listing => [listing.id, listing]));
const monthDay = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

// WKU’s TOPDollar directory repeats the same application instructions on each page.
function applicationSource(url: string) {
  return /^https:\/\/wku\.academicworks\.com\/\?page=[23]$/.test(url)
    ? "https://wku.academicworks.com/"
    : url;
}

describe("shared scholarship applications", () => {
  it("assigns each award to at most one application and covers both kinds of submission", () => {
    const ids = groups.flatMap(group => group.ids);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(groups.map(group => group.mode))).toEqual(new Set(["single", "shared"]));
  });

  it.each(groups)("links verified 2027 listings to the same source for $provider", group => {
    expect(group.ids.length).toBeGreaterThanOrEqual(3);
    expect(group.step.trim()).not.toBe("");
    expect(new URL(group.source).protocol).toBe("https:");

    for (const id of group.ids) {
      const listing = listings.get(id);
      if (!listing) throw new Error(`Missing public award ${id} for ${group.provider}`);
      expect(listing.provider, id).toBe(group.provider);
      expect(["live", "mixed-need"], id).toContain(listing.status);
      if (!listing.deadlineDate) throw new Error(`Missing application deadline for ${id}`);
      expect(listing.deadlineDate, id).toMatch(/^2027-\d{2}-\d{2}$/);
      const date = monthDay.format(new Date(listing.deadlineDate));
      expect(group.step, id).toMatch(new RegExp(`\\b${date}\\b`));
      expect(listing.sources.map(applicationSource), id).toContain(group.source);
      const evidence = getVerification(listing);
      expect(isFullyVerified(evidence), id).toBe(true);
      expect(evidence?.sourceUrls?.map(applicationSource), id).toContain(group.source);
    }
  });

  it("keeps South Dakota FFA’s separate conference, postsecondary and Gary Grey forms out of the senior application", () => {
    const seniors = groups.find(group => group.ids.includes("O2423"));
    expect(seniors?.provider).toBe("South Dakota FFA Foundation");
    expect(seniors?.mode).toBe("shared");
    expect(seniors?.ids.toSorted()).toEqual(["O2422", "O2423", "O2424", "O2425", "O2426"]);
    expect(seniors?.step).toMatch(/Hoffman and Thompson require essays/i);
  });

  it("distinguishes one scholarship form from a common form with separate submissions", () => {
    expect(groups.find(group => group.ids.includes("C2092"))).toMatchObject({
      provider: "Nebraska Methodist College",
      mode: "single",
      ids: expect.arrayContaining(["C2092", "C2093", "C2094"]),
    });
    expect(groups.find(group => group.ids.includes("O2374"))).toMatchObject({
      provider: "Peoria Public Schools Foundation",
      mode: "shared",
      step: expect.stringMatching(/submit each form separately/i),
    });
  });
});
