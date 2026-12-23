// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EFFORT_NOTE, estimateEffort } from "@/lib/merit/effort";
import { effortRange } from "@/lib/merit/priority-path";
import type { MeritListing } from "@/lib/merit/listing";
import ListingPage from "@/app/scholarships/[slug]/page";

const mocks = vi.hoisted(() => ({ listing: vi.fn(), review: vi.fn() }));
vi.mock("@/lib/merit/catalog", async (original) => ({
  ...await original<typeof import("@/lib/merit/catalog")>(),
  getDetailListing: mocks.listing,
  getVerification: mocks.review,
}));
vi.mock("@/app/actions/merit", () => ({ isMeritSaved: async () => false }));
vi.mock("@/components/merit/SiteChrome", () => ({ SiteHeader: () => null, SiteFooter: () => null }));
vi.mock("@/components/merit/SaveMeritButton", () => ({ default: () => null }));
vi.mock("@/components/merit/MatchNote", () => ({ default: () => null }));
vi.mock("@clerk/nextjs", () => ({ SignedIn: () => null, SignedOut: () => null }));

const sample: MeritListing = {
  id: "C765", name: "Service scholarship", provider: "Sample College", slug: "service-scholarship",
  status: "live", type: "college-program", value: "$1,000", eligibility: "Graduating seniors",
  deadline: "Apply by March 1, 2027.", deadlineDate: "2027-03-01", notes: "",
  tags: ["essay", "recommendations", "separate-application"],
  apply: "Submit a 500-word essay, a recommendation and a transcript.",
  sources: ["https://example.org/program"],
};

async function show(patch: Partial<MeritListing> = {}) {
  mocks.listing.mockReturnValue({ ...sample, ...patch });
  render(await ListingPage({ params: Promise.resolve({ slug: sample.slug }) }));
}

const estimate = () => screen.getByRole("region", { name: "Worth your time?" });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-01-10T18:00:00Z"));
  mocks.review.mockReturnValue({
    checkedAt: "2027-01-09", sourceUrls: sample.sources, outcome: "verified", checks: { deadline: "supported" },
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("application work on scholarship detail pages", () => {
  it("summarizes the largest task and a dependency, then shows the full breakdown", async () => {
    await show();
    const panel = estimate();
    const effort = estimateEffort(sample);
    expect(within(panel).getByText(effortRange(effort))).toBeTruthy();
    expect(within(panel).getByText("Longest task").nextElementSibling?.textContent).toMatch(/essay/i);
    expect(within(panel).getByText(effort.dependencies[0]).closest("details")).toBeNull();
    const link = within(panel).getByRole("link", { name: "Compare application time" });
    expect(within(panel).getByRole("link",{name:"Log time or result"}).getAttribute("href")).toBe("/scholarships/outcomes#award=C765");
    expect(link.getAttribute("href")).toBe("/scholarships/prioritize#awards=C765");
    const summary = within(panel).getByText("Task breakdown");
    const details = panel.querySelector("details")!;
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    for (const task of effort.tasks) {
      expect(within(details).getByText(task.label).nextElementSibling?.textContent).toBe(effortRange(task));
    }
    expect(within(panel).getAllByText(EFFORT_NOTE)).toHaveLength(1);
    expect(panel.textContent).not.toMatch(/odds|chance|probability/i);
  });

  it("counts only the extra checks for automatic college consideration", async () => {
    await show({ tags: ["automatic-consideration"], apply: "Apply for admission for automatic consideration." });
    const panel = estimate();
    expect(within(panel).getByText("Estimated extra work")).toBeTruthy();
    expect(within(panel).getByText(/admission application is complete/i).closest("details")).toBeNull();
    expect(panel.textContent).not.toContain("Complete the application form");
  });

  it("keeps the admission assumption specific to automatic college programs", async () => {
    await show({ type: "scholarship", tags: ["automatic-consideration"], apply: "Members are considered automatically." });
    expect(estimate().textContent).not.toMatch(/admission/i);
  });

  it("keeps a past award comparable without presenting a new application window", async () => {
    await show({ deadline: "January 1, 2027", deadlineDate: "2027-01-01" });
    expect(estimate().textContent).toContain("The listed deadline has passed");
    expect(within(estimate()).getByRole("link", {name:"Compare application time"}).getAttribute("href")).toContain("#awards=C765");
  });

  it("does not treat a later round as open to new applicants", async () => {
    await show({ deadline: "Round 1 due January 1, 2027. Round 2 due February 1, 2027.", deadlineDate: "2027-01-01" });
    expect(estimate().textContent).toContain("An earlier deadline has passed");
  });

  it.each([null, "2027-03-01"])("flags an unconfirmed cutoff even when a date is present (%s)", async (deadlineDate) => {
    mocks.review.mockReturnValue(null);
    await show({ deadlineDate });
    expect(estimate().textContent).toContain("Confirm the deadline");
  });

  it("flags a future date if the review is stale", async () => {
    mocks.review.mockReturnValue({ checkedAt: "2026-08-20", sourceUrls: sample.sources, checks: { deadline: "supported" } });
    await show();
    expect(estimate().textContent).toContain("Confirm the deadline");
  });

  it.each<Partial<MeritListing>>([{ status: "directory" }, { status: "excluded" }, { tags: ["needs-split"] }])(
    "skips records that are not individual current awards (%j)", async (patch) => {
      await show(patch);
      expect(screen.queryByText("Worth your time?")).toBeNull();
      expect(screen.queryByText("Compare application time")).toBeNull();
    },
  );
});
