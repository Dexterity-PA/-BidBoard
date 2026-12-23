import { describe, expect, it } from "vitest";
import sharedApplications from "@/data/merit/shared-applications.json";
import { exportableDate } from "@/lib/merit/award-calendar";
import { browseListings, revision } from "@/lib/merit/browse-data";
import { DEFAULTS, evaluate, priorities, sessionPlan, type Decision, type Preferences } from "@/lib/merit/priorities";
import { restorePlan } from "@/lib/merit/priority-session";
import type { BrowseListing } from "@/lib/merit/search";

const today = "2026-12-23";
function award(id: string, changes: Partial<BrowseListing> = {}): BrowseListing {
  return {
    id, slug: id.toLowerCase(), provider: "Foundation " + id, name: "Award " + id,
    type: "scholarship", status: "live", verified: true, dateChecked: today,
    deadlineDate: "2027-02-18", deadline: "", value: "$1,000",
    apply: "Submit the form.", eligibility: "", sources: ["https://example.org/award"],
    notes: "", tags: [], ...changes,
  };
}
const ids = (rows: Decision[]) => rows.map(d => d.row.id);

describe("application priorities", () => {
  it("accounts for the full public catalog and screens every ranked award before planning", () => {
    const profile = { ...DEFAULTS.profile, state: "AZ", gpa: 3.6 };
    const groups = priorities(browseListings, { ...DEFAULTS, scope: "all", stage: "senior", profile }, today);
    const all = [...groups.start, ...groups.check, ...groups.later];
    expect(ids(all).sort()).toEqual(browseListings.map(row => row.id).sort());
    const unsafe = groups.start.filter(({ row, gate }) =>
      !row.verified || !exportableDate(row, today) || gate.conflicts.length ||
      row.status === "watchlist" || row.status === "directory");
    expect(ids(unsafe)).toEqual([]);
    const { blocks } = sessionPlan(groups, 60);
    expect(blocks.length).toBeGreaterThan(0);
    expect(blocks.every(b => b.kind === "review" && groups.start.includes(b.decision))).toBe(true);
  });

  it("keeps hard conflicts and uncertain dates out of a session even after a student checked the rules", () => {
    const held = [
      award("T1", { deadlineDate: null }), award("T2", { verified: false }),
      award("T3", { dateChecked: undefined }), award("T4", { status: "watchlist" }),
      award("T5", { sources: [] }),
    ];
    const unavailable = [
      award("T6", { deadlineDate: "2026-12-22", deadline: "A second round closes January 12, 2027." }),
      award("T7", { tags: ["state:OR"] }), award("T8", { eligibility: "Current college students only." }),
      award("T9", { deadline: "Applications open January 1, 2027." }),
      award("T10", { status: "directory" }), award("T11", { tags: ["needs-split"] }),
    ];
    const rows = [...held, ...unavailable, award("T12"), award("T13")];
    const groups = priorities(rows, {
      ...DEFAULTS, stage: "senior", profile: { ...DEFAULTS.profile, state: "WA" },
      confirmed: rows.map(row => row.id), skipped: ["T12"], minutes: 720,
    }, today);
    expect(ids(groups.start)).toEqual(["T13"]);
    expect(ids(groups.check).sort()).toEqual(held.map(r => r.id).sort());
    expect(ids(groups.later).sort()).toEqual([...unavailable.map(r => r.id), "T12"].sort());
    expect(groups.check.every(d => d.hold && !d.confirmed && d.reward.band === 0)).toBe(true);
    expect(groups.later.every(d => d.skipped || (d.conflict && !d.confirmed))).toBe(true);
    expect(sessionPlan(groups, 720).blocks.map(b => b.decision.row.id)).toEqual(["T13"]);
  });

  it("accepts a check 89 days ago and allows at most one day of local date drift", () => {
    const rows = ["2026-09-25", "2026-09-24", "2026-12-24", "2026-12-25"]
      .map((dateChecked, i) => award("T" + i, { dateChecked }));
    const groups = priorities(rows, DEFAULTS, today);
    expect(ids(groups.start).sort()).toEqual(["T0", "T2"]);
    expect(ids(groups.check).sort()).toEqual(["T1", "T3"]);
  });

  it("flags today's cutoff on a real award, then sets it aside when its first date passes", () => {
    const p: Preferences = { ...DEFAULTS, scope: "list", ids: ["P101"] };
    const due = priorities(browseListings, p, "2027-01-05");
    expect(due.start).toHaveLength(1);
    expect(due.start[0].left).toBe(0);
    expect(due.start[0].questions.join(" ")).toMatch(/today.*cutoff/i);
    expect(sessionPlan(due, 60).blocks).toMatchObject([{ kind: "review", minutes: 10 }]);
    const past = priorities(browseListings, { ...p, confirmed: p.ids }, "2027-01-06");
    expect(ids(past.later)).toEqual(p.ids);
    expect(sessionPlan(past, 60).blocks).toEqual([]);
  });

  it("sorts only the shortlisted awards by the selected goal and puts current confirmations first", () => {
    const rows = [
      award("T1", { type: "competition", value: "$20,000" }),
      award("T2", { type: "college-program", deadlineDate: "2027-01-05" }),
      award("T3"), award("T4", { deadlineDate: today, value: "Full tuition" }),
    ];
    const list: Preferences = {
      ...DEFAULTS, scope: "list", ids: ["T2", "T3", "T1", "T3", "T99"],
      estimates: { T1: 90, T2: 30, T3: 15, T4: 5 },
    };
    for (const [goal, first] of [["value", "T1"], ["soon", "T2"], ["quick", "T3"]] as const) {
      const ranked = priorities(rows, { ...list, goal }, today);
      expect(ids(ranked.start)[0]).toBe(first);
      expect(ids(ranked.start).sort()).toEqual(["T1", "T2", "T3"]);
      const confirmed = first === "T1" ? "T2" : "T1";
      const pinned = priorities(rows, { ...list, goal, confirmed: ["T4", confirmed] }, today);
      expect(ids(pinned.start)[0]).toBe(confirmed);
      expect(sessionPlan(pinned, 60).blocks[0].decision.row.id).toBe(confirmed);
    }
    expect(priorities(rows, { ...list, ids: [] }, today).start).toEqual([]);
  });
});

