import { expect, it } from "vitest";
import index from "@/data/merit/interests.json";
import { ACTIVITIES, FIELDS, admitsInternational, byActivity, byField, byRegion } from "@/lib/merit/interests";
import { browseListings } from "@/lib/merit/browse-data";
import { browseIndex, filterRows } from "@/lib/merit/browse-results";
import { LISTINGS, stateTags } from "@/lib/merit/catalog";
import { related } from "@/lib/merit/related";
import { parseSearch, searchPath, type BrowserInitial } from "@/lib/merit/search";
import { matchListing, EMPTY_PROFILE } from "@/lib/merit/match";
import { priorityGates } from "@/lib/merit/priority-gates";
import { priorities, DEFAULTS } from "@/lib/merit/priorities";
import { getScholarshipTopic } from "@/lib/merit/topics";

const today = "2026-12-25";
const byId = new Map(LISTINGS.map(row => [row.id, row]));
const fullIndex = browseIndex(browseListings);
const rows = (options: BrowserInitial) => filterRows(browseListings, fullIndex, {includeNeed:true, hideClosed:false, ...options}, today);

it("only lists published awards in each field, activity and regional group", () => {
  expect(Object.keys(index.fields)).toEqual(Object.keys(FIELDS));
  expect(Object.keys(index.activities)).toEqual(Object.keys(ACTIVITIES));
  for (const group of [...Object.values(index.fields), ...Object.values(index.activities), index.regional]) {
    expect(group.length).toBeGreaterThan(0);
    expect(new Set(group).size).toBe(group.length);
    expect(group.filter(id=>!byId.has(id) || byId.get(id)?.status==="directory")).toEqual([]);
  }
});

it("keeps majors and activities independent and combines with school choice and location", () => {
  const both = rows({ field: "agriculture", activity: "clubs" });
  expect(both.length).toBeGreaterThan(0);
  expect(both.every(row=>byField(row) && byActivity(row))).toBe(true);
  expect(rows({field:"agriculture"}).length).toBeGreaterThan(both.length);
  expect(rows({activity:"clubs"}).length).toBeGreaterThan(both.length);
  const partial = rows({field:"agriculture", activity:"clubs",state:"IA"});
  expect(partial.length).toBeGreaterThan(0);
  expect(partial.every(row=>stateTags(row).includes("IA"))).toBe(true);
  const options = {field:"engineering",activity:"radio",use:"limited",state:"MO",elig:"international-only"} as const;
  const url = new URL(searchPath(options), "https://meritously.com");
  expect(parseSearch(Object.fromEntries(url.searchParams))).toMatchObject(options);
  expect(searchPath(parseSearch({field:"constructor",activity:["radio","clubs"]}))).toBe("/scholarships");
});

it("separates sport pilot training, marching band and athletic participation", () => {
  const sports = new Set(rows({activity:"sports"}).map(row=>row.id));
  for(const id of ["R2444","R2447","R3194"]) expect(sports.has(id)).toBe(false);
  expect(rows({activity:"flight"}).map(r=>r.id)).toContain("R2444");
  expect(rows({activity:"creative"}).map(r=>r.id)).toContain("R3194");
  const clubs=new Set(rows({activity:"clubs"}).map(r=>r.id));
  expect(rows({activity:"youth"}).every(r=>clubs.has(r.id))).toBe(true);
  expect(rows({activity:"youth",state:"IA"}).length).toBeGreaterThan(10);
});

it("distinguishes international eligibility from exclusivity and flags additional restrictions", () => {
  const broad=rows({elig:"international-eligible"});
  const reserved=rows({elig:"international-only"});
  const profile = { ...EMPTY_PROFILE, citizenship: "international" as const };
  for (const id of ["C053", "R2646", "R2647", "S8209"]) expect(broad.some(r=>r.id===id)).toBe(true);
  for (const id of ["C803", "P081", "S8237"]) {
    expect(matchListing(byId.get(id)!, profile).verdict).toBe("no");
    expect(broad.some(r=>r.id===id)).toBe(false);
  }
  expect(reserved.length).toBeGreaterThan(20);
  expect(broad.length).toBeGreaterThan(reserved.length);
  expect(broad.map(r=>r.id)).toEqual(LISTINGS.filter(admitsInternational).map(r=>r.id));
  expect(reserved.every(r=>admitsInternational(r) && matchListing(r,{...EMPTY_PROFILE,citizenship:"citizen"}).verdict==="no")).toBe(true);
  const gates=priorityGates(byId.get("R3400")!,{...EMPTY_PROFILE,citizenship:"international"},"any",today);
  expect(gates.strengths).toContain("International applicants considered");
  expect(gates.checks.join(" ")).toMatch(/visa/);
  expect(matchListing(byId.get("R3000")!,EMPTY_PROFILE).reasons.join(" ")).toMatch(/license/);
});

it.each([
  ["regional", "regional-scholarships", byRegion],
  ["majors", "scholarships-by-major", byField],
  ["activities", "extracurricular-scholarships", byActivity],
  ["international", "international-student-scholarships", admitsInternational],
] as const)("keeps the %s planner and indexable collection consistent", (scope, slug, includes) => {
  const collection = getScholarshipTopic(slug)!;
  expect(LISTINGS.filter(collection.includes).map(r=>r.id)).toEqual(LISTINGS.filter(includes).map(r=>r.id));
  const sample = browseListings.filter(row=>["R3000","R2458","R3400","R2001","R3605","R1400"].includes(row.id));
  const result=priorities(sample,{...DEFAULTS,scope},today);
  expect([...result.start,...result.check,...result.later].map(d=>d.row.id).sort()).toEqual(sample.filter(includes).map(r=>r.id).sort());
});

it("shows relevant similar awards without unrelated regions, expired dates or domestic-only suggestions", () => {
  for(const id of ["R3400","R3605","R3000","R2458","R2001","R1400"]) {
    const seed=byId.get(id)!;
    const matches=related(seed,today);
    if (id==="R3605") expect(matches).toHaveLength(3);
    expect(new Set(matches.map(r=>r.id)).size).toBe(matches.length);
    for(const other of matches){
      expect(other.id).not.toBe(id);
      expect(!other.deadlineDate || other.deadlineDate>=today).toBe(true);
      if(admitsInternational(seed)) expect(admitsInternational(other)).toBe(true);
      if(stateTags(other).length) expect(stateTags(other).some(c=>stateTags(seed).includes(c))).toBe(true);
    }
  }
});
