import { createEventCalendar, isCalendarDate } from "./calendar";
import { daysUntil } from "./listing";
import { officialComparisonSource } from "./comparison";
import type { BrowseListing } from "./search";
import { SITE_URL } from "./site";
import { VERIFICATION_STALE_DAYS } from "./verification.mjs";

/** Use only reviewed dates. A deadline can be supported even when another field is uncertain. */
export function exportableDate(row: BrowseListing, today: string) {
  if (!today || !row.dateChecked || !row.deadlineDate || row.deadlineDate < today ||
      !isCalendarDate(row.dateChecked) || !isCalendarDate(row.deadlineDate) ||
      row.status === "excluded" || row.tags.includes("needs-split") || !officialComparisonSource(row.sources)) return false;
  const age = daysUntil(row.dateChecked, today);
  // An overnight local/UTC difference can make a check appear one day ahead.
  return age >= -1 && age < VERIFICATION_STALE_DAYS;
}

export const MAX_EXPORT = 50;
export function awardsCalendar(rows: BrowseListing[], today: string) {
  if (rows.length > MAX_EXPORT || !rows.every(r => exportableDate(r, today))) throw new Error("Select up to 50 current dates.");
  return createEventCalendar(rows.map(r => ({
    day: r.deadlineDate!, key: "award-" + r.id, title: r.name + " — application deadline",
    url: officialComparisonSource(r.sources)!,
    description: [r.provider, r.deadline, "Check closing times, earlier stages and eligibility with the provider. This file will not update automatically.",
      SITE_URL + "/scholarships/" + r.slug].join("\n\n"),
  })));
}