describe("planning a session", () => {
  it("reserves the upper estimate, credits prepared material and respects a student's own remaining time", () => {
    const row = award("T1", { apply: "Request recommendations and submit a 500-word essay." });
    const confirmed = { ...DEFAULTS, confirmed: [row.id] };
    const prepared = evaluate(row, { ...confirmed, ready: ["essay", "letter"] }, today);
    const minutes = prepared.effort.high;
    const original = priorities([row], { ...confirmed, minutes }, today);
    expect(original.start[0].cost).toBe(original.start[0].effort.high);
    expect(original.start[0].cost).toBeGreaterThan(minutes);
    expect(original.start[0].fits).toBe(false);
    expect(sessionPlan(original, minutes).blocks).toMatchObject([
      { kind: "begin", minutes, task: expect.stringMatching(/recommend/i) },
    ]);
    const ready = priorities([row], { ...confirmed, minutes, ready: ["essay", "letter"] }, today);
    expect(ready.start[0]).toMatchObject({ fits: true, cost: minutes });
    expect(sessionPlan(ready, minutes)).toMatchObject({ blocks: [{ kind: "work", minutes }], remaining: 0 });
    const custom = priorities([row], { ...confirmed, minutes, ready: ["essay"], estimates: { T1: 12 } }, today);
    expect(sessionPlan(custom, minutes)).toMatchObject({ blocks: [{ kind: "work", minutes: 12 }], remaining: minutes - 12 });
    expect(evaluate(row, { ...confirmed, estimates: { T1: 0 } }, today).cost).toBe(original.start[0].cost);
  });

  it("screens each provider once and counts one shared submission even after confirming multiple awards", () => {
    const journalism = priorities(browseListings, {
      ...DEFAULTS, scope: "list", ids: ["O1405", "O1411", "O1412"],
    }, today);
    expect(journalism.start).toHaveLength(3);
    const reviews = sessionPlan(journalism, 60).blocks;
    expect(reviews.map(b => b.kind)).toEqual(["review", "review"]);
    expect(new Set(reviews.map(b => b.decision.row.provider)).size).toBe(2);

    const shared = sharedApplications.find(group => group.ids.includes("C2092"))!;
    const shortlist = [...shared.ids, "O1405"];
    const confirmed = priorities(browseListings, {
      ...DEFAULTS, scope: "list", ids: shortlist, confirmed: shortlist,
      estimates: Object.fromEntries(shortlist.map(id => [id, 20])),
    }, today);
    expect(confirmed.start).toHaveLength(shortlist.length);
    const plan = sessionPlan(confirmed, 60, new Map(shared.ids.map(id => [id, shared.provider])));
    expect(plan.blocks.filter(b => shared.ids.includes(b.decision.row.id))).toHaveLength(1);
    expect(plan.blocks.some(b => b.decision.row.id === "O1405")).toBe(true);
    expect(plan.remaining).toBe(20);
  });

  it("accounts for every minute, including unusable remainders, and never reserves writing for unchecked awards", () => {
    const rows = ["T1", "T2", "T3", "T4"].map(id => award(id, { tags: ["essay"] }));
    for (const minutes of [5, 14, 15, 22, 60, 720]) {
      const groups = priorities(rows, { ...DEFAULTS, minutes }, today);
      const plan = sessionPlan(groups, minutes);
      expect(plan.blocks.every(b => b.kind === "review" && b.minutes >= 5 && b.minutes <= 10)).toBe(true);
      expect(plan.blocks.length).toBeLessThanOrEqual(3);
      expect(plan.remaining).toBeGreaterThanOrEqual(0);
      expect(plan.blocks.reduce((sum, b) => sum + b.minutes, plan.remaining)).toBe(minutes);
      if (minutes === 14) expect(plan.remaining).toBe(4);
      if (minutes === 60) expect(plan.blocks).toHaveLength(3);
    }
  });

  it("requires a fresh check and drops time overrides when the review date or catalog changes", () => {
    const row = award("T1");
    const available = new Set([row.id]);
    const p = { ...DEFAULTS, ids: [row.id], scope: "list", confirmed: [row.id], estimates: { T1: 12 } };
    const raw = JSON.stringify({ p, date: today, revision });
    function first(date: string, version: string) {
      const { p: restored } = restorePlan(raw, "", available, date, version);
      return sessionPlan(priorities([row], restored, date), restored.minutes).blocks[0];
    }
    expect(first(today, revision)).toMatchObject({ kind: "work", minutes: 12 });
    for (const block of [first("2026-12-24", revision), first(today, "new-revision")]) {
      expect(block).toMatchObject({ kind: "review", decision: { override: null, confirmed: false } });
    }
  });
});
