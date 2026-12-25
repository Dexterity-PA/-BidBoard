import { expect, it } from "vitest";
import sources from "@/data/merit/state-programs.json";
import { STATE_GUIDES } from "@/lib/merit/local-guides";
import { STATES } from "@/lib/merit/match";
import { getScholarshipTopic } from "@/lib/merit/topics";
import { STATE_PROGRAMS, publicPrograms, statewidePrograms } from "@/lib/merit/state-programs";
import { LISTINGS } from "@/lib/merit/catalog";

it("links official state aid offices and individual guides for all 50 states and D.C.", () => {
  const expected = new Set(STATES.map(([code]) => code).filter(code => code !== "XX"));
  expect(sources).toHaveLength(51);
  expect(new Set(STATE_GUIDES.map(g => g.code))).toEqual(expected);
  expect(new Set(STATE_PROGRAMS.keys())).toEqual(expected);
  for (const guide of STATE_GUIDES) {
    const { agency, tip, url, public: government, independent } = guide.programs;
    expect(agency.trim().length).toBeGreaterThan(3);
    expect(tip.length).toBeGreaterThan(35);
    expect(new URL(url).protocol).toBe("https:");
    const ids = [...government, ...independent];
    expect(new Set(ids).size).toBe(ids.length);
    const members = new Set(guide.awards.map(r => r.id));
    expect(ids.filter(id => !members.has(id)), guide.code).toEqual([]);
  }
});

it("distinguishes statewide sponsors from state government and single-school listings", () => {
  const state = getScholarshipTopic("statewide-scholarships")!;
  const govt = getScholarshipTopic("state-aid-programs")!;
  expect(new Set(LISTINGS.filter(state.includes).map(x => x.id))).toEqual(statewidePrograms);
  expect(new Set(LISTINGS.filter(govt.includes).map(x => x.id))).toEqual(publicPrograms);
  expect(publicPrograms.has("S001")).toBe(true);
  expect(statewidePrograms.has("O5700")).toBe(false);
  expect([...publicPrograms].every(id => statewidePrograms.has(id))).toBe(true);
});
