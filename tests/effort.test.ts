import { describe, expect, it } from "vitest";
import { LISTINGS, type MeritListing } from "@/lib/merit/catalog";
import { EFFORT_NOTE, estimateEffort, READY_LABELS, type ReadyItem } from "@/lib/merit/effort";

function listing(apply: string, tags: string[] = [], type: MeritListing["type"] = "scholarship"): MeritListing {
  return { ...LISTINGS[0], apply, type, tags, status: "live" };
}

const allReady = Object.keys(READY_LABELS) as ReadyItem[];
const tasks = (row: MeritListing, ready?: ReadyItem[]) => estimateEffort(row, ready).tasks.map(t => t.label).join(" ");
const sample = (id: string) => LISTINGS.find(row => row.id === id)!;

describe("active application effort", () => {
  it("always budgets rules, a form and final checks for ordinary entries", () => {
    expect(EFFORT_NOTE).toMatch(/active time/);
    const basic = estimateEffort(listing("See the sponsor's portal."), allReady);
    expect(basic).toMatchObject({ low: 20, high: 45, automatic: false });
    expect(basic.tasks.map(t => t.prepared)).toEqual([false, false, false]);
    expect(basic.warnings.join(" ")).toMatch(/full instructions/);
  });

  it("keeps the admission application and later rounds out of automatic awards", () => {
    const row = listing("Include a transcript and essay. Finalists provide a video and interview.", [
      "automatic-consideration", "essay", "recommendations", "video", "interview",
    ], "college-program");
    const result = estimateEffort(row);
    expect(result).toMatchObject({ low: 10, high: 20, automatic: true });
    expect(result.warnings.join(" ")).toContain("admission application");
    expect(result.dependencies.join(" ")).toContain("later rounds");
    expect(estimateEffort(sample("C008")).low).toBeGreaterThan(result.low);
    expect(estimateEffort(sample("C041")).automatic).toBe(false);
    expect(estimateEffort({ ...row, tags: [...row.tags, "checkbox-opt-in"] }).low).toBe(15);
  });

  it("does not convert optional, explicitly excluded or later materials to initial tasks", () => {
    const row = listing("No essays, transcript or letters required. Optional résumé. FAFSA is encouraged but not required. Finalists submit an essay and two recommendations.", [
      "essay", "recommendations", "resume", "transcript", "fafsa-required",
    ]);
    expect(estimateEffort(row).low).toBe(20);
    expect(estimateEffort(sample("P001")).low).toBe(20);
    expect(tasks(sample("C075"))).not.toMatch(/résumé/);
    expect(tasks(sample("C104"))).not.toMatch(/video/);
    expect(tasks(sample("C107"))).not.toMatch(/video/);
    expect(tasks(sample("C009"))).not.toMatch(/financial/);
    const staged = listing("Submit one essay. If invited, upload a transcript and submit two more essays.", ["essays", "transcript"]);
    expect(tasks(staged)).not.toMatch(/×|transcript/);
  });

  it("uses independent affirmative instructions and avoids bibliography and subject false positives", () => {
    const row = listing("No essay is required, but upload an official transcript. Include sources and references for your research.", [
      "essay", "research", "writing", "film", "need-considered",
    ]);
    expect(tasks(row)).toContain("transcripts");
    expect(tasks(row)).not.toMatch(/draft|recommendations|video|financial/);
    expect(tasks(sample("P007"))).toMatch(/draft/);
    expect(tasks(sample("O2436"))).not.toMatch(/video/);
  });

  it("charges once for synonyms, with bounded revision costs for prepared items", () => {
    const row = listing("Submit one short essay of 200 words, résumé, CV, current transcripts, recommendation letters, FAFSA and CSS Profile and a portfolio.", [
      "short-essay", "essay", "recommendation", "recommendations", "resume", "fafsa-required", "financial-aid-form", "portfolio",
    ]);
    const estimate = estimateEffort(row);
    expect(estimate.tasks).toHaveLength(9);
    expect(estimate.dependencies.join(" ")).toMatch(/recommender/);
    expect(estimate.dependencies.join(" ")).toMatch(/school/);
    for (const item of allReady) {
      const reduced = estimateEffort(row, [item, item]);
      expect(reduced.tasks.filter(t => t.prepared)).toHaveLength(1);
      expect(reduced.low).toBeLessThan(estimate.low);
      expect(reduced.high).toBeLessThan(estimate.high);
    }
    expect(estimateEffort(row, allReady).tasks.filter(t => t.prepared)).toHaveLength(6);
  });

  it("scales multiple prompts without counting words, deadlines or recommendation counts as essay counts", () => {
    const one = listing("Write a 500-word essay.");
    const two = listing("Write two 500-word essays.", ["essays", "essay"]);
    const many = estimateEffort(listing("Write essays.", ["essays"]));
    expect(estimateEffort(two).low - estimateEffort(one).low).toBe(45);
    expect(many.warnings.join(" ")).toMatch(/two written responses/);
    expect(tasks(sample("C058"))).toContain("Essays × 2");
    expect(tasks(sample("C132"))).toContain("Short responses × 3");
    expect(tasks(sample("C066"))).toMatch(/Personal statement.+Short responses × 3/);
    expect(tasks(sample("O2497"))).toMatch(/Personal statement.+Short response/);
    expect(tasks(listing("Write a 1,000-word essay and request three recommendations."))).toContain("Long essay");
  });

  it("charges for one permitted format and distinguishes a video essay from a written one", () => {
    const either = listing("Provide a 650-word essay or a two-minute video.", ["video", "essay"]);
    expect(tasks(either)).toMatch(/draft/);
    expect(tasks(either)).not.toMatch(/video/);
    expect(tasks(either, ["portfolio"])).toMatch(/video/);
    expect(tasks(either, ["portfolio"])).not.toMatch(/draft/);
    expect(tasks(listing("Submit one video essay.", ["video-essay", "essay"]))).not.toMatch(/draft/);
    expect(tasks(sample("C056A"))).toMatch(/draft.+video/);
  });

  it("reports stage and eligibility dependencies without inventing aid, research or interview work", () => {
    const result = estimateEffort(listing("Use the online form.", ["nomination", "invitation-only", "interview", "research-required", "need-required"]));
    expect(result.dependencies.join(" ")).toMatch(/invitation.+nominator.+interviews/);
    expect(result.warnings.join(" ")).toMatch(/research/);
    expect(result.tasks).toHaveLength(4);
    expect(result.low).toBe(30);
  });

  it("produces additive five-minute ranges across the live catalog and readiness never increases either bound", () => {
    const issues: string[] = [];
    for (const row of LISTINGS) {
      const full = estimateEffort(row);
      const ready = estimateEffort(row, allReady);
      if (full.low < ready.low || full.high < ready.high) issues.push(row.id);
      for (const estimate of [full, ready]) {
        if (estimate.tasks.some(t => t.low < 5 || t.low >= t.high || t.low % 5 || t.high % 5)) issues.push(row.id);
        if (estimate.tasks.reduce((sum, t) => sum + t.low, 0) !== estimate.low) issues.push(row.id);
        if (estimate.tasks.reduce((sum, t) => sum + t.high, 0) !== estimate.high) issues.push(row.id);
      }
    }
    expect(issues).toEqual([]);
  });
});
