import { describe, expect, it } from "vitest";
import type { MeritListing } from "@/lib/merit/listing";
import { LISTINGS } from "@/lib/merit/catalog";
import { rewardSignal } from "@/lib/merit/priority-value";

const listing = (value: string, changes: Partial<MeritListing> = {}): MeritListing => ({
  ...LISTINGS[0], status: "live", value, tags: [], ...changes,
});

describe("individual scholarship value for application priorities", () => {
  it.each([
    ["$499", 1], ["$4,999", 1], ["$5,000", 2], ["$19,999", 2], ["$20,000", 3],
    ["$25k", 3], ["Full tuition for four years", 4], ["Full cost of attendance", 4],
    ["Five full-tuition awards plus a $2,000 project stipend.", 4],
    ["$1,000 for tuition, fees, room and board.", 1],
    ["$1,000 to $25,000 per academic year", 1], ["$5,000–$30,000", 2],
    ["Up to five $2,000 awards.", 1], ["Two awards of $5,000 each.", 2],
  ] as const)("scores the supported individual terms for %s", (value, band) => {
    expect(rewardSignal(listing(value), true).band).toBe(band);
  });

  it("requires a current check and an eligible listing status even for tuition awards", () => {
    const award = listing("Full tuition");
    expect(rewardSignal(award, false).band).toBe(0);
    for (const status of ["watchlist", "directory", "excluded"] as const) {
      expect(rewardSignal({ ...award, status }, true).band).toBe(0);
    }
    expect(rewardSignal({ ...award, status: "mixed-need" }, true).band).toBe(4);
  });

  it.each([
    "$100,000 prize pool with individual awards of $10,000.",
    "$25,000 divided among members of each winning team.",
    "$20,000 split evenly between two winners.",
    "$50,000 for 10 students.", "$5,000 distributed to three recipients.",
    "$10,000 across 15 awards.", "$1 million in scholarships.", "$25,000 total for five recipients.",
    "$10,000 combined prizes.", "$25,000 shared by two winners.",
    "Up to $15,000 annually.", "$25,000 maximum.", "Up to full tuition.",
    "$20,000 per year maximum.", "$60,000 total (up to $15,000 annually).",
    "Full tuition or half tuition, depending on the award.", "Full tuition after other aid.",
    "Full tuition has been discontinued.", "$25,000 in a previous cycle.",
    "Historical award of $25,000", "$20,000, current amount unconfirmed.",
    "$20,000 estimated value.", "Amount varies", "No published value.",
    "$10,000 over four years.", "Four-year award totaling $25,000.", "$25,000 total.",
    "$10,000 in the first year or $5,000 for transfer students.",
    "$2,500+ annually.", "$200,000 family income limit.", "$0",
  ])("does not infer an individual payment from %s", (value) => {
    const signal = rewardSignal(listing(value), true);
    expect(signal.band).toBe(0);
    expect(signal.reason.length).toBeGreaterThan(10);
  });

  it("distinguishes a single award, annual payments, semester payments and renewal", () => {
    const once = rewardSignal(listing("A one-time award of $5,000."), true);
    const renewable = rewardSignal(listing("$5,000 per year, renewable for up to four years."), true);
    expect(once).toMatchObject({ band: 2, label: "$5,000 once" });
    expect(once.reason).not.toMatch(/future renewals/i);
    expect(renewable).toMatchObject({ band: 2, label: "$5,000 per year" });
    expect(renewable.reason).toMatch(/renew/i);
    expect(rewardSignal(listing("$750 per semester for four semesters, up to $3,000."), true))
      .toMatchObject({ band: 1, label: "$750 per semester" });
    expect(rewardSignal(listing("$20,000 for one year, renewable for up to four years."), true).label)
      .not.toContain("once");
  });

  it("uses a published annual payment regardless of the order of figures", () => {
    for (const value of ["$3,000 per year for four years, $12,000 total.", "$12,000 over four years ($3,000 annually)."]) {
      expect(rewardSignal(listing(value), true)).toMatchObject({ band: 1, label: "$3,000 per year" });
    }
    expect(rewardSignal(listing("$40,000 to $45,000 annually."), true))
      .toMatchObject({ band: 3, label: "From $40,000 per year" });
  });

  it.each([
    ["$5,000 for two students each year.", "Check your share"],
    ["$10,000 split between two students.", "Check your share"],
    ["$20,000 in combined university and government gift aid.", "Combined aid"],
    ["$15,000 application fee.", "Check what’s covered"],
    ["$2,000 art supplies gift card.", "Check what’s covered"],
    ["$5,000 CAD.", "Check currency"],
    ["$750 monthly stipend.", "Check individual value"],
    ["$5,000 annual award cap.", "Maximum only"],
    ["$5,000 subject to available funds.", "Check current value"],
    ["$2,000. The final amount depends on funding.", "Check current value"],
    ["$10,000 over four consecutive years.", "Check payment schedule"],
    ["$20,000 total, paid in four installments of up to $5,000.", "Check individual value"],
    ["$2,000 first, $1,000 second, $500 third.", "Prize by placement"],
    ["$2,000 per year for one category and $5,000 per year for another.", "Check your tier"],
    ["Half of tuition each year.", "Tuition reduction"],
  ])("explains why %s cannot establish a comparable payment", (value, label) => {
    expect(rewardSignal(listing(value), true)).toMatchObject({ band: 0, label });
  });

  it.each([
    ["At least $10,000.", 2, "From $10,000"],
    ["Starting at $30,000 annually for four years.", 3, "From $30,000 per year"],
    ["$500 or more.", 1, "From $500"],
    ["$5,000 or $8,000 per academic year.", 2, "From $5,000 per year"],
    ["One payment of $500 to $2,000.", 1, "From $500"],
    ["Up to six awards of $1,000 each. Prior recipients may apply again.", 1, "$1,000"],
    ["Two $3,000 awards. The number of recipients varies.", 1, "$3,000"],
    ["$6,000 each for two students.", 2, "$6,000"],
    ["$6,000 a year for four years, plus an optional $20,000 housing award.", 2, "$6,000 per year"],
    ["$6,250 each fall and spring for four semesters, up to $25,000.", 2, "$6,250 per semester"],
    ["$1,500 per semester, or $3,000 per academic year.", 1, "$1,500 per semester"],
    ["$3,000 per year or $1,500 per semester.", 1, "$1,500 per semester"],
    ["$250 per academic quarter.", 1, "$250 per quarter"],
  ] as const)("uses only explicit benefits in %s", (value, band, label) => {
    expect(rewardSignal(listing(value), true)).toMatchObject({ band, label });
  });

  it("uses explicit installment amounts and separates conditional benefits on real awards", () => {
    const byId = (id: string) => rewardSignal(LISTINGS.find(row => row.id === id)!, true);
    expect(byId("S109")).toMatchObject({ band: 1, label: "$2,500 per year" });
    expect(byId("P331")).toMatchObject({ band: 1, label: "$2,500 per installment" });
    expect(byId("O788")).toMatchObject({ band: 1, label: "$3,500 per installment" });
    expect(byId("C1509")).toMatchObject({ band: 1, label: "$1,000 per semester" });
    expect(byId("C646")).toMatchObject({ band: 4, label: "In-state tuition" });
    expect(byId("C659")).toMatchObject({ band: 2, label: "$7,500 per year" });
    expect(byId("C659").reason).toContain("Extra benefits are excluded");
    expect(byId("C1065").band).toBe(1);
    for (const id of ["C1015", "O1425", "C2068", "C2077", "C2200", "P423", "O2310"]) {
      expect(byId(id).band, id).toBe(0);
    }
  });

  it("checks real catalog examples without scoring any unchecked value", () => {
    for (const row of LISTINGS) expect(rewardSignal(row, false).band).toBe(0);
    const byId = (id: string) => rewardSignal(LISTINGS.find(row => row.id === id)!, true);
    expect(byId("C2053")).toMatchObject({ band: 2, label: "$5,000 per year" });
    expect(byId("O2296").band).toBe(0);
    expect(byId("O827").band).toBe(0);
    expect(byId("O2383").band).toBe(0);
    expect(byId("C2174").band).toBe(4);
    expect(byId("O1405").band).toBe(0);
    expect(byId("O1411")).toMatchObject({ band: 2, label: "$5,000 per year" });
    expect(byId("O1412")).toMatchObject({ band: 2, label: "$5,000 once" });
  });
});
