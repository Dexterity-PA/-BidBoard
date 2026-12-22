import { describe, expect, it } from "vitest";
import { GET } from "@/app/for-counselors/seasonal-planner.csv/route";
import { getListing } from "@/lib/merit/catalog";
import { PLANNING_AWARDS, PLANNER_CHECKED_AT, planningDeadlineStatus, seasonalPlannerCsv } from "@/lib/merit/seasonal-planner";

describe("dated counselor planner", () => {
  it("does not label passed or closing-day deadlines as upcoming", () => {
    expect(planningDeadlineStatus("2026-11-12", "2026-11-11")).toContain("Upcoming");
    expect(planningDeadlineStatus("2026-11-12", "2026-11-12")).toContain("confirm closing time");
    expect(planningDeadlineStatus("2026-11-12", "2026-11-13")).toContain("Date passed");
    const csv = seasonalPlannerCsv("2027-02-21");
    expect(csv).not.toContain("Upcoming");
    expect(csv.match(/Date passed/g)).toHaveLength(PLANNING_AWARDS.length);
  });

  it("keeps each winter deadline in the correct stage of the application", () => {
    const dates = PLANNING_AWARDS.map((award) => award.deadlineDate);
    expect(dates).toEqual([...dates].sort());
    expect(dates.every((date) => date >= PLANNER_CHECKED_AT)).toBe(true);
    const csv = seasonalPlannerCsv("2027-02-05");
    expect(csv.match(/Deadline day/g)).toHaveLength(2);
    expect(csv).toContain("11:59 a.m. Pacific");
    expect(csv).toContain("Only the CSS Profile has a January 29 extension");
    expect(csv).toContain("Recommendations alone are due February 10");
  });

  it("downloads the source-backed shortlist without student data or cacheable date labels", async () => {
    const response = GET();
    expect(response.headers.get("Content-Type")).toContain("text/csv");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
    const csv = await response.text();
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(PLANNING_AWARDS.length + 1);
    for (const award of PLANNING_AWARDS) {
      expect(getListing(award.listingSlug)?.name).toBeTruthy();
      expect(csv).toContain(award.officialUrl);
      expect(csv).toContain(award.amount);
      expect(csv).toContain(award.deadline);
    }
    expect(csv).toContain(PLANNER_CHECKED_AT);
    expect(csv).toContain('"My target date","My next step","My completion status"');
  });
});
