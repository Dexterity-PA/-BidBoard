import { LISTINGS, stateTags, type MeritListing } from "./catalog";
import { deadlineOrder, expiredBeforeDate } from "./deadline-status";
import { formByAward } from "./shared-forms";
import { ACTIVITIES, FIELDS, admitsInternational, hasActivity, hasField } from "./interests";
import { isIndividual } from "./priority-path";

// Build once. A deadline alone is never a reason to suggest an unrelated award.
function signals(row: MeritListing) {
  const form = formByAward.get(row.id);
  const states = stateTags(row);
  const keys = [
    ["provider:" + row.provider, 4] as const,
    ...states.map(code => ["place:" + code, 3] as const),
    ...row.tags.filter(tag => tag.startsWith("major:") || tag.startsWith("activity:") || tag === "stamps")
      .map(tag => [tag, 5] as const),
    ...Object.keys(FIELDS).filter(f => f !== "other" && hasField(row, f)).map(f => ["field:" + f, 3] as const),
    ...Object.keys(ACTIVITIES).filter(a => a !== "hobbies" && hasActivity(row, a)).map(a => ["activity-group:" + a, 4] as const),
    ...(form ? [["form:" + form.provider, 5] as const] : []),
    ...(admitsInternational(row) ? [["international", 5] as const] : []),
  ];
  return { row, keys, states };
}

type Entry = ReturnType<typeof signals>;
const entries = new Map(LISTINGS.map(row => [row.id, signals(row)]));
const pools = new Map<string, Entry[]>();
for (const entry of entries.values()) {
  if (!isIndividual(entry.row) || entry.row.status === "watchlist") continue;
  for (const [key] of entry.keys) {
    if (!pools.has(key)) pools.set(key, []);
    pools.get(key)!.push(entry);
  }
}

export function related(row: MeritListing, today = expiredBeforeDate()): MeritListing[] {
  const seed = entries.get(row.id);
  if (!seed) return [];
  const scores = new Map<Entry, number>();
  const international = admitsInternational(row);
  for (const [key, weight] of seed.keys) {
    for (const other of pools.get(key) ?? []) {
      if (other.row.id === row.id || other.row.type !== row.type) continue;
      if (international && !admitsInternational(other.row)) continue;
      if (!international && other.row.tags.includes("international-only")) continue;
      if (other.states.length && !other.states.some(code => seed.states.includes(code))) continue;
      // Matching several states in the same territory counts as one geographic signal.
      if (key.startsWith("place:") && other.states.find(code => seed.states.includes(code)) !== key.slice(6)) continue;
      scores.set(other, (scores.get(other) ?? 0) + weight);
    }
  }
  const ranked = [];
  for (const [entry, score] of scores) {
    const timing = deadlineOrder(entry.row, today);
    if (timing < 2) ranked.push({ row: entry.row, timing, score });
  }
  return ranked.sort((a,b) => a.timing - b.timing || b.score - a.score ||
    (a.row.deadlineDate ?? "").localeCompare(b.row.deadlineDate ?? "") ||
    a.row.id.localeCompare(b.row.id)).slice(0,3).map(entry => entry.row);
}
