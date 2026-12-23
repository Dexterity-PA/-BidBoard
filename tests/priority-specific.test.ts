import { describe, expect, it } from "vitest";
import checks from "@/data/merit/priority-checks.json";
import routes from "@/data/merit/priority-routes.json";
import { browseListings } from "@/lib/merit/browse-data";
import { DEFAULTS, evaluate } from "@/lib/merit/priorities";
import { STAGES } from "@/lib/merit/priority-gates";

const today = "2026-12-23";
const byId = new Map(browseListings.map(row => [row.id, row]));
const prompts = checks.flatMap(group => group.ids.map(id => [id, group.check] as const));
const questions = new Map(prompts);

describe("award-specific screening questions", () => {
  it("keeps one short, source-backed question per award", () => {
    expect(questions.size).toBe(prompts.length);
    for (const [id, question] of prompts) {
      const row = byId.get(id);
      expect(row?.verified, id).toBe(true);
      expect(row?.sources[0], id).toMatch(/^https?:\/\//);
      expect(question, id).toContain("?");
      expect(question.length, id).toBeLessThanOrEqual(130);
      expect(question.trim(), id).toBe(question);
      expect(evaluate(row!, DEFAULTS, today).questions, id).toContain(question);
    }
  });

  it("gives every featured route a specific check and intentional audience", () => {
    expect(new Set(routes.map(route => route.id)).size).toBe(routes.length);
    for (const { id, reason, stages } of routes) {
      expect(questions.has(id), id).toBe(true);
      expect(stages.length, id).toBeGreaterThan(0);
      expect([...new Set(stages)], id).toEqual(stages);
      expect(stages.every(stage => stage !== "any" && Object.hasOwn(STAGES, stage)), id).toBe(true);
      expect(reason.trim(), id).not.toBe("");
      const decision = evaluate(byId.get(id)!, DEFAULTS, today);
      if (decision.lane === "start") expect(decision.why, id).toContain(reason);
    }
  });

  it("covers verified competitions including the ones whose portals open later", () => {
    const contests = browseListings.filter(row => row.type === "competition" &&
      row.verified && row.deadlineDate && row.deadlineDate >= today && row.dateChecked && row.dateChecked <= today);
    expect(contests.length).toBeGreaterThan(0);
    expect(contests.filter(row => !questions.has(row.id)).map(row => row.id)).toEqual([]);
    const closed = evaluate(byId.get("O747")!, DEFAULTS, today);
    expect(closed.lane).toBe("later");
    expect(closed.why.join(" ")).not.toContain(routes.find(route => route.id === "O747")!.reason);
  });

  it("puts mutually exclusive entries and earlier admission conditions ahead of drafting advice", () => {
    const first = (id: string) => evaluate(byId.get(id)!, DEFAULTS, today).questions[0];
    expect(first("P150")).toMatch(/AI Challenge/);
    expect(first("O1055")).toMatch(/essay contest/);
    expect(first("C1717")).toMatch(/Early Action by November 15/);
    expect(first("C1004")).toMatch(/December 1, 2026/);
    expect(first("C956")).toMatch(/January 15.*February 1/);
    expect(first("O1060")).toMatch(/in person.*admission/);
  });

  it("keeps a stale date ahead of any editorial prompt and never schedules it", () => {
    const id = "O2573";
    const held = evaluate({ ...byId.get(id)!, dateChecked: "2026-09-01" },
      { ...DEFAULTS, confirmed: [id] }, today);
    expect(held.lane).toBe("check");
    expect(held.confirmed).toBe(false);
    expect(held.questions[0]).toBe(held.hold);
    expect(held.questions).toContain(questions.get(id));
  });
});
