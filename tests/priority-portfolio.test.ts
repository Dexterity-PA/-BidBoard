import { describe, expect, it } from "vitest";
import forms from "@/data/merit/shared-applications.json";
import { browseListings } from "@/lib/merit/browse-data";
import { DEFAULTS, evaluate, sessionPlan, type Decision } from "@/lib/merit/priorities";
import { finishFirst, incompatible } from "@/lib/merit/priority-portfolio";

const rows = new Map(browseListings.map(row => [row.id, row]));
const shared = new Map(forms.flatMap(group => group.ids.map(id => [id, group.provider] as const)));
const ids = (items: Decision[]) => items.map(d => d.row.id);

// Model a shortlist in the student's existing priority order with their own
// estimates of remaining work. The planner still checks every underlying row.
function choice(id: string, cost: number) {
  return evaluate(rows.get(id)!, {
    ...DEFAULTS, confirmed: [id], estimates: { [id]: cost },
  }, "2026-12-23");
}

describe("Finish more", () => {
  it("fits three full applications where starting the first leaves only five minutes", () => {
    const ranked = [
      choice("O1411", 55), choice("O1405", 25), choice("O1412", 20), choice("P016", 15),
    ];
    const original = ids(ranked);
    Object.freeze(ranked);
    const start = finishFirst(ranked, 60, shared);
    expect(ids(ranked)).toEqual(original);
    expect(ids(start)).toEqual(["O1405", "O1412", "P016", "O1411"]);
    const plan = sessionPlan({ start, check: [], later: [] }, 60, shared);
    expect(plan.remaining).toBe(0);
    expect(plan.blocks.map(b => [b.kind, b.minutes])).toEqual([["work", 25], ["work", 20], ["work", 15]]);
    expect(start.every(d => ranked.includes(d))).toBe(true);
  });

  it("breaks equal-count ties in rank order, keeping spare time instead of displacing a priority", () => {
    const ranked = [
      choice("O1412", 40), choice("P016", 30), choice("O1411", 10),
      choice("O1405", 20), choice("P014", 5),
    ];
    const start = finishFirst(ranked, 60, shared);
    expect(ids(start)).toEqual(["O1412", "O1411", "P014", "P016", "O1405"]);
    expect(sessionPlan({ start, check: [], later: [] }, 60, shared).remaining).toBe(5);
    expect(ids(finishFirst(ranked, 720, shared))).toEqual(ids(ranked));
  });

  it("chooses a compatible shared form and retains independent submissions to one provider", () => {
    const ranked = [
      choice("C2092", 45), choice("C2093", 10), choice("C2094", 10),
      choice("O1411", 25), choice("O1412", 25),
    ];
    expect(ranked[3].row.provider).toBe(ranked[4].row.provider);
    expect(shared.get("C2092")).toBeTruthy();
    const start = finishFirst(ranked, 60, shared);
    expect(ids(start)).toEqual(["C2093", "O1411", "O1412", "C2092", "C2094"]);
    expect(sessionPlan({ start, check: [], later: [] }, 60, shared).blocks.every(b => b.kind === "work")).toBe(true);
  });

  it("reconsiders both Stossel options, leaving room for the compatible video contest", () => {
    expect(incompatible("P150", "O1055")).toBe(true);
    expect(incompatible("O1055", "P150")).toBe(true);
    expect(incompatible("P150", "O1056")).toBe(false);
    expect(incompatible("O1055", "O1056")).toBe(false);
    const ranked = [
      choice("P150", 35), choice("O1055", 10), choice("O1056", 15), choice("P016", 30),
    ];
    expect(ids(finishFirst(ranked, 60, shared))).toEqual(["O1055", "O1056", "P016", "P150"]);
    expect(ids(finishFirst(ranked, 80, shared))).toEqual(["P150", "O1056", "P016", "O1055"]);
  });

  it("uses remaining minutes directly and excludes every unconfirmed or unavailable choice", () => {
    const ranked = [
      choice("O1405", 65), { ...choice("O1411", 5), confirmed: false },
      { ...choice("O1412", 5), skipped: true }, { ...choice("P014", 5), hold: "Check date" },
      { ...choice("P016", 5), conflict: "Ineligible" }, choice("C2092", 45),
    ];
    expect(ids(finishFirst(ranked, 44, shared))).toEqual(ids(ranked));
    expect(ids(finishFirst(ranked, 45, shared))).toEqual(["C2092", ...ids(ranked.slice(0, -1))]);
    expect(finishFirst([], 5, shared)).toEqual([]);
  });

  it("matches exhaustive feasible subsets across budgets and interleaved shared forms", () => {
    const ranked = [
      choice("P150", 20), choice("C2092", 50), choice("O1411", 30), choice("O1055", 10),
      choice("C2093", 15), choice("O1056", 55), choice("O1412", 35),
    ];
    const plans: number[][] = [];
    for (let mask = 0; mask < 2 ** ranked.length; mask++) {
      const picks = ranked.flatMap((_, i) => (mask & (1 << i)) ? [i] : []);
      if (picks.length > 3 || (picks.includes(0) && picks.includes(3)) || (picks.includes(1) && picks.includes(4))) continue;
      plans.push(picks);
    }
    plans.sort((a, b) => b.length - a.length || a.join("").localeCompare(b.join("")));
    for (let budget = 5; budget <= 160; budget += 5) {
      const chosen = plans.find(picks => picks.reduce((sum, i) => sum + ranked[i].cost, 0) <= budget)!;
      const expected = [...chosen.map(i => ranked[i]), ...ranked.filter((_, i) => !chosen.includes(i))];
      expect(ids(finishFirst(ranked, budget, shared)), String(budget)).toEqual(ids(expected));
    }
  });
});
