import { describe, expect, it } from "vitest";
import { browseListings } from "@/lib/merit/browse-data";
import { estimateEffort, type ReadyItem } from "@/lib/merit/effort";

const award = (id: string) => browseListings.find(r => r.id === id)!;
const estimate = (apply: string, tags: string[] = []) =>
  estimateEffort({ ...award("O1412"), apply, tags });
const labels = (id: string, ready: ReadyItem[] = []) =>
  estimateEffort(award(id), ready).tasks.map(task => task.label).join(" · ");

describe("workload from initial application instructions", () => {
  it.each([
    ["C108", "Short responses × 4"],
    ["C331", "Short responses × 5"],
    ["P163", "Short responses × 4"],
    ["P170", "Short responses × 3"],
    ["P323", "Short responses × 3"],
    ["P341", "Short responses × 3"],
    ["C920", "Short responses × 3"],
    ["C2140", "Essays × 4"],
    ["C2147", "Essays × 4"],
    ["O1610", "Essays × 3"],
    ["O2392", "Essays × 4"],
    ["S145", "Essays × 4"],
  ])("reads the explicit prompt count on %s", (id, result) => {
    expect(labels(id)).toContain(result);
  });

  it("budgets each prompt at its own length and scales prepared drafts in each group", () => {
    const full = estimateEffort(award("P449"));
    const ready = estimateEffort(award("P449"), ["essay"]);
    expect(full.tasks.filter(t => t.label.includes("draft"))).toEqual([
      { label: "Short responses × 4 · draft and revise", low: 100, high: 240, prepared: false },
      { label: "Essay · draft and revise", low: 45, high: 120, prepared: false },
    ]);
    expect(ready.warnings.join(" ")).toContain("a draft for every prompt");
    expect(ready.tasks.filter(t => t.prepared).map(t => t.high)).toEqual([100, 40]);
    expect(labels("W001")).toMatch(/Essays × 2.+Short response/);
    expect(labels("C685")).toMatch(/Long essay.+Essay/);
    expect(labels("C554")).toMatch(/Short responses × 3.+Essay/);
    expect(labels("C554")).not.toMatch(/recommendation|transcript/);
    expect(labels("C075")).toMatch(/recommendations.+transcripts.+Essays × 2/);
  });

  it("distinguishes an optional maximum, an alternative and a count of prompts", () => {
    expect(estimateEffort(award("O1423")).warnings.join(" ")).toContain("one entry");
    expect(labels("O1423")).not.toMatch(/×/);
    expect(labels("P028")).not.toMatch(/×/);
    expect(labels("P150")).not.toMatch(/×/);
    expect(labels("P013")).not.toContain("Personal statement");
    expect(estimate("Submit one of three essays.").high).toBe(165);
    expect(estimate("Write responses of 200, 500 and 900 words.").high).toBe(45 + 60 + 120 + 210);
    expect(estimate("No essay is required, but submit two short answers.", ["no-essay"]).high).toBe(165);
  });

  it("does not charge for video answers twice or for a recommender’s answers", () => {
    expect(labels("C122")).toMatch(/Short response.+video/);
    expect(labels("C122")).not.toMatch(/Essay/);
    expect(labels("C651")).not.toMatch(/×/);
    expect(labels("O1261")).toMatch(/Essays × 2.+videos × 2/);
    expect(labels("P598")).toContain("Essays × 3");
    expect(labels("P598")).not.toContain("video");
    expect(labels("P598", ["portfolio"])).toContain("video");
  });

  it("accounts for a second form, recordings, long written entries and short open responses", () => {
    expect(labels("O2374")).toContain("award-specific questions");
    expect(labels("O2442")).toContain("application response");
    expect(labels("P116")).toContain("Essay");
    expect(labels("O1402")).toContain("Long essay");
    expect(labels("P334")).toContain("recordings");
    expect(estimateEffort(award("P334"), ["portfolio"]).high).toBeLessThan(estimateEffort(award("P334")).high);
    expect(labels("P332")).not.toContain("recordings");
    expect(labels("P443")).not.toContain("recommendations");
    expect(labels("C115")).not.toContain("application response");
    expect(labels("O2445")).toContain("transcript");
  });

  it("keeps unrelated word limits, optional requests, excluded items and later steps out", () => {
    expect(estimate("No essay, transcript or recommendations required.", ["essay", "transcript", "recommendations"]).high).toBe(45);
    expect(estimate("Use the online form. Finalists answer four short questions.", ["short-essay"]).high).toBe(45);
    expect(estimate("Ask your recommender to prepare a 900-word recommendation letter.").high).toBe(80);
    expect(estimate("Submit your transcript and an optional essay.", ["essay"]).high).toBe(65);
    expect(estimate("Submit your transcript, essay is optional.", ["essay"]).high).toBe(65);
    expect(estimate("No separate form is required.", ["automatic-consideration"]).high).toBe(20);
    expect(estimate("Open the portal.", ["essay", "no-essay"]).high).toBe(45);
  });

  it("allows for original creative samples, research packets and checking sources", () => {
    expect(labels("O1050")).toContain("creative entry");
    expect(labels("O1052")).toMatch(/creative entry.+Annotate/);
    expect(estimateEffort(award("O1052")).dependencies.join(" ")).toMatch(/read sources/);
    expect(labels("P144")).toMatch(/project documents.+Check citations/);
    expect(labels("O746")).toContain("Check citations");
    expect(labels("P602")).not.toContain("Check citations");
    expect(labels("P647")).not.toContain("Check citations");
    expect(labels("P160")).not.toContain("creative entry");
    expect(labels("O1425")).toContain("artwork");
  });

  it("counts each distinct writing task once on shared forms and when the noun is omitted", () => {
    expect(labels("C2092")).toContain("Essays × 3");
    expect(labels("O908")).toContain("Short responses × 8");
    expect(labels("O1904")).toMatch(/Short responses × 2.+Essay/);
    expect(labels("O796")).toMatch(/Short responses × 11.+Long essay/);
    expect(labels("C2010")).toMatch(/Short response.+Essay/);
    expect(labels("S104")).not.toContain("×");
  });

  it("distinguishes third-party availability from the student's active work", () => {
    const sign = estimate("Submit a signed form. A parent or guardian must sign before the deadline.");
    expect(sign.high).toBe(45);
    expect(sign.dependencies.join(" ")).toMatch(/guardian/);
    expect(estimateEffort(award("P074")).dependencies.join(" ")).toMatch(/reading time/);
  });

  it.each(["O1411", "O1412"])("preserves the journalism demo's per-award draft adjustment on %s", id => {
    const row = award(id);
    expect(estimateEffort(row)).toMatchObject({low: 160, high: 400});
    expect(estimateEffort(row, ["essay"])).toMatchObject({low: 130, high: 320});
  });
});
