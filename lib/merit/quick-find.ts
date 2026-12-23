import { normalizeSearch, searchWords } from "./search";
import type { MeritListing } from "./listing";

export type QuickAward = Pick<MeritListing, "id" | "name" | "provider" | "slug" | "deadlineDate">;

export function buildQuickIndex(rows: QuickAward[]) {
  return rows.map(row => {
    const name = normalizeSearch(row.name);
    const provider = normalizeSearch(row.provider);
    return {row, name, provider, text: [row.id.toLowerCase(),name,provider].join(" ")};
  });
}

export function findAwards(index: ReturnType<typeof buildQuickIndex>, query: string, today: string, omit: string[] = []) {
  const q = normalizeSearch(query);
  if (q.length < 2) return [];
  const parts = searchWords(q);
  const rank = (item: typeof index[number]) =>
    item.row.id.toLowerCase() === q || item.name === q ? 0 :
    item.name.startsWith(q) || item.provider.startsWith(q) ? 1 :
    item.text.includes(" " + q) ? 2 : 3;
  return index.filter(item => !omit.includes(item.row.id) && parts.every(word => item.text.includes(word)))
    .sort((a,b) => rank(a) - rank(b) ||
      Number(!!a.row.deadlineDate && a.row.deadlineDate < today) - Number(!!b.row.deadlineDate && b.row.deadlineDate < today) ||
      (a.row.deadlineDate || "9999").localeCompare(b.row.deadlineDate || "9999") ||
      a.name.localeCompare(b.name, "en")).slice(0,5).map(a=>a.row);
}
