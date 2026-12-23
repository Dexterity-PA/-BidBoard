import { describe, expect, it } from "vitest";
import { LISTINGS, type MeritListing } from "../lib/merit/catalog";
import { EMPTY_PROFILE, matchListing, type Profile } from "../lib/merit/match";
import { priorityGates, STAGES, type Stage } from "../lib/merit/priority-gates";

const today = "2026-12-23";
const student = { ...EMPTY_PROFILE, citizenship: "citizen", gpa: 3.8 } satisfies Profile;

function award(id: string): MeritListing {
  const result = LISTINGS.find(row => row.id === id);
  if (!result) throw new Error("Missing award " + id);
  return result;
}

function gates(id: string, stage: Stage = "senior", day = today) {
  return priorityGates(award(id), student, stage, day);
}

describe("application priority gates", () => {
  it("retains hard profile conflicts and distinguishes unknown information from a match", () => {
    const restricted: MeritListing = { ...award("C100"), minGpa: 3.9, gpaScale: "uw", citizenship: "citizen", tags: ["state:AZ"] };
    const wrong = { ...student, state: "WA", citizenship: "pr" } satisfies Profile;
    const result = priorityGates(restricted, wrong, "any", today);
    expect(result.conflicts).toEqual(matchListing(restricted, wrong).reasons);
    expect(result.strengths).toEqual([]);
    const unknown = priorityGates(restricted, EMPTY_PROFILE, "any", today);
    expect(unknown.checks).toEqual(expect.arrayContaining(matchListing(restricted, EMPTY_PROFILE).reasons));
    expect(unknown.conflicts).toEqual([]);
    const yes = priorityGates(restricted, { ...student, state: "AZ", gpa: 3.9 }, "any", today);
    expect(yes.strengths.join(" ")).toMatch(/AZ.*citizenship.*GPA/i);
  });

  it.each(["O2423", "O2425", "P447", "O2443", "O2336", "O788", "O2404"])("recognizes senior-only wording on %s", id => {
    expect(gates(id).conflicts).toEqual([]);
    for (const stage of ["younger", "college", "graduate", "transfer"] as const) {
      expect(gates(id, stage).conflicts.length).toBeGreaterThan(0);
    }
  });

  it.each(["O1111", "O1156", "O1108", "O2574", "O2580"])("recognizes existing college study on %s", id => {
    expect(gates(id).conflicts.join(" ")).toMatch(/college/i);
    expect(gates(id, "college").conflicts).toEqual([]);
    expect(gates(id, "graduate").conflicts.length).toBeGreaterThan(0);
  });

  it("handles grade bands, junior-only competitions and transfer exclusions", () => {
    expect(gates("O1404", "younger").conflicts).toEqual([]);
    expect(gates("O1404").conflicts.join(" ")).toMatch(/before senior/i);
    expect(gates("O1052").conflicts).toEqual([]);
    expect(gates("O1052", "graduate").conflicts.length).toBeGreaterThan(0);
    expect(gates("C103").conflicts).toEqual([]);
    expect(gates("C103", "transfer").conflicts.join(" ")).toMatch(/transfer/i);
    expect(gates("C1625").conflicts.join(" ")).toMatch(/transfer/i);
    expect(gates("C1625", "transfer").conflicts).toEqual([]);
    expect(gates("C905", "graduate").conflicts.join(" ")).toMatch(/first-year/i);
  });

  it("preserves alternate routes and does not confuse high school GPA with class year", () => {
    for (const id of ["C2026", "C2027", "C2054", "O912", "O1514", "O1001", "O2002", "O2583", "P327", "P505"]) {
      expect(gates(id, "senior").conflicts, id).toEqual([]);
      expect(gates(id, "college").conflicts, id).toEqual([]);
    }
    expect(gates("C2026", "transfer").conflicts).toEqual([]);
    expect(gates("O2323", "college").conflicts).toEqual([]);
    expect(gates("O1425", "college").conflicts.join(" ")).toMatch(/school/);
    for (const id of ["P590", "O793", "P648"]) expect(gates(id, "graduate").conflicts, id).toEqual([]);
    expect(gates("O2423", "any").conflicts).toEqual([]);
    expect(gates("O2423", "any").checks.join(" ")).toMatch(/year/i);
  });

  it("treats age, visa and prior credits as checks when the profile does not establish them", () => {
    expect(gates("O1806", "younger").checks.join(" ")).toMatch(/coursework/i);
    expect(gates("O2336").checks.join(" ")).toMatch(/field of study/i);
    expect(gates("P149", "college").checks.join(" ")).toMatch(/Age 4 to 18/);
    expect(gates("P646", "college").checks.join(" ")).toMatch(/visa/i);
    expect(gates("O1020").checks.join(" ")).toMatch(/break between/i);
    expect(gates("O1001", "graduate").conflicts.length).toBeGreaterThan(0);
    expect(gates("O1001", "college").conflicts).toEqual([]);
    expect(gates("O2288", "college").conflicts).toEqual([]);
    expect(gates("O2288", "younger").conflicts.length).toBeGreaterThan(0);
  });

  it("recognizes campus entry restrictions and earlier admission cutoffs", () => {
    for (const id of ["C014", "C954", "C1420", "C1429", "C1606", "C1612"]) {
      expect(gates(id, "college").conflicts.length, id).toBeGreaterThan(0);
      expect(gates(id, "younger").conflicts.length, id).toBeGreaterThan(0);
      expect(gates(id, "senior").conflicts, id).toEqual([]);
    }
    expect(gates("C528").checks.join(" ")).toMatch(/earlier admission/i);
    expect(gates("C2045").checks.join(" ")).toMatch(/court supervision/i);
  });

  it("covers prerequisites the profile does not collect", () => {
    for (const [id, key] of [
      ["P577", /family/i], ["O1258", /family/i], ["C1717", /earlier admission/i],
      ["P015", /age/i], ["C006", /invitation/i], ["C055", /self-nomination/i],
      ["O2423", /membership/i], ["O2336", /local/i], ["C2010", /nonresident/i],
      ["P035", /waiver/i], ["O832", /team/i], ["C2054", /portfolio/i],
    ] as const) expect(gates(id, "any").checks.join(" "), id).toMatch(key);
    expect(gates("C2010").checks.join(" ")).toContain(award("C2010").provider);
    const international = { ...student, citizenship: "international" } satisfies Profile;
    expect(priorityGates(award("C728"), international, "senior", today).conflicts.join(" ")).toMatch(/international/i);
  });

  it.each([
    ["O2577", "2027-02-14"], ["O2412", "2027-01-11"], ["O1255", "2027-01-01"],
    ["O825", "2027-02-08"], ["O873", "2027-01-01"], ["C1531", "2027-01-01"],
  ])("releases %s on its stated opening day", (id, opening) => {
    expect(gates(id, "any").conflicts.join(" ")).toMatch(/opens/i);
    expect(gates(id, "any", opening).conflicts).toEqual([]);
  });

  it("does not fabricate opening days or block earlier qualifying steps", () => {
    expect(gates("O2364", "any").conflicts).toContain("Opens in January 2027");
    expect(gates("O2364", "any", "2027-01-01").checks.join(" ")).toMatch(/opening day/i);
    for (const id of ["P039", "O820", "O821"]) expect(gates(id, "any").conflicts, id).toEqual([]);
    for (const deadline of [
      "Apply by May 1, 2027.", "Submit January 8, 2027.", "Applications open January 12.", "Applications open February 30, 2027.",
      "Applications open December 1 through March 1, 2027.", "Registration opens January 20, 2027 after a qualifying round.",
    ]) {
      expect(priorityGates({ ...award("O825"), deadline }, student, "any", today).conflicts, deadline).toEqual([]);
    }
  });

  it("works across all public awards and stages without altering source records", () => {
    const before = JSON.stringify(LISTINGS);
    const problems: string[] = [];
    for (const stage of Object.keys(STAGES) as Stage[]) {
      for (const row of LISTINGS) {
        const result = priorityGates(row, student, stage, today);
        if (result.conflicts.length && result.strengths.length) problems.push(row.id);
        for (const list of [result.checks, result.conflicts, result.strengths]) {
          if (list.some(message => !message.trim()) || new Set(list).size !== list.length) problems.push(row.id);
        }
      }
    }
    expect(problems).toEqual([]);
    expect(JSON.stringify(LISTINGS) === before).toBe(true);
  });
});
