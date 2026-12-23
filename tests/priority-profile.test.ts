import { describe, expect, it } from "vitest";
import { browseListings } from "../lib/merit/browse-data";
import { EMPTY_PROFILE, type Profile } from "../lib/merit/match";
import { DEFAULTS, priorities, sessionPlan } from "../lib/merit/priorities";
import { priorityGates, type Stage } from "../lib/merit/priority-gates";

const today = "2026-12-23";
const row = (id: string) => {
  const listing = browseListings.find(r => r.id === id);
  if (!listing) throw Error("Missing catalogue fixture " + id);
  return listing;
};
const evaluate = (id: string, stage: Stage, profile: Partial<Profile> = {}) =>
  priorityGates(row(id), { ...EMPTY_PROFILE, ...profile }, stage, today);

describe("priority planner enrollment routes", () => {
  it("removes an excluded class from the schedule even after stale confirmation", () => {
    const ids = ["P108", "P109", "O836", "O757", "P030"];
    const groups = priorities(ids.map(row), {
      ...DEFAULTS, stage: "graduate", profile: { ...EMPTY_PROFILE, citizenship: "international" },
      ids, scope: "list", confirmed: ids,
    }, today);
    expect(groups.later.map(d => d.row.id).sort()).toEqual([...ids].sort());
    expect(sessionPlan(groups, 60).blocks).toEqual([]);
    for (const id of ids) {
      expect(evaluate(id, "college").conflicts.length, id).toBeGreaterThan(0);
      expect(evaluate(id, "senior").conflicts, id).toEqual([]);
    }
  });

  it.each(["O2564", "O2528", "O951"])("reads a high school exclusion as a restriction for %s", id => {
    const senior = evaluate(id, "senior");
    expect(senior.conflicts.join(" ")).toMatch(/high school/i);
    expect(senior.strengths).toEqual([]);
    expect(evaluate(id, "college").conflicts).toEqual([]);
  });

  it.each(["O753", "O834", "O1414", "O2531", "O2557", "C2147", "O957"])(
    "respects required college study or class year on %s",
    id => {
      expect(evaluate(id, "younger").conflicts.length).toBeGreaterThan(0);
      expect(evaluate(id, "senior").conflicts.length).toBeGreaterThan(0);
      expect(evaluate(id, "college").conflicts).toEqual([]);
    },
  );

  it("distinguishes a graduation date from a graduate application route", () => {
    for (const id of ["O753", "O2557", "S313", "C692"]) expect(evaluate(id, "graduate").conflicts.length, id).toBeGreaterThan(0);
    expect(evaluate("O1063", "graduate").conflicts).toEqual([]);
    expect(evaluate("O1063", "senior").conflicts.length).toBeGreaterThan(0);
    expect(evaluate("O2528", "graduate").conflicts).toEqual([]);
    expect(evaluate("O2557", "college").checks.join(" ")).toMatch(/graduation/);
  });

  it("distinguishes a senior in high school from a senior high school name", () => {
    expect(evaluate("C951", "senior").conflicts.join(" ")).toMatch(/before senior/);
    expect(evaluate("C951", "younger").checks.join(" ")).toMatch(/grade 10 or 11/);
    expect(evaluate("P014", "younger").checks.join(" ")).toMatch(/Grades 10 to 12/);
    expect(evaluate("P014", "college").conflicts).toEqual([]);
    expect(evaluate("C1709", "senior").strengths).not.toContain("Includes high school seniors");
    expect(evaluate("O1418", "college").checks.join(" ")).toMatch(/dual enrollment/);
    for (const id of ["O1805", "O2377", "O2378", "O2488", "O2358", "O2467"]) {
      expect(evaluate(id, "college").conflicts.length, id).toBeGreaterThan(0);
      expect(evaluate(id, "senior").conflicts, id).toEqual([]);
    }
  });

  it("preserves alternative study routes for graduates, technical students and existing applicants", () => {
    for (const id of ["O916", "O1155", "O1517", "O1518", "O1600", "O2260", "O2315", "O2393"]) {
      expect(evaluate(id, "college").conflicts, id).toEqual([]);
      expect(evaluate(id, "senior").conflicts, id).toEqual([]);
    }
    const conditional = { ...row("O951"), eligibility: "High school students cannot apply unless they have dual enrollment." };
    expect(priorityGates(conditional, EMPTY_PROFILE, "senior", today).conflicts).toEqual([]);
  });
});

describe("priority planner profile checks", () => {
  it("asks about legal residence instead of inferring it from a home address", () => {
    for (const id of ["P015", "P016", "P101"]) {
      const result = evaluate(id, "senior", { state: "XX", citizenship: "international" });
      expect(result.conflicts, id).toEqual([]);
      expect(result.checks.join(" "), id).toMatch(/legal residence/i);
    }
    expect(evaluate("P101", "senior").checks.join(" ")).toMatch(/16 to 26/);
    expect(evaluate("P014", "senior").checks.join(" ")).toMatch(/noncitizen/);
    expect(evaluate("O917", "college").checks.join(" ")).toMatch(/work authorization/i);
    expect(evaluate("P081", "senior", { citizenship: "international" }).conflicts.join(" ")).toMatch(/international/i);
    expect(evaluate("O757", "senior", { citizenship: "international" }).conflicts).toEqual([]);
  });

  it("retains eligible minors and alternate field routes without waiving other criteria", () => {
    const minor = evaluate("C1703", "senior", { field: "arts" });
    expect(minor.conflicts).toEqual([]);
    expect(minor.checks.join(" ")).toMatch(/major or minor/);
    expect(evaluate("C1703", "transfer", { field: "arts" }).conflicts.length).toBeGreaterThan(0);
    expect(evaluate("O1700", "college", { field: "math" }).checks.join(" ")).toMatch(/other fields/);
    expect(evaluate("O1413", "senior").checks.join(" ")).toMatch(/career plans/);
    expect(evaluate("C2147", "college", { field: "arts" }).conflicts.join(" ")).toMatch(/computer science/i);
  });

  it("shows GPA bands and preserves alternate scoring routes", () => {
    expect(evaluate("C604", "senior").checks.join(" ")).toMatch(/award band/);
    const range = evaluate("C605", "senior", { gpa: 3.8, state: "ID" });
    expect(range.checks.join(" ")).toMatch(/3.20 to 3.69/);
    expect(range.conflicts).toEqual([]);
    expect(evaluate("C728", "senior").checks.join(" ")).not.toMatch(/GPA/);
  });

  it("separates age limits from ACT, dimensions, GPA decimals, credits and grade deadlines", () => {
    for (const id of ["C654", "C656", "C2174", "O1104", "O1403", "P321", "C2066"]) {
      expect(evaluate(id, "any").checks.some(s => /^Age /.test(s)), id).toBe(false);
    }
    for (const id of ["P015", "P031", "P035", "P101", "P155", "O1003", "O2568"]) {
      expect(evaluate(id, "any").checks.some(s => /^Age /.test(s)), id).toBe(true);
    }
  });
});
