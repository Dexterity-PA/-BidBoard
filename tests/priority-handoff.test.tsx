// @vitest-environment jsdom
import type { ComponentProps } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import TrackerPage from "@/app/tracker/page";
import KitPage from "@/app/scholarships/application-kit/page";
import { analyticsPath } from "@/lib/analytics/shared";
import { LISTINGS } from "@/lib/merit/catalog";
import { isIndividual } from "@/lib/merit/priority-path";

const getApplications = vi.hoisted(() => vi.fn());
vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: "private-user" }) }));
vi.mock("@/app/actions/tracker", () => ({
  getApplications,
  deleteApplication: vi.fn(),
  updateApplicationStatus: vi.fn(),
  updateApplicationNotes: vi.fn(),
  updateApplicationChecklist: vi.fn(),
}));
vi.mock("@/components/merit/CatalogBrowser", () => ({ DateBlock: () => null }));
vi.mock("@/components/merit/SiteChrome", () => ({ SiteHeader: () => null, SiteFooter: () => null }));
vi.mock("next/link", () => ({
  default: ({ prefetch, ...props }: ComponentProps<"a"> & { prefetch?: boolean }) =>
    <a {...props} data-prefetch={String(prefetch)} />,
}));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

const individuals = LISTINGS.filter(isIndividual);
const outside = individuals.find(l => l.id.startsWith("O"))!;
const college = individuals.find(l => /\d[A-Z]$/.test(l.id))!;
const directory = LISTINGS.find(l => l.status === "directory")!;
const kit = (awards?: string) => KitPage({ searchParams: Promise.resolve({ awards }) });

function tracked(id: number, listing = outside, status = "saved") {
  return {
    id, status, userId: "private-user", scholarshipId: id + 5000, scholarshipSource: "merit-ledger",
    scholarshipSlug: listing.slug, scholarshipName: listing.name, scholarshipProvider: listing.provider,
    scholarshipIsActive: true, notes: "Private draft", checklist: { confidential: true }, deadline: "2028-03-19",
  };
}

function expectHandoff(ids: string[]) {
  const link = screen.getByRole("link", { name: /^Prioritize / });
  const href = link.getAttribute("href");
  expect(href).toBe("/scholarships/prioritize#awards=" + ids.join(","));
  expect(analyticsPath(href)).toBeNull();
  expect(link.getAttribute("data-prefetch")).toBe("false");
  expect(link.textContent).toContain(`Prioritize ${ids.length} ${ids.length === 1 ? "award" : "awards"}`);
  expect(document.getElementById(link.getAttribute("aria-describedby")!)?.textContent).toContain("time budget");
}

it("resolves active public IDs on the server without forwarding private dates, statuses, notes or database IDs", async () => {
  getApplications.mockResolvedValueOnce([
    tracked(8001),
    { ...tracked(8002, college, "in_progress"), deadline: "2027-01-03" },
    tracked(8003),
    { ...tracked(8004, individuals[4]), scholarshipSource: "legacy" },
    { ...tracked(8005, individuals[5]), scholarshipIsActive: false },
    { ...tracked(8006, individuals[6]), scholarshipSlug: "o123-missing-public-record" },
    tracked(8007, directory),
    ...["submitted", "won", "lost", "skipped", "unknown"].map((status, i) => tracked(9001 + i, individuals[7 + i], status)),
  ]);
  render(await TrackerPage());
  expectHandoff([outside.id, college.id]);
  fireEvent.click(screen.getByRole("tab", { name: /Submitted/ }));
  expect(screen.queryByRole("link", { name: /^Prioritize / })).toBeNull();
  fireEvent.click(screen.getByRole("tab", { name: /All/ }));
  expectHandoff([outside.id, college.id]);
});

it("updates the shortlist after confirmed status changes and removal", async () => {
  getApplications.mockResolvedValueOnce([tracked(10)]);
  render(await TrackerPage());
  expectHandoff([outside.id]);
  fireEvent.change(screen.getByLabelText("Status"), { target: { value: "submitted" } });
  await waitFor(() => expect(screen.queryByRole("link", { name: /^Prioritize / })).toBeNull());
  fireEvent.click(screen.getByRole("tab", { name: /All/ }));
  fireEvent.change(screen.getByLabelText("Status"), { target: { value: "in_progress" } });
  await screen.findByRole("link", { name: /^Prioritize / });
  expectHandoff([outside.id]);
  fireEvent.click(screen.getByRole("button", { name: /^(Checklist|Details)/ }));
  fireEvent.click(screen.getByRole("button", { name: "Remove from tracker" }));
  await screen.findByText("Start your shortlist.");
  expect(screen.queryByRole("link", { name: /^Prioritize / })).toBeNull();
});

it("deduplicates before taking the first 40 individual awards and discloses the limit", async () => {
  const rows = individuals.slice(0, 41);
  getApplications.mockResolvedValueOnce([tracked(999, rows[0]), ...rows.map((r, i) => tracked(i + 1, r))]);
  render(await TrackerPage());
  expectHandoff(rows.slice(0, 40).map(row => row.id));
  expect(screen.getByText(/first 40 of 41/)).toBeTruthy();
});

it("uses only the current kit selection while keeping progress and the checklist controls independent", async () => {
  const { rerender } = render(await kit([college.id, "invalid", outside.id, college.id, directory.id].join(",")));
  expectHandoff([college.id, outside.id]);
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  expectHandoff([college.id, outside.id]);
  expect(screen.getByRole("button", { name: "Print checklist" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Copy award list link" })).toBeTruthy();
  rerender(await kit(college.id));
  expectHandoff([college.id]);
  expect((screen.getByRole("progressbar") as HTMLProgressElement).value).toBe(1);
  rerender(await kit(directory.id));
  expect(screen.queryByRole("link", { name: /^Prioritize / })).toBeNull();
  expect(screen.getByRole("progressbar")).toBeTruthy();
  rerender(await kit());
  expect(screen.queryByRole("link", { name: /^Prioritize / })).toBeNull();
});
