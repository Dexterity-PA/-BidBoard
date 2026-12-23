import { isCalendarDate } from "./calendar";
import { getVerification, LISTINGS } from "./catalog";
import type { MeritListing, MeritType } from "./listing";

export type CalendarAward = Pick<MeritListing, "name" | "provider" | "slug" | "type"> & {
  day: string;
  note: string;
  checkedAt: string;
};

export type CalendarSelection = { month: string; day: string; type: MeritType | "all" };

/** An older source check can still be useful for planning. Display its age,
 * but preserve the stricter freshness requirement on individual calendar exports. */
export function publicCalendarAwards(todayUTC: string, listings = LISTINGS): CalendarAward[] {
  // Keep the previous UTC day until hydration can check each visitor's local date.
  const from = new Date(Date.parse(todayUTC) - 86_400_000).toISOString().slice(0, 10);
  return listings.flatMap((listing) => {
    const { deadlineDate: day, slug, type, name, provider, tags, status } = listing;
    if (!day || !isCalendarDate(day) || day < from || status === "excluded" || tags.includes("needs-split")) return [];
    const review = getVerification(listing);
    if (!review || !review.sourceUrls.length || review.checkedAt > todayUTC ||
        (review.outcome !== "verified" && review.outcome !== "partial") ||
        !["supported", "corrected"].includes(review.checks?.deadline ?? "")) return [];
    const note = tags.includes("fee") ? "Entry fee" :
      tags.includes("nomination") ? "Nomination" :
      status === "mixed-need" ? "Financial need considered" :
      tags.includes("transfer") ? "Transfer students" :
      tags.includes("automatic-consideration") ? "Automatic consideration" :
      tags.includes("portfolio") ? "Portfolio" :
      tags.includes("essay") || tags.includes("essays") ? "Essay" :
      tags.includes("team") ? "Team entry" :
      tags.includes("separate-application") ? "Separate application" : "";
    return [{ day, name, provider, slug, type, note, checkedAt: review.checkedAt }];
  }).sort((a, b) => a.day.localeCompare(b.day) || a.name.localeCompare(b.name, "en") || a.provider.localeCompare(b.provider, "en"));
}

export function parseCalendarSelection(params: Record<string, string | string[] | undefined>): CalendarSelection {
  const { type, month, day } = params;
  const selectedDay = typeof day === "string" && isCalendarDate(day) ? day : "";
  const selectedMonth = typeof month === "string" && isCalendarDate(`${month}-01`) ? month : selectedDay.slice(0, 7);
  return {
    month: selectedMonth,
    day: selectedDay.startsWith(selectedMonth) ? selectedDay : "",
    type: type === "college-program" || type === "competition" || type === "scholarship" ? type : "all",
  };
}
