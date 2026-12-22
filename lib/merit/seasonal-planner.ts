/** A dated editorial shortlist, not an exhaustive award list or eligibility decision. */
import { WINTER_AWARDS, WINTER_CHECKED_AT } from "./blog-winter-awards";

export const PLANNER_CHECKED_AT = WINTER_CHECKED_AT;
export const PLANNER_PATH = "/for-counselors#seasonal-planner";

export type PlanningAward = {
  name: string;
  listingSlug: string;
  amount: string;
  cycle: string;
  deadlineDate: string;
  deadline: string;
  audience: string;
  firstAction: string;
  officialUrl: string;
};

export const PLANNING_AWARDS: readonly PlanningAward[] = WINTER_AWARDS;

export function planningDeadlineStatus(deadline: string, today: string): string {
  if (deadline < today) return "Date passed — check next cycle";
  if (deadline === today) return "Deadline day — confirm closing time";
  return "Upcoming date — verify before applying";
}

function csvCell(value: string) {
  // A future editorial entry must not become a spreadsheet formula when opened.
  const safe = /^[\s]*[=+@-]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function seasonalPlannerCsv(today: string): string {
  const rows = [["Program", "Cycle", "Award amount", "Published deadline", "Date status (UTC)", "Initial eligibility screen (not full rules)", "First action", "Official eligibility and application source", "Source checked", "My target date", "My next step", "My completion status"],
    ...PLANNING_AWARDS.map((award) => [award.name, award.cycle, award.amount, award.deadline, planningDeadlineStatus(award.deadlineDate, today), award.audience, award.firstAction, award.officialUrl, PLANNER_CHECKED_AT, "", "", ""]),
  ];
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
