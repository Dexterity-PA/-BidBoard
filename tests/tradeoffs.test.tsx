// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Tradeoffs from "@/components/merit/Tradeoffs";
import { browseListings } from "@/lib/merit/browse-data";
import { DEFAULTS, evaluate, priorities } from "@/lib/merit/priorities";
import type { BrowseListing } from "@/lib/merit/search";
import { tradeoff } from "@/lib/merit/tradeoffs";

const date = "2026-12-23";
const rows = new Map(browseListings.map(row => [row.id, row]));
function choice(id: string, cost: number, changes: Partial<BrowseListing> = {}, confirmed = false) {
  return evaluate({
    id, name: "Example " + id, slug: "award-" + id, provider: "Foundation " + id,
    value: "$1,500", type: "scholarship", tags: [], verified: true, status: "live",
    dateChecked: date, deadlineDate: "2027-01-01", deadline: "", apply: "Apply online.",
    eligibility: "", notes: "", sources: ["https://example.org/" + id], ...changes,
  }, { ...DEFAULTS, estimates: { [id]: cost }, confirmed: confirmed ? [id] : [] }, date);
}
const a = choice("A1", 20);
const b = choice("B1", 55);
const c = choice("C1", 75);
afterEach(cleanup);

describe("priority tradeoffs", () => {
  it("distinguishes a true tie from the difference made by a prepared draft", () => {
    const ids = ["O1411", "O1412"];
    const awards = ids.map(id => rows.get(id)!);
    const prefs = { ...DEFAULTS, scope: "list" as const, minutes: 120, ids };
    const before = priorities(awards, prefs, date).start;
    const after = priorities(awards, { ...prefs, byAward: { O1412: { essay: true } } }, date).start;
    expect(tradeoff(before[0], before[1], 120, "balanced").headline).toMatch(/Tied/);
    expect(after[0].row.id).toBe("O1412");
    const diff = tradeoff(after[0], after[1], 120, "balanced");
    expect(diff.time).toContain("1 hr 20 min less");
    expect(diff.time).toContain("another 3 hr 20 min");
    expect(diff.reason).toContain("Materials you already have");
    expect(diff.task).toContain("Essay");
  });

  it("uses student estimates, including the full budget and a useful smaller gap", () => {
    expect(tradeoff(a, c, 60, "quick").time).toContain("10 min check of B");
    expect(tradeoff(b, a, 20, "quick", false).time).toContain("B takes 35 min less");
    expect(tradeoff(a, b, 20, "quick").time).toContain("full session");
    expect(tradeoff(a, b, 19, "quick").time).toContain("another 1 min");
    expect(tradeoff(a, b, 25, "quick").time).toContain("B needs another 30 min");
    expect(tradeoff(a, b, 25, "quick").time).not.toContain("10 min check");
  });

  it("handles unequal dates, fees, caps and award bands without comparing unknown dollars", () => {
    const today = choice("A5", 20, { deadlineDate: date });
    const tomorrow = choice("A6", 20, { deadlineDate: "2026-12-24" });
    const soon = tradeoff(tomorrow, today, 90, "soon", false);
    expect(soon.headline).toBe("Earlier by 1 day");
    expect(soon.dates).toContain("B has a listed date 1 day earlier");
    expect(soon.dates).toContain("today");
    expect(tradeoff(a, choice("B2", 20, { tags: ["fee"] }), 60, "balanced").reason).toContain("waivers for B");
    const capped = choice("B2", 20, { value: "Up to $50,000" });
    const clear = choice("C3", 20, { value: "$5,000" });
    expect(tradeoff(clear, capped, 60, "value").reason).toContain("uncertain");
    expect(tradeoff(clear, a, 60, "value").headline).toContain("$5,000 or $1,500");
  });

  it("recognizes shared forms, entry restrictions and scheduling choices", () => {
    const real = (id: string) => evaluate(rows.get(id)!, DEFAULTS, date);
    const shared = tradeoff(real("C2092"), real("C2093"), 120, "balanced");
    expect(shared.time).toContain("once");
    expect(shared.common?.source).toMatch(/^https:/);
    const exclusive = tradeoff(real("P150"), real("O1055"), 300, "balanced");
    expect(exclusive.headline).toContain("only one");
    expect(exclusive.time).not.toContain("10 min check");
    const quick = choice("A2", 20, {}, true);
    const high = choice("A3", 55, { value: "$20,000" }, true);
    expect(tradeoff(quick, high, 60, "balanced", true, true).reason).toContain("fit more confirmed applications");
    expect(tradeoff(quick, b, 60, "balanced").reason).toContain("confirmed A");
  });

  it("never treats an unfinished original project as spare time", () => {
    const unfinished = evaluate({ ...a.row, id: "F1", type: "competition", tags: ["creative-work"] }, DEFAULTS, date);
    expect(unfinished.extraWork).toBe(true);
    const diff = tradeoff(b, unfinished, 120, "quick");
    expect(diff.reason).toContain("still needs original work");
    expect(diff.time).toContain("original work for B");
    render(<Tradeoffs ranked={[b, unfinished]} minutes={120} goal="quick"/>);
    fireEvent.click(screen.getByText("Compare tradeoffs"));
    expect(screen.getByText("Original work excluded")).toBeTruthy();
    expect(screen.getAllByText(/to spare/)).toHaveLength(1);
  });

  it("explains why a suitably matched award can outrank a faster application", () => {
    const local = choice("G1", 55);
    const invitation = choice("G2", 15, { tags: ["invitation-only"] });
    expect(tradeoff(local, invitation, 60, "quick").reason).toContain("first in your search");
  });
});

