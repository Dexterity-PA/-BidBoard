import { describe, expect, it, vi } from "vitest";
import { analyticsPath } from "@/lib/analytics/shared";
import { LISTINGS } from "@/lib/merit/catalog";
import { EMPTY_PROFILE } from "@/lib/merit/match";
import { DEFAULTS, type Preferences } from "@/lib/merit/priorities";
import {
  effortRange, formatMinutes, isIndividual, MAX_MINUTES, MIN_MINUTES,
  PRIORITY_LIMIT, PRIORITY_PATH, priorityPath, readPriorityLink, validMinutes,
} from "@/lib/merit/priority-path";
import { cleanProfile, restorePlan } from "@/lib/merit/priority-session";

const publicIds = LISTINGS.map(row => row.id);
const catalog = new Set(publicIds);
const available = new Set(["C017A", "O101", "O102", "O103", "O104", "O105"]);
const date = "2027-01-01";
const revision = "catalog-a";
const preferences: Preferences = {
  profile: { state: "AZ", citizenship: "pr", field: "engineering", gpa: 3.75 },
  scope: "all", stage: "senior", goal: "quick", minutes: 90, ready: ["essay", "transcript"],
  ids: ["O102", "C017A"], confirmed: ["O102"], skipped: ["O103"], estimates: { O102: 25 },
};
const save = (p: unknown) => JSON.stringify({ date, revision, p });
const restore = (raw: string | null, hash = "") => restorePlan(raw, hash, available, date, revision);

describe("priority links", () => {
  it(`round-trips all ${publicIds.length} public award IDs, including letter suffixes`, () => {
    expect(catalog.has("C017A")).toBe(true);
    expect(PRIORITY_LIMIT).toBe(40);
    for (let offset = 0; offset < publicIds.length; offset += PRIORITY_LIMIT) {
      const ids = publicIds.slice(offset, offset + PRIORITY_LIMIT);
      const url = new URL(priorityPath(ids), "https://meritously.com");
      expect(url.search).toBe("");
      expect(readPriorityLink(url.hash, catalog)).toEqual({ ids, hasList: true, skipped: false, minutes: undefined });
    }
  });

  it("keeps first-choice order, deduplicates before limiting and flags incoming overflow", () => {
    const ids = publicIds.slice(0, PRIORITY_LIMIT + 1);
    const expected = ids.slice(0, PRIORITY_LIMIT);
    expect(priorityPath([ids[0].toLowerCase(), ...ids])).toBe(PRIORITY_PATH + "#awards=" + expected.join(","));
    expect(readPriorityLink("#awards=" + ids.join(","), catalog)).toMatchObject({ ids: expected, skipped: true });
    expect(restorePlan(save({ ids: [ids[0], ...ids] }), "", catalog, date, revision).p.ids).toEqual(expected);
  });

  it("only shares IDs and the optional budget and measures only the bare route", () => {
    const path = priorityPath(["c017a", "O101", "a@b.com", "O102&state=AZ", "X1#minutes=5", "3.75"], 120);
    expect(path).toBe("/scholarships/prioritize#awards=C017A,O101&minutes=120");
    expect(analyticsPath(path)).toBeNull();
    expect(analyticsPath("#awards=C017A,O101&minutes=120")).toBeNull();
    expect(analyticsPath(PRIORITY_PATH + "?awards=O101")).toBeNull();
    expect(analyticsPath(PRIORITY_PATH)).toBe(PRIORITY_PATH);
    expect(priorityPath()).toBe(PRIORITY_PATH);
    expect(priorityPath([], 30)).toBe(PRIORITY_PATH + "#minutes=30");
  });

  it("filters unknown and malformed IDs from repeated, escaped and mixed-case award fields", () => {
    const hash = "#awards=c017a%2Co102,O102,O999&awards=O101,%3Cimg%3E,%ZZ,__proto__,O102%26minutes%3D5";
    expect(readPriorityLink(hash, available)).toEqual({
      ids: ["C017A", "O102", "O101"], hasList: true, skipped: true, minutes: undefined,
    });
    expect(readPriorityLink("#random=text", available)).toMatchObject({ ids: [], hasList: false, skipped: false });
    expect(readPriorityLink("#awards=", available)).toMatchObject({ ids: [], hasList: true, skipped: true });
  });

  it("does not turn a truncated ID into a different award", () => {
    const prefix = "#ignored=".padEnd(2048 - "&awards=O101".length, "x");
    expect(readPriorityLink(prefix + "&awards=O101A", available)).toMatchObject({ ids: [], skipped: true });
  });

  it("checks whole-minute limits on links, estimates and the session budget", () => {
    expect([MIN_MINUTES, MAX_MINUTES]).toEqual([5, 720]);
    for (const minutes of [5, 61, 720]) {
      expect(validMinutes(minutes)).toBe(true);
      expect(readPriorityLink("#minutes=" + minutes, available).minutes).toBe(minutes);
      expect(restore(save({ minutes, estimates: { O101: minutes } })).p).toMatchObject({ minutes, estimates: { O101: minutes } });
    }
    for (const minutes of [-1, 0, 4, 60.5, 721, NaN, Infinity]) {
      expect(priorityPath([], minutes)).toBe(PRIORITY_PATH);
      expect(readPriorityLink("#minutes=" + minutes, available).minutes).toBeUndefined();
      expect(restore(save({ minutes, estimates: { O101: minutes } })).p).toMatchObject({ minutes: DEFAULTS.minutes, estimates: {} });
    }
    for (const nonNumber of ["60", true, [10], {}, null]) expect(validMinutes(nonNumber)).toBe(false);
  });

  it("formats minute and hour ranges and excludes directories, bundles and retired rows", () => {
    expect([5, 60, 95].map(formatMinutes)).toEqual(["5 min", "1 hr", "1 hr 35 min"]);
    expect(effortRange({ low: 15, high: 15 })).toBe("15 min");
    expect(effortRange({ low: 15, high: 90 })).toBe("15–90 min");
    expect(effortRange({ low: 30, high: 120 })).toBe("30 min – 2 hr");
    const base = { ...LISTINGS[0], tags: [] };
    expect(isIndividual({ ...base, status: "live" })).toBe(true);
    expect(isIndividual({ ...base, status: "directory" })).toBe(false);
    expect(isIndividual({ ...base, status: "excluded" })).toBe(false);
    expect(isIndividual({ ...base, status: "live", tags: ["needs-split"] })).toBe(false);
  });
});

