import shared from "@/data/merit/shared-applications.json";
import { compareDecisions, type Decision, type Preferences } from "./priorities";
import { formatMinutes } from "./priority-path";
import { incompatible } from "./priority-portfolio";

const groups = new Map(shared.flatMap(group => group.ids.map(id => [id, group] as const)));

function timing(a: Decision, b: Decision, budget: number) {
  if (a.extraWork || b.extraWork) {
    const whose = a.extraWork && b.extraWork ? "both entries" : (a.extraWork ? "A" : "B");
    return "Add time to create original work for " + whose + ". Enter your own remaining minutes for a fair comparison.";
  }
  const [short, long, first, second] = a.cost <= b.cost
    ? [a, b, "A", "B"] as const : [b, a, "B", "A"] as const;
  const gap = long.cost - short.cost;
  const spare = budget - short.cost;
  if (!gap) {
    if (spare < 0) return "Each would need about " + formatMinutes(-spare) + " beyond this session.";
    if (!spare) return "Either one would use the full session.";
    return "Either one would leave about " + formatMinutes(spare) + " in this session.";
  }
  const intro = first + " takes " + formatMinutes(gap) + " less on these estimates. ";
  if (spare < 0) return intro + "Even " + first + " would need another " + formatMinutes(-spare) + ".";
  if (!spare) return intro + "It would use the full session.";
  if (spare >= 10 && !long.confirmed && !incompatible(a.row.id, b.row.id)) {
    return intro + "That leaves " + formatMinutes(spare) + ", enough for a 10 min check of " + second + "’s rules.";
  }
  const extra = budget - long.cost;
  if (extra < 0) {
    return intro + first + " leaves " + formatMinutes(spare) + " free. " +
      second + " needs another " + formatMinutes(-extra) + " beyond this session.";
  }
  return intro + "That leaves " + formatMinutes(spare) + " free, " +
    (extra ? "compared with " + formatMinutes(extra) + " for " + second + "." : "while " + second + " uses the full session.");
}

function differenceInDates(a: Decision, b: Decision) {
  if (a.left === null || b.left === null) return "";
  if (a.left === b.left) return a.left === 0 ? "Both listed dates are today. Check the cutoff times." : "";
  const earlier = a.left < b.left ? "A" : "B";
  const days = Math.abs(a.left - b.left);
  return earlier + " has a listed date " + days + (days === 1 ? " day" : " days") + " earlier." +
    (Math.min(a.left, b.left) === 0 ? " Check today’s cutoff time." : "");
}

// Highlight the same task on each side when the student already has a draft,
// transcript or other reusable material that changes only one estimate.
function preparedTask(a: Decision, b: Decision) {
  if (a.override || b.override) return;
  let gap = 0;
  let task: string | undefined;
  for (const x of a.effort.tasks) {
    const y = b.effort.tasks.find(t => t.label === x.label);
    if (!y || x.prepared === y.prepared || Math.abs(x.high - y.high) <= gap) continue;
    task = x.label;
    gap = Math.abs(x.high - y.high);
  }
  return task;
}

function pointDifference(lead: Decision, other: Decision) {
  const changes = new Map(lead.factors.map(f => [f.label, f.points]));
  for (const f of other.factors) changes.set(f.label, (changes.get(f.label) ?? 0) - f.points);
  const delta = [...changes.values()].reduce((sum, n) => sum + n, 0);
  const strongest = [...changes].sort((a, b) => b[1] - a[1])[0]?.[0];
  return { delta, strongest };
}

/** The caller supplies the actual plan order. A cost here is always an estimate,
 * never elapsed time or an observation for the student's outcome log. */
