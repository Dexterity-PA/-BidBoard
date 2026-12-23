import { createEventCalendar, isCalendarDate } from "./calendar";
import { daysUntil } from "./listing";

export const PLAN_OPTIONS = [
  ["letter", "Recommendation letter", ["recommendations", "nomination"]],
  ["records", "Transcript or records", ["transcript", "transcripts"]],
  ["writing", "Essay or written response", ["essay", "essays", "short-essay", "writing"]],
  ["portfolio", "Portfolio, video or audition", ["video", "portfolio", "audition", "film"]],
] as const;
export type Material = typeof PLAN_OPTIONS[number][0];
export type Task = { id: string; title: string; detail: string; day: string };

export function shiftDay(day: string, shift: number) {
  if (!isCalendarDate(day) || !Number.isInteger(shift)) throw new Error("Invalid planning date");
  return new Date(Date.parse(day) + shift * 86_400_000).toISOString().slice(0, 10);
}

export function planTasks(today: string, target: string, materials: Material[]): Task[] {
  if (!isCalendarDate(today) || !isCalendarDate(target) || target < today) return [];
  const remaining = daysUntil(target, today);
  const tasks: Task[] = [];
  function add(id: string, before: number, title: string, detail: string) {
    tasks.push({ id, title, detail, day: shiftDay(target, -Math.min(before, remaining)) });
  }
  add("check", 28, "Check the rules", "Confirm eligibility, the closing time and time zone, and separate school or nomination deadlines. Open the form to see the questions.");
  if (materials.includes("letter")) add("letter", 21, "Ask for a recommendation", "Send the official instructions, your résumé and a specific example of work the writer saw. Agree on a date for the letter.");
  if (materials.includes("records")) add("records", 18, "Request your records", "Check whether a school official must send the transcript directly. Find out when the sponsor needs to receive it.");
  if (materials.includes("portfolio")) add("portfolio", 16, "Prepare a first cut", "Check the time limit, file size and rights to any material you include. Save a backup of your original files.");
  if (materials.includes("writing")) add("writing", 14, "Draft your response", "Answer the prompt with a specific example. Check the word limit and the sponsor’s rules on outside help.");
  if (materials.includes("writing") || materials.includes("portfolio")) add("revise", 7, "Review your work", "Compare the draft or recording against every requirement. Test any viewing links while signed out.");
  add("review", 4, "Check every attachment", "Open the final files, confirm the names and dates, and check that all third-party materials have arrived.");
  add("send", 2, "Submit and save proof", "Review the form before sending it. Save the submitted copy and confirmation number.");
  add("confirm", 0, "Confirm receipt", "Check the portal before the cutoff. If the application is incomplete, contact the provider right away.");
  return tasks;
}

export function planCalendar(tasks: Task[], label: string, target: string, key: string) {
  return createEventCalendar(tasks.map(task => ({
    key: ["plan", key, target, task.id].join("-"),
    day: task.day, title: task.title + " · " + (label.trim() || "Scholarship application"),
    description: task.detail + "\n\nPersonal planning target. Confirm all official cutoffs with the provider. This calendar does not update automatically.",
  })));
}
