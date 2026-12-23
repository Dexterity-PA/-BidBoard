import type { MeritListing } from "./listing";

export const PRIORITY_PATH = "/scholarships/prioritize";
export const PRIORITY_LIMIT = 40;
export const MIN_MINUTES = 5;
export const MAX_MINUTES = 720;

export function isIndividual(row: MeritListing) {
  return row.status !== "directory" && row.status !== "excluded" && !row.tags.includes("needs-split");
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return minutes + " min";
  const rest = minutes % 60;
  return Math.floor(minutes / 60) + " hr" + (rest ? " " + rest + " min" : "");
}

export function effortRange({ low, high }: {low: number; high: number}) {
  if (low === high) return formatMinutes(high);
  if (high <= 90) return low + "–" + high + " min";
  return formatMinutes(low) + " – " + formatMinutes(high);
}

export function validMinutes(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= MIN_MINUTES && n <= MAX_MINUTES;
}

function normalized(ids: readonly string[]) {
  return [...new Set(ids.filter(id => typeof id === "string" && /^[a-z]\d{1,9}[a-z]?$/i.test(id))
    .map(id => id.toUpperCase()))].slice(0, PRIORITY_LIMIT);
}

// A fragment can carry public IDs and an optional time preset. Never encode student answers.
export function priorityPath(ids: readonly string[] = [], minutes?: number): string {
  const keys = normalized(ids);
  const params = [keys.length ? "awards=" + keys.join(",") : "", validMinutes(minutes) ? "minutes=" + minutes : ""].filter(Boolean);
  return PRIORITY_PATH + (params.length ? "#" + params.join("&") : "");
}

export function readPriorityLink(hash: string, available: ReadonlySet<string>) {
  if (hash.length > 2048) return { ids: [] as string[], hasList: true, skipped: true, minutes: undefined };
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const raw = params.getAll("awards").flatMap(p => p.split(","));
  const ids = normalized(raw).filter(id => available.has(id));
  const n = Number(params.get("minutes"));
  return { ids, hasList: raw.length > 0, skipped: raw.length !== ids.length || hash.length > 2048, minutes: validMinutes(n) ? n : undefined };
}
