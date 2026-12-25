import { describe, expect, it } from "vitest";
import groups from "@/data/merit/shared-applications.json";
import { getVerification, isFullyVerified, LISTINGS } from "@/lib/merit/catalog";

const listings = new Map(LISTINGS.map(listing => [listing.id, listing]));
const monthDay = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

// Some form administrators collect applications for separately named donors.
// Require both the official source in each review and explicit form evidence.
const externalDonors = new Map<string, { host: string; evidence: RegExp }>([
  ["American Society of Mechanical Engineers (ASME) — High school seniors", { host: "www.asme.org", evidence: /ASME.{1,4}high school (?:application|form)/i }],
  ["Ventura County Community Foundation — Auto-Match", { host: "vccf.org", evidence: /Auto-Match row uses the general application/i }],
  ["The Community Foundation of Shelby County — Skilled Training Scholarships", { host: "commfoun.com", evidence: /Choose Skilled Training Scholarships/i }],
  ["Delaware Community Foundation — Trades and Certifications", { host: "delcf.org", evidence: /Trades Degrees\/Certifications/i }],
  ["Carolinas Credit Union Foundation", { host: "carolinasfoundation.org", evidence: /Carolinas Credit Union Foundation portal/i }],
  ["Vermont Student Assistance Corporation", { host: "www.vsac.org", evidence: /Unified Scholarship Application in MyVSAC/ }],
  ["National Corn Growers Association", { host: "ncga.formstack.com", evidence: /NCGA(?:’s)? (?:scholarship )?form/i }],
  ["Greater Northwest Kansas Community Foundation", { host: "gnwkcf.org", evidence: /intake/i }],
  ["University of the Aftermarket Foundation", { host: "automotivescholarships.com", evidence: /Automotive Scholarships portal confirms .*common application|Automotive Aftermarket application/i }],
  ["Keokuk Area Community Foundation", { host: "www.keokukfoundation.org", evidence: /shared online application/i }],
]);

function applicationSource(url: string) {
  // Pronto cites the actual form reached from the Automotive Scholarships instructions.
  if (url === "https://applications.automotivescholarships.com/appl-form.cfm?appid=0&pn=1") {
    return "https://automotivescholarships.com/apply-online";
  }
  // WKU’s TOPDollar directory repeats the same application instructions on each page.
  return /^https:\/\/wku\.academicworks\.com\/\?page=[23]$/.test(url)
    ? "https://wku.academicworks.com/"
    : url;
}