describe("priority session restoration", () => {
  it("works with absent local storage and recovers bad saves without discarding valid links", () => {
    vi.stubGlobal("localStorage", undefined);
    try {
      for (const raw of [null, "", "{", "null", "42", "[]", '{"p":false}', '{"p":{"ids":"O101","ready":{}}}']) {
        expect(restore(raw)).toEqual({ p: DEFAULTS, skipped: false });
        expect(restore(raw, "#awards=c017a&minutes=20")).toEqual({
          p: { ...DEFAULTS, scope: "list", ids: ["C017A"], minutes: 20 }, skipped: false,
        });
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("expires confirmations and estimates on either a new day or a catalog revision", () => {
    expect(restore(save(preferences))).toEqual({ p: preferences, skipped: false });
    const expired = { ...preferences, confirmed: [], estimates: {} };
    for (const [day, version] of [["2027-01-02", revision], [date, "catalog-b"]]) {
      expect(restorePlan(save(preferences), "", available, day, version).p).toEqual(expired);
    }
    expect(restore(JSON.stringify({ p: preferences })).p).toEqual(expired);
  });

  it("keeps local answers private when accepting shared lists and optional time presets", () => {
    const raw = save(preferences);
    const extra = "&state=WA&citizenship=citizen&gpa=4&field=arts&goal=soon&stage=graduate&ready=aid&confirmed=O101&skipped=O102&estimates=O101";
    expect(restore(raw, "#minutes=55" + extra)).toEqual({ p: { ...preferences, minutes: 55 }, skipped: false });
    expect(restore(raw, "#awards=O101&minutes=9999" + extra)).toEqual({
      p: { ...preferences, scope: "list", ids: ["O101"] }, skipped: false,
    });
    expect(restore(raw, "#awards=O999")).toEqual({ p: { ...preferences, scope: "list", ids: [] }, skipped: true });
  });

  it("retains only current IDs, known readiness flags and finite valid estimates", () => {
    const raw = save({
      ...preferences, ids: [false, "O999", "O102", "O102"], confirmed: ["O102", "O999", "O102"],
      skipped: ["O103", null, "O103", "O999"], ready: ["essay", "unknown", "essay", "transcript", "__proto__"],
      estimates: { O101: 0, O102: 25, O103: "120", O104: 20.5, O105: 721, O999: 5, constructor: 15 },
      notes: "private text",
    });
    expect(restore(raw)).toEqual({ p: { ...preferences, ids: ["O102"] }, skipped: false });
  });

  it("limits profile data to valid choices, including both GPA endpoints", () => {
    expect(cleanProfile(null)).toEqual(EMPTY_PROFILE);
    for (const gpa of [0, 4]) {
      const profile = { ...preferences.profile, state: "XX", gpa };
      expect(cleanProfile(profile)).toEqual(profile);
    }
    for (const gpa of [-0.01, 4.01, NaN, Infinity]) expect(cleanProfile({ gpa }).gpa).toBeNull();
    const raw = save({ profile: { state: "ZZ", citizenship: "constructor", field: "__proto__", gpa: "4", notes: "private" },
      stage: "toString", goal: "constructor", scope: "__proto__", minutes: "10" });
    expect(restore(raw).p).toEqual(DEFAULTS);
  });

  it("rejects structured values that coerce to valid profile and preference keys", () => {
    const raw = save({
      profile: { field: ["math"], citizenship: ["citizen"], gpa: [4], state: ["CA"] },
      scope: ["list"], stage: ["senior"], goal: ["value"], minutes: 45,
    });
    expect(restore(raw).p).toEqual({ ...DEFAULTS, minutes: 45 });
  });
});
