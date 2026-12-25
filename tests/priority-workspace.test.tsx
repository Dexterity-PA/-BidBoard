// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Planner from "@/app/scholarships/prioritize/Planner";
import { browseListings } from "@/lib/merit/browse-data";
import { DEFAULTS, materialChoices, priorities, readyFor, sessionPlan } from "@/lib/merit/priorities";

vi.mock("@/components/merit/useLocalDate", () => ({ useLocalDate: () => "2026-12-23" }));
const ids = ["O1405", "O1411", "O1412"];
const rows = browseListings.filter(r => ids.includes(r.id));
const first = () => document.querySelector("article[data-award]")?.getAttribute("data-award");
const card = (id: string) => within(document.querySelector<HTMLElement>('[data-award="' + id + '"]')!);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
  history.replaceState(null, "", "/");
});

it("moves only the award with a usable draft up, remembers its new workload and rechecks profile changes", async () => {
  history.replaceState(null, "", "/scholarships/prioritize#awards=O1405,O1411,O1412&minutes=120");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ revision: "r1", listings: rows })));
  const renderPlan = () => render(<Planner revision="r1" total={rows.length}/>);
  const view = renderPlan();
  const time = await screen.findByLabelText("Custom minutes");
  expect((time as HTMLInputElement).value).toBe("120");
  await waitFor(() => expect(location.hash).toBe(""));
  expect(first()).toBe("O1411");
  fireEvent.click(card("O1412").getByText(/Why this order/));
  fireEvent.click(card("O1412").getByLabelText(/Essay drafts/));
  expect(first()).toBe("O1412");
  expect((card("O1411").getByLabelText(/Essay drafts/) as HTMLInputElement).checked).toBe(false);
  expect((card("O1412").getByLabelText(/Essay drafts/) as HTMLInputElement).checked).toBe(true);
  fireEvent.click(card("O1412").getByRole("button", {name: /I meet the rules/}));
  expect(card("O1412").getByText(/First work session only/)).toBeTruthy();
  expect(screen.getByLabelText("120 of 120 minutes planned")).toBeTruthy();
  view.unmount();
  renderPlan();
  await screen.findByText("Undo confirmation");
  expect(first()).toBe("O1412");
  expect((card("O1412").getByLabelText(/Essay drafts/) as HTMLInputElement).checked).toBe(true);
  fireEvent.change(screen.getByLabelText("Home state"), { target: { value: "AZ" } });
  expect(screen.queryByText("Undo confirmation")).toBeNull();
  expect(screen.getByLabelText("20 of 120 minutes planned")).toBeTruthy();
});

it("isolates a draft exception from global materials and recomputes the time range", () => {
  const preferences = { ...DEFAULTS, scope: "list" as const, ids, minutes: 120 };
  const draft = { ...preferences, byAward: { O1412: { essay: true } } };
  const before = priorities(rows, preferences, "2026-12-23");
  const after = priorities(rows, draft, "2026-12-23");
  const cost = (g: typeof before) => Object.fromEntries(g.start.map(d => [d.row.id, d.cost]));
  expect(sessionPlan(before, 120).blocks[0].decision.row.id).toBe("O1411");
  expect(sessionPlan(after, 120).blocks[0].decision.row.id).toBe("O1412");
  expect(cost(after)).toEqual({ ...cost(before), O1412: cost(before).O1412 - 80 });
  expect(materialChoices(after.start[0].row, draft)).toContainEqual({key:"essay", on:true, minutes:80});
  const exception = { ...preferences, ready: ["essay" as const], byAward: { O1411: { essay: false } } };
  expect(readyFor("O1411", exception)).toEqual([]);
  expect(readyFor("O1412", exception)).toEqual(["essay"]);
});

it("rejects an outdated catalogue and loads a matching revision after a retry", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json({ revision:"r0", listings:rows }))
    .mockResolvedValueOnce(Response.json({ revision:"r1", listings:rows })));
  render(<Planner revision="r1" total={rows.length}/>);
  fireEvent.click(await screen.findByText("Try again"));
  await screen.findByLabelText("Custom minutes");
  expect(screen.queryByText("Try again")).toBeNull();
});