describe("shared scholarship applications", () => {
  it("assigns each award to at most one application and covers both kinds of submission", () => {
    const ids = groups.flatMap(group => group.ids);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(groups.map(group => group.provider)).size).toBe(groups.length);
    expect(new Set(groups.map(group => group.mode))).toEqual(new Set(["single", "shared"]));
  });

  // Two-fund routes are checked individually so a missing award cannot silently shrink a larger group.
  const paired = new Map([
    ["The College of Wooster", ["R3174", "R3175", "shared", "connect.wooster.edu"]],
    ["Highline College", ["R3238", "R3239", "single", "international.highline.edu"]],
    ["Architects Foundation", ["R2458", "R2459", "shared", "architectsfoundation.org"]],
    ["National Environmental Health Association", ["R2642", "R2643", "single", "www.neha.org"]],
    ["New York Water Environment Association", ["R2260", "R2261", "shared", "nywea.org"]],
    ["Southwest Iowa Rural Electric Cooperative", ["R1708", "R1709", "shared", "swiarec.coop"]],
    ["New Hampshire Lodging & Restaurant Association Education Foundation", ["R2252", "R2253", "shared", "www.nhlraef.org"]],
    ["Civilian Marksmanship Program", ["R3188", "R3189", "shared", "cmpscholarship.smapply.us"]],
    ["Association of Illinois Electric Cooperatives", ["R1720", "R1721", "shared", "aiec.coop"]],
    ["Luther College", ["R3275", "R3276", "shared", "www.luther.edu"]],
    ["Southeast Colorado Power Association", ["R1334", "R1335", "single", "secpa.com"]],
    ["USA Cycling Foundation", ["R3183", "R3184", "shared", "usacycling.org"]],
    ["IIBEC Foundation", ["R2485", "R2486", "single", "scholarshipamerica.org"]],
  ]);

  it("keeps every reviewed pair available", () => {
    const providers = new Set(groups.map(g => g.provider));
    expect([...paired.keys()].filter(key => !providers.has(key))).toEqual([]);
  });

  it.each(groups)("links verified 2026–27 listings to the same source for $provider", group => {
    const pair = paired.get(group.provider);
    if (pair) {
      expect(group.ids).toEqual(pair.slice(0, 2));
      expect(group.mode).toBe(pair[2]);
      expect(new URL(group.source).hostname).toBe(pair[3]);
    } else if (group.provider === "Midwest Association of Rail Shippers") {
      expect(group.ids).toEqual(["O3006", "O3007"]);
      expect(group.mode).toBe("single");
      expect(group.source).toBe("https://www.mwrailshippers.com/scholarships/scholarship-application/");
    } else if (group.provider === "Community Foundation for the Fox Valley Region – Wisconsin Bakers Foundation"
      || group.provider === "Community Foundation for the Fox Valley Region – Gardner Dam Camp Staff") {
      expect(group.ids).toEqual(group.provider.endsWith("Bakers Foundation") ? ["O6023", "O6024"] : ["O6029", "O6030"]);
      expect(group.mode).toBe("shared");
      expect(group.source).toBe("https://cffoxvalley.org/scholarships-start-here/");
    } else if (group.provider === "Kansas Grain & Feed Association") {
      expect(group.ids).toEqual(["S8414", "S8415"]);
      expect(group.mode).toBe("single");
      expect(group.source).toBe("https://www.ksgrainandfeed.org/scholarship-program/");
    } else if (group.provider === "Community Foundation of South Lake") {
      expect(group.ids).toEqual(["O4111", "O4112"]);
      expect(group.mode).toBe("single");
      expect(new URL(group.source).searchParams.get("form")).toBe("1870410");
    } else {
      expect(group.ids.length).toBeGreaterThanOrEqual(3);
    }
    expect(group.step.trim()).not.toBe("");
    expect(new URL(group.source).protocol).toBe("https:");

    for (const id of group.ids) {
      const listing = listings.get(id);
      if (!listing) throw new Error(`Missing public award ${id} for ${group.provider}`);
      const evidence = getVerification(listing);
      if (listing.provider !== group.provider) {
        const route = externalDonors.get(group.provider);
        if (!route) throw new Error(`Unknown form administrator for ${id}: ${group.provider}`);
        expect(new URL(group.source).hostname, id).toBe(route.host);
        expect([listing.apply, evidence?.notes].join(" "), id).toMatch(route.evidence);
      }
      expect(["live", "mixed-need"], id).toContain(listing.status);
      expect(listing.tags, id).not.toContain("needs-split");
      if (!listing.deadlineDate) throw new Error(`Missing application deadline for ${id}`);
      expect(listing.deadlineDate, id).toMatch(/^(?:2026-12-(?:2[6-9]|3[01])|2027-\d{2}-\d{2})$/);
      expect(new Date(listing.deadlineDate).toISOString().slice(0,10)).toBe(listing.deadlineDate);
      const date = monthDay.format(new Date(listing.deadlineDate));
      expect(group.step, id).toMatch(new RegExp(`\\b${date}\\b`));
      expect(listing.sources.map(applicationSource), id).toContain(group.source);
      expect(isFullyVerified(evidence), id).toBe(true);
      expect(evidence?.sourceUrls?.map(applicationSource), id).toContain(group.source);
    }
  });

  it("keeps the high school USGIF route separate and distinguishes supplements from one submission", () => {
    const usgif = groups.find(group => group.ids.includes("O2909"))!;
    expect(usgif.ids).toEqual(["O2909", "O2910", "O2911", "O2912", "O2914", "O2915", "O2916"]);
    expect(groups.some(group => group.ids.includes("O2913"))).toBe(false);
    expect(groups.find(group => group.ids.includes("O2650"))).toMatchObject({
      mode: "shared", step: expect.stringMatching(/submit its supplement/),
    });
    expect(groups.find(group => group.ids.includes("O2600"))).toMatchObject({
      mode: "single", ids: expect.arrayContaining(["O2600", "O2636"]),
    });
  });

  it("counts the same MyVSAC application once across donors and keeps every individual code", () => {
    const route = groups.find(g => g.provider === "Vermont Student Assistance Corporation")!;
    const coded = LISTINGS.filter(r => r.apply.includes("Unified Scholarship Application in MyVSAC") &&
      r.deadlineDate === "2027-02-10" && isFullyVerified(getVerification(r)));
    expect(route.ids.toSorted()).toEqual(coded.map(r => r.id).toSorted());
    const codes = coded.map(r => r.apply.match(/^Select (\S+) on the Unified Scholarship Application/)?.[1]);
    expect(codes).not.toContain(undefined);
    expect(codes.length).toBeGreaterThanOrEqual(65);
    expect(new Set(codes).size).toBe(coded.length);
    expect(route.ids).not.toContain("S118");
    expect(route.mode).toBe("shared");
    expect(route.step).toMatch(/extra documents or essays/);
  });

  it("preserves the earlier Iowa cutoff in the multistate NCGA form", () => {
    const route = groups.find(g => g.ids.includes("O1163"))!;
    expect(route.ids).toEqual(expect.arrayContaining(["O797", "O798", "O1800", "O1801", "O1802", "O1803"]));
    expect(route.step).toMatch(/Iowa closes January 29.*February 2/);
  });

  it("separates admission routes and different forms from the same provider", () => {
    const route = (id: string) => groups.find(g => g.ids.includes(id))!.ids;
    expect(route("C2234")).toEqual(["C2234", "C2241", "C2243"]);
    expect(route("C1106")).toEqual(["C1105", "C1106", "C1107"]);
    expect(route("C654")).not.toContain("C653");
    expect(route("O1013")).toEqual(["O1013", "O1014", "O1015", "O1016",
      ...Array.from({ length: 25 }, (_, i) => "R" + (2031 + i))]);
    expect(route("O1013")).not.toContain("R2056");
  });

  it("keeps Pronto’s extra vetting step visible on the shared Automotive application", () => {
    const route = groups.find(g => g.ids.includes("O1524"))!;
    expect(route.ids).toContain("O911");
    expect(route.mode).toBe("shared");
    expect(route.step).toMatch(/The Pronto Network and a separate vetting form/);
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
