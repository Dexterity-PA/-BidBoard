import type { Decision } from "./priorities";
import { MIN_MINUTES, validMinutes } from "./priority-path";

// Entry restrictions, distinct from restrictions on accepting multiple prizes.
const exclusiveEntries = [
  // https://stosselintheclassroom.org/essay-contest/
  ["P150", "O1055"],
  // https://apwu.org/wp-content/uploads/2026/08/2027-Scholarship-Brochure.pdf
  ["O3010", "O3068"],
] as const;

export const hasExclusiveEntry = (id: string) => exclusiveEntries.some(([a, b]) => id === a || id === b);

export function incompatible(a: string, b: string): boolean {
  return exclusiveEntries.some(([x, y]) => (a === x && b === y) || (b === x && a === y));
}

// A list of original rank positions, in ascending order. Retain the student's
// highest priority wherever it does not reduce the number of completed blocks.
function preferred(a: number[], b: number[]): number[] {
  if (a.length !== b.length) return a.length > b.length ? a : b;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] < b[i] ? a : b;
  }
  return a;
}

/**
 * Select up to three full work blocks, then leave all other choices in their
 * original order for the regular session planner to handle any time left.
 */
export function finishFirst(
  ranked: Decision[],
  minutes: number,
  shared: ReadonlyMap<string, string>,
): Decision[] {
  if (!validMinutes(minutes)) return ranked;
  const eligible = ranked.flatMap((d, index) =>
    d.confirmed && !d.extraWork && d.lane === "start" && !d.hold && !d.conflict && !d.skipped &&
    d.cost >= MIN_MINUTES && d.cost <= minutes ? [index] : [],
  );
  if (!eligible.length) return ranked;

  function select(candidates: number[]): number[] {
    const groups = new Map<string, number[]>();
    for (const index of candidates) {
      const id = ranked[index].row.id;
      // Only known shared submissions consume the same slot. Two independent
      // forms from the same sponsor can both be completed.
      const key = shared.get(id) ?? id;
      const group = groups.get(key);
      if (group) group.push(index);
      else groups.set(key, [index]);
    }

    // For each count and exact time spent, retain the best-ranked combination.
    // Process counts backwards so a shared form can be chosen only once.
    const best = Array.from({ length: 4 }, () => new Map<number, number[]>());
    best[0].set(0, []);
    for (const group of groups.values()) {
      for (let count = 2; count >= 0; count--) {
        for (const [spent, chosen] of best[count]) {
          for (const index of group) {
            const total = spent + ranked[index].cost;
            if (total > minutes) continue;
            const option = [...chosen, index].sort((a, b) => a - b);
            const prior = best[count + 1].get(total);
            best[count + 1].set(total, prior ? preferred(option, prior) : option);
          }
        }
      }
    }

    let winner: number[] = [];
    for (const plans of best) {
      for (const plan of plans.values()) winner = preferred(plan, winner);
    }

    // If the optimum contains a forbidden pair, every legal plan omits at
    // least one member. Re-optimize each alternative, including shared forms.
    const ids = winner.map(index => ranked[index].row.id);
    const pair = exclusiveEntries.find(([a, b]) => ids.includes(a) && ids.includes(b));
    if (!pair) return winner;
    const without = (id: string) => select(candidates.filter(i => ranked[i].row.id !== id));
    return preferred(without(pair[0]), without(pair[1]));
  }

  const chosen = select(eligible);
  return [...chosen.map(index => ranked[index]), ...ranked.filter((_, index) => !chosen.includes(index))];
}
