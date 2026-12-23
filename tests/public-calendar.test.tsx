// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { getVerification, LISTINGS } from "@/lib/merit/catalog";
import { parseCalendarSelection, publicCalendarAwards, type CalendarAward } from "@/lib/merit/public-calendar";
import DeadlineCalendar from "@/app/scholarships/calendar/DeadlineCalendar";
import CalendarPage, { metadata } from "@/app/scholarships/calendar/page";

vi.mock("@/components/merit/SiteChrome", () => ({ SiteHeader: () => null, SiteFooter: () => null }));
vi.mock("@/components/merit/useLocalDate", () => ({ useLocalDate: (date: string) => date }));
vi.mock("@/lib/merit/catalog", async (original) => {
  const catalog = await original<typeof import("@/lib/merit/catalog")>();
  return { ...catalog, getVerification: vi.fn(catalog.getVerification) };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

const rows: CalendarAward[] = [
  { day: "2026-12-21", name: "Past award", type: "competition", slug: "past", provider: "Sponsor", note: "", checkedAt: "2026-09-02" },
  { day: "2026-12-22", name: "Today award", type: "competition", slug: "today", provider: "Sponsor", note: "", checkedAt: "2026-09-23" },
  { day: "2026-12-31", name: "First award", type: "scholarship", slug: "first", provider: "Sponsor", note: "", checkedAt: "2026-12-22" },
  { day: "2026-12-31", name: "Second award", type: "college-program", slug: "second", provider: "College", note: "", checkedAt: "2026-12-22" },
  { day: "2027-01-02", name: "January award", type: "scholarship", slug: "jan", provider: "Sponsor", note: "", checkedAt: "2026-12-22" },
];

it("keeps previously checked dates but excludes unconfirmed, unavailable, invalid and excluded awards", () => {
  const award = { ...LISTINGS[0], deadlineDate: "2026-12-31", status: "live" as const, tags: [] };
  const evidence = { checkedAt: "2026-12-22", sourceUrls: ["https://example.org/"], outcome: "partial" as const,
    checks: { deadline: "corrected" as const, value: "unconfirmed" as const }, notes: "Amount pending" };
  const check = vi.mocked(getVerification);
  check.mockReturnValueOnce(evidence)
    .mockReturnValueOnce({ ...evidence, checkedAt: "2026-09-23" })
    .mockReturnValueOnce({ ...evidence, checks: { deadline: "unconfirmed" } })
    .mockReturnValueOnce({ ...evidence, outcome: "unavailable" })
    .mockReturnValueOnce(null);
  const data = publicCalendarAwards("2026-12-22", [
    ...Array(5).fill(award),
    { ...award, status: "excluded" }, { ...award, deadlineDate: null },
    { ...award, deadlineDate: "2027-02-29" }, { ...award, tags: ["needs-split"] },
  ]);
  expect(data).toHaveLength(2);
  expect(data[0]).toMatchObject({ slug: award.slug, day: award.deadlineDate });
  expect(data[1].checkedAt).toBe("2026-09-23");
  expect(Object.keys(data[0]).sort()).toEqual(["checkedAt", "day", "name", "note", "provider", "slug", "type"]);
});

it("shows upcoming dates, filters, selects a day, restores all dates and crosses the year boundary", () => {
  render(<DeadlineCalendar awards={rows} todayUTC="2026-12-22" initial={parseCalendarSelection({})} />);
  expect(screen.queryByText("Past award")).toBeNull();
  expect(screen.getByText("Recheck date · Last checked Sep 23, 2026")).toBeTruthy();
  expect(screen.getByRole("button", { name: /December 22, 1 award/ }).getAttribute("aria-current")).toBe("date");
  fireEvent.click(screen.getByRole("button", { name: /December 31, 2 awards/ }));
  expect(screen.queryByText("Today award")).toBeNull();
  expect(screen.queryByText(/Recheck date/)).toBeNull();
  expect(screen.getByRole("link", { name: /First award/ }).getAttribute("href")).toBe("/scholarships/first");
  expect(window.location.search).toContain("day=2026-12-31");
  fireEvent.click(screen.getByRole("button", { name: "All dates" }));
  expect(screen.getByText("Today award")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "College merit" }));
  expect(screen.queryByText("First award")).toBeNull();
  expect(screen.getByText("Second award")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(screen.getByText("No upcoming deadlines here")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "All awards" }));
  expect(screen.getByText("January award")).toBeTruthy();
  expect(window.location.search).toBe("?month=2027-01");
  fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
  expect(screen.getByText("First award")).toBeTruthy();
});

it("validates shareable filters and aligns leap days to the right weekday", () => {
  expect(parseCalendarSelection({ month: "2026-13", day: "2026-02-29", type: ["scholarship"] }))
    .toEqual({ month: "", day: "", type: "all" });
  expect(parseCalendarSelection({ month: "2027-05", day: "2027-04-29" }).day).toBe("");
  render(<DeadlineCalendar awards={[{ ...rows[0], day: "2028-02-29" }]} todayUTC="2028-02-14"
    initial={parseCalendarSelection({ day: "2028-02-29" })} />);
  const leapDay = screen.getByRole("button", { name: /Tuesday, February 29, 1 award/ });
  expect(leapDay.getAttribute("aria-pressed")).toBe("true");
  expect(leapDay.closest("td")?.cellIndex).toBe(2);
});

it("offers a route back to the directory when no qualifying dates remain", () => {
  render(<DeadlineCalendar awards={[]} todayUTC="2026-12-22" initial={parseCalendarSelection({})} />);
  expect(screen.getByRole("link", { name: "Browse the directory" }).getAttribute("href")).toBe("/scholarships/directory");
});

it("server-renders public calendar links and matching canonical breadcrumbs", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-22T12:00:00Z"));
  const html = renderToStaticMarkup(await CalendarPage({ searchParams: Promise.resolve({ month: "2027-01" }) }));
  const doc = new DOMParser().parseFromString(html, "text/html");
  expect(metadata.alternates?.canonical).toBe("/scholarships/calendar");
  const schema = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!);
  expect(schema.breadcrumb.itemListElement.at(-1).item).toBe("https://meritously.com/scholarships/calendar");
  expect(doc.querySelectorAll('#award-agenda a[href^="/scholarships/"]').length).toBeGreaterThan(0);
});
