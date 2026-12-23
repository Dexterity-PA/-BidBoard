// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import CatalogBrowser from "@/components/merit/CatalogBrowser";
import BrowsePage from "@/app/scholarships/page";
import { EFFORT_NOTE, estimateEffort } from "@/lib/merit/effort";
import { effortRange } from "@/lib/merit/priority-path";
import { EMPTY_PROFILE, saveProfile } from "@/lib/merit/match";
import type { MeritListing } from "@/lib/merit/listing";

vi.mock("@/components/merit/SiteChrome", () => ({ SiteHeader: () => null, SiteFooter: () => null }));
afterEach(() => { cleanup(); localStorage.clear(); });

const essay: MeritListing = {
  id: "O123", slug: "coast", name: "Coast Award", provider: "Coast Foundation",
  type: "scholarship", status: "live", value: "$2,000", deadline: "Check with the provider.", deadlineDate: null,
  apply: "Write a 500-word essay and request two recommendations.", eligibility: "Seniors", notes: "",
  tags: ["essay", "recommendations"], sources: ["https://example.org/award"],
};
const college: MeritListing = {
  ...essay, id: "C456", slug: "bay", name: "Bay Award", provider: "Bay College", type: "college-program",
  apply: "Apply for admission.", tags: ["automatic-consideration"], deadlineDate: "2099-12-30",
};
const directory: MeritListing = { ...essay, id: "O125", slug: "directory", name: "Award Directory", status: "directory" };
const group: MeritListing = { ...essay, id: "O126", slug: "group", name: "Grouped Awards", tags: ["needs-split"] };
const url = "/scholarships/prioritize";

it("offers the full catalog while the current results are still loading", async () => {
  const html = renderToStaticMarkup(await BrowsePage({ searchParams: Promise.resolve({ q: "O123" }) }));
  expect(html).toContain('href="/scholarships/prioritize"');
  expect(html).not.toContain("#awards=");
  const { rerender } = render(<CatalogBrowser listings={[essay]} initial={{}} pendingCount={65} />);
  expect((screen.getByRole("button", { name: "Prioritize results" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.queryByRole("link", { name: /Prioritize/ })).toBeNull();
  rerender(<CatalogBrowser listings={[essay, college]} initial={{}} />);
  expect(screen.getByRole("link", { name: "Prioritize 2 results" }).getAttribute("href")).toBe(url + "#awards=C456,O123");
});

it("uses only the first 40 current results, following sort changes and searches", () => {
  const rows = Array.from({ length: 52 }, (_, i) => ({
    ...essay, id: "O" + (100 + i), name: "Award " + (100 + i), slug: "award-" + i,
    deadlineDate: "2099-12-" + (i === 51 ? "01" : "20"),
  }));
  render(<CatalogBrowser listings={rows} initial={{}} />);
  const link = screen.getByRole("link", { name: "Prioritize first 40 results" });
  const ids = rows.slice(0, 40).map(row => row.id);
  expect(link.getAttribute("href")).toBe(url + "#awards=O151," + ids.slice(0, 39).join(","));
  fireEvent.change(screen.getByLabelText("Sort"), { target: { value: "name" } });
  expect(link.getAttribute("href")).toBe(url + "#awards=" + ids.join(","));
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "Award 150" } });
  expect(screen.getByRole("link", { name: "Prioritize 1 result" }).getAttribute("href")).toBe(url + "#awards=O150");
  fireEvent.change(search, { target: { value: "absent" } });
  expect(screen.queryByRole("link", { name: /Prioritize/ })).toBeNull();
});

it("respects saved profile filtering without putting answers in the prioritization link", () => {
  saveProfile({ ...EMPTY_PROFILE, state: "WA", gpa: 3.75 });
  render(<CatalogBrowser listings={[essay, { ...college, tags: ["state:OR"] }]} initial={{}} />);
  expect(screen.getByRole("link", { name: "Prioritize 1 result" }).getAttribute("href")).toBe(url + "#awards=O123");
  fireEvent.click(screen.getByRole("button", { name: "Show all" }));
  expect(screen.getByRole("link", { name: "Prioritize 2 results" }).getAttribute("href")).toBe(url + "#awards=C456,O123");
});

it("shows a planning range with a work cue only for individual awards", () => {
  const basic = { ...essay, id: "O127", slug: "basic", name: "Basic Award", apply: "Submit the form.", tags: [] };
  const contest = { ...basic, id: "O128", slug: "contest", name: "Design Contest", type: "competition" as const };
  render(<CatalogBrowser listings={[essay, college, directory, group, basic, contest]} initial={{}} />);
  const work = screen.getByRole("link", { name: /Coast Award/ });
  expect(work.textContent).toContain("Est. " + effortRange(estimateEffort(essay)));
  expect(work.textContent).toMatch(/essay/i);
  expect(screen.getByRole("link", { name: /Bay Award/ }).textContent).toContain("Assumes admission form is complete");
  expect(screen.getByRole("link", { name: /Basic Award/ }).textContent).toContain("Form and basic checks only");
  expect(screen.getByRole("link", { name: /Design Contest/ }).textContent).toContain("Entry steps only");
  expect(screen.getAllByText(/^Est\./)).toHaveLength(4);
});

it("keeps comparison constraints and chosen IDs in selection order as results change", () => {
  render(<CatalogBrowser listings={[essay, college, group]} initial={{}} />);
  for (const row of [essay, group, college]) {
    fireEvent.click(screen.getByRole("button", { name: "Add " + row.name + " to comparison" }));
  }
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Bay" } });
  fireEvent.click(screen.getByRole("button", { name: "View comparison" }));
  const comparison = within(screen.getByRole("region", { name: "Award comparison" }));
  const target = comparison.getByRole("link", { name: /Prioritize 3 selected awards/ });
  expect(target.getAttribute("href")).toBe(url + "#awards=O123,O126,C456");
  const row = comparison.getByRole("row", { name: /Estimated work/ });
  const cells = within(row).getAllByRole("cell");
  expect(cells[0].textContent).toContain(effortRange(estimateEffort(essay)));
  expect(cells[0].textContent).toContain(estimateEffort(essay).dependencies[0]);
  expect(cells[1].textContent).toMatch(/separately/);
  expect(cells[2].textContent).toContain(estimateEffort(college).warnings[0]);
  expect(comparison.getByText(EFFORT_NOTE, { exact: false })).toBeTruthy();
  fireEvent.click(comparison.getByRole("button", { name: "Remove Grouped Awards from comparison" }));
  expect(comparison.getByRole("link", { name: /Prioritize 2 selected awards/ }).getAttribute("href")).toBe(url + "#awards=O123,C456");
  expect(screen.getByRole("link", { name: "Prioritize 1 result" }).getAttribute("href")).toBe(url + "#awards=C456");
});