export function tradeoff(a: Decision, b: Decision, minutes: number, goal: Preferences["goal"], aFirst = true, finishMore = false) {
  const [lead, other, first, second] = aFirst
    ? [a, b, "A", "B"] as const : [b, a, "B", "A"] as const;
  const reordered = finishMore && lead.confirmed && other.confirmed && compareDecisions(lead, other) > 0;
  const tied = !reordered && a.order.length === b.order.length && a.order.every((part, i) => part === b.order[i]);
  const gap = Math.abs(a.cost - b.cost);
  const dayGap = a.left !== null && b.left !== null ? Math.abs(a.left - b.left) : 0;
  const group = groups.get(a.row.id);
  const common = group && group === groups.get(b.row.id) ? group : undefined;
  const exclusive = incompatible(a.row.id, b.row.id);
  const comparable = a.reward.band > 0 && b.reward.band > 0;
  const firstHigher = comparable && lead.reward.band > other.reward.band;
  const earlier = lead.left !== null && other.left !== null && lead.left < other.left;
  const less = lead.cost < other.cost;
  const confirmedFirst = lead.confirmed && !other.confirmed;
  const extra = lead.extraWork || other.extraWork;

  function headline() {
    if (exclusive) return "You can enter only one";
    if (common) return common.mode === "single" ? "One application covers both" : "These share a form";
    if (extra) return "Original work takes extra time";
    if (reordered) return "More applications fit together";
    if (tied) return "Tied in the ranking";
    if (confirmedFirst) return "Confirmed choice first";
    if (goal === "soon" && earlier) return "Earlier by " + dayGap + (dayGap === 1 ? " day" : " days");
    if (firstHigher && !gap) return "Same estimate · " + lead.reward.label + " or " + other.reward.label;
    if (firstHigher && goal === "value") return "Higher award band first";
    if (gap) return formatMinutes(gap) + (less ? " less" : " more") + " estimated for the first choice";
    if (dayGap) return dayGap + (dayGap === 1 ? " day between dates" : " days between dates");
    return formatMinutes(a.cost) + " estimated for each";
  }

  function reason() {
    if (exclusive && a.row.type === "scholarship") {
      return "APWU accepts one application. Choose Hallbeck for undergraduate study or the vocational scholarship for eligible training or community college.";
    }
    if (exclusive) return "Choose one entry. Check which format suits the work you already have.";
    if (reordered) return "The plan puts " + first + " ahead of " + second + " to fit more confirmed applications in this session.";
    if (tied) return "These tie in the ranking. Catalogue ID breaks the tie.";
    if (confirmedFirst) return "You confirmed " + first + ". Check the rules for " + second + " before starting work.";
    if (lead.reach < other.reach) return first + " comes first in your search. " + lead.sortNote;
    if (goal === "quick" && !lead.extraWork && other.extraWork) return first + " comes first because " + second + " still needs original work.";
    if (goal === "quick" && less) return first + " comes first because you chose the least work.";
    if (goal === "soon" && earlier) return first + " comes first because you chose the nearest date.";
    if (goal === "value" && firstHigher) return first + " comes first because you chose a larger award.";
    if (!comparable) return "Check award terms before comparing amounts. The ranking leaves out uncertain amounts.";
    const { delta, strongest } = pointDifference(lead, other);
    if (delta > 0) {
      const advantage = first + " leads by " + delta + (delta === 1 ? " point." : " points.");
      switch (strongest) {
        case "Fee": return advantage + " Check the fee and any waivers for " + second + ".";
        case "School or county mentioned": return advantage + " The eligibility text mentions your school or county.";
        case "Profile and prepared materials":
          return advantage + (preparedTask(lead, other)
            ? " Materials you already have affect the order." : " Your profile and preparation favor " + first + ".");
        case "Fits the full time budget": return advantage + " Its estimated work fits this session.";
        case "Shorter application": return advantage + " Its application takes less estimated time.";
        case "Approaching date": return advantage + " The nearer cutoff raises its priority.";
        case "Published award band": return advantage + " Its listed benefit falls in a higher award band.";
        case "Checks and dependencies": return advantage + " It has fewer unresolved checks or outside steps.";
        case "Extra project work": return advantage + " The other entry still needs original work.";
        default: return advantage;
      }
    }
    if (delta < 0) return first + " appears earlier in this plan.";
    if (earlier) return "The points tie. " + first + " has the earlier listed date.";
    if (less) return "The points tie. " + first + " has the lower time estimate.";
    if (firstHigher) return "The points tie. " + first + " has the higher award band.";
    return first + " ranks first. Both are in the same award band.";
  }
  const time = common
    ? (common.mode === "single" ? "Submit the common application once." : "Count the shared form once and check each award for extra steps.")
    : timing(a, b, minutes);
  return { headline: headline(), reason: reason(), time, dates: differenceInDates(a, b), common, task: preparedTask(a, b) };
}
