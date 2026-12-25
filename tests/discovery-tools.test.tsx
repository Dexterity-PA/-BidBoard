// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import StateDirectory from "@/app/scholarships/by-state/page";
import CatalogBrowser from "@/components/merit/CatalogBrowser";
import { getDetailListing, LISTINGS, stateTags, type MeritListing } from "@/lib/merit/catalog";
import { EMPTY_PROFILE, matchListing, STATES } from "@/lib/merit/match";
import { parseSearch, searchPath, searchWords } from "@/lib/merit/search";
import { resultsCSV } from "@/lib/merit/export-results";
import { publicCalendarAwards } from "@/lib/merit/public-calendar";
import { SITE_URL } from "@/lib/merit/site";

vi.mock("@/components/merit/SiteChrome", () => ({ SiteHeader: () => null, SiteFooter: () => null }));
vi.mock("@/components/merit/useLocalDate", () => ({ useLocalDate: () => "2026-12-29" }));

afterEach(() => { cleanup(); window.localStorage.clear(); window.history.replaceState({}, "", "/"); });

it("links every state and D.C. to its actual awards and includes each in structured data once", { timeout: 20_000 }, () => {
  const { container } = render(<StateDirectory />);
  const tiles = within(screen.getByRole("navigation", { name: "State map" })).getAllByRole("link");
  expect(tiles).toHaveLength(51);
  const cells = new Set(tiles.map(tile => tile.style.gridColumn + "-" + tile.style.gridRow));
  expect(cells.size).toBe(51);
  const expected = new Map<string, Set<string>>();
  for (const listing of LISTINGS) {
    for (const state of stateTags(listing)) {
      if (!expected.has(state)) expected.set(state, new Set());
      expected.get(state)!.add(listing.slug);
    }
  }
  for (const [code] of STATES.filter(([code]) => code !== "XX")) {
    const region = document.getElementById(code)!;
    const links = [...region.querySelectorAll("li a")].map(a => a.getAttribute("href")!.split("/").at(-1));
    expect(links.length).toBeGreaterThan(0);
    expect(new Set(links)).toEqual(expected.get(code));
    expect(tiles.some(tile => tile.getAttribute("href") === "#" + code)).toBe(true);
  }
  const switcher = within(screen.getByRole("group", { name: "Map coverage" }));
  fireEvent.click(switcher.getByRole("button", { name: "Statewide only" }));
  expect(tiles.every(tile => tile.getAttribute("href")?.endsWith("#statewide"))).toBe(true);
  expect(tiles.find(tile => tile.textContent === "DC")?.getAttribute("href")).toBe("/scholarships/by-state/district-of-columbia#statewide");
  fireEvent.click(switcher.getByRole("button", { name: "All listings" }));
  expect(tiles.every(tile => tile.getAttribute("href") === "#" + tile.textContent)).toBe(true);
  const schema = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
  const items = schema["@graph"][0].mainEntity.itemListElement;
  const urls = items.map((item:{url:string}) => item.url);
  expect(new Set(urls).size).toBe(items.length);
  expect(urls.every((url:string) => getDetailListing(url.split("/").at(-1)!)?.status !== "excluded")).toBe(true);
});

it("keeps location exceptions discoverable without ruling out nonresidents", () => {
  const denver = LISTINGS.find(l => l.id === "S144")!;
  expect(stateTags(denver)).toContain("CO");
  expect(matchListing(denver, {...EMPTY_PROFILE, state: "IL"}).verdict).toBe("check");
  const california = LISTINGS.find(l => l.id === "O1002")!;
  expect(stateTags(california)).toEqual(expect.arrayContaining(["OR","CA"]));
  expect(matchListing(california,{ ...EMPTY_PROFILE, state:"WA" }).verdict).not.toBe("no");
});

it("keeps deposit and transcript update milestones out of the application calendar", () => {
  const awards = publicCalendarAwards("2026-12-29");
  expect(awards.some(l => /^(c1074|c1104|c1117)-/.test(l.slug))).toBe(false);
  expect(awards.find(l => l.slug.startsWith("c960-"))?.day).toBe("2027-01-15");
});

it("round-trips supported relative dates and gives them precedence over a conflicting month", () => {
  for (const days of [7,30,90]) {
    const initial = parseSearch({days: String(days), month:"2027-01"});
    expect(initial.month).toBe("");
    expect(searchPath(initial)).toBe("/scholarships?days=" + days);
  }
  expect(searchPath(parseSearch({days:"1e2", profile:"secret"}))).toBe("/scholarships");
  expect(searchWords("STEM Scholarships")).toEqual(["stem","scholarship"]);
});

it("filters from today across a year boundary and lets a visitor remove a selection", () => {
  const rows = ["2026-12-28","2026-12-29","2027-01-04","2027-01-05",null].map((deadlineDate,i): MeritListing => ({
    ...LISTINGS[0], deadlineDate, deadline:"", name:"Award " + i, id:"T"+i, slug:"t"+i, status:"live", tags:["state:OR"],
  }));
  render(<CatalogBrowser listings={rows} initial={{state:"OR",hideClosed:false}} />);
  const button=screen.getByRole("button",{name:"Next 7 days"});
  fireEvent.click(button);
  expect(screen.getByText("2 listings")).toBeTruthy();
  expect(screen.getByText("Award 1")).toBeTruthy();
  expect(screen.getByText("Award 2")).toBeTruthy();
  expect(screen.queryByText("Award 3")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Remove filter Oregon"}));
  expect((screen.getByLabelText("State-specific awards") as HTMLSelectElement).value).toBe("");
  fireEvent.change(screen.getByLabelText("Deadline month"),{target:{value:"2027-01"}});
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByText("Award 3")).toBeTruthy();
  expect(screen.queryByText("Award 1")).toBeNull();
});

it("exports the entire filtered set with public links, escaped names and no private data", () => {
  const listing = { ...LISTINGS[0], name: ' =1+1', provider: 'A "quoted", name', notes:"excluded note", slug:"example", tags:["hidden"] };
  const csv = resultsCSV([listing,...LISTINGS.slice(0,60)]);
  expect(csv.split("\r\n").filter(Boolean)).toHaveLength(62);
  expect(csv).toContain("'=1+1");
  expect(csv).toContain('A ""quoted"", name');
  expect(csv).toContain(SITE_URL+"/scholarships/example");
  expect(csv).not.toContain("excluded note");
});