describe("tradeoff controls", () => {
  it("compares the top two by default, preserves distinct picks and follows new priorities after reset", () => {
    const view = render(<Tradeoffs ranked={[a,b,c]} minutes={60} goal="quick"/>);
    const summary = screen.getByText("Compare tradeoffs");
    expect(summary.closest("details")?.open).toBe(false);
    fireEvent.click(summary);
    const select = (slot: string) => screen.getByLabelText("Option " + slot) as HTMLSelectElement;
    expect([select("A").value, select("B").value]).toEqual(["A1", "B1"]);
    fireEvent.change(select("B"), {target: {value: "C1"}});
    expect(screen.getByText("15 min over budget")).toBeTruthy();
    fireEvent.change(select("A"), {target: {value: "C1"}});
    expect([select("A").value, select("B").value]).toEqual(["C1", "A1"]);
    expect(screen.getByText(/B takes 55 min less/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", {name: "Follow top two"}));
    view.rerender(<Tradeoffs ranked={[b,a,c]} minutes={90} goal="balanced"/>);
    expect([select("A").value, select("B").value]).toEqual(["B1", "A1"]);
    expect(screen.getByRole("link", {name: "Official rules for Example B1"}).getAttribute("href")).toBe("https://example.org/B1");
  });

  it("limits options, ignores duplicates and holds, and handles a selection disappearing", () => {
    const extra = Array.from({length: 55}, (_, i) => choice("D" + i, 45));
    const held = choice("E1", 20, {verified: false});
    const view = render(<Tradeoffs ranked={[a,b,c,...extra]} minutes={70} goal="soon"/>);
    fireEvent.click(screen.getByText("Compare tradeoffs"));
    const select = screen.getByLabelText("Option A") as HTMLSelectElement;
    expect(select.options).toHaveLength(40);
    fireEvent.change(select, {target: {value: "D6"}});
    view.rerender(<Tradeoffs ranked={[held,a,a,c]} minutes={60} goal="quick"/>);
    expect(select.value).toBe("A1");
    expect(select.options).toHaveLength(2);
    view.rerender(<Tradeoffs ranked={[held,c]} minutes={60} goal="quick"/>);
    expect(screen.queryByText("Compare tradeoffs")).toBeNull();
  });
});
