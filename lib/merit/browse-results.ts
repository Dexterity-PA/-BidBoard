import { admitsInternational, hasActivity, hasField } from "./interests";
import { schoolUse } from "./college-use";
import { daysUntil, hasUpcomingListedDate, stateTags } from "./listing";
import { exportableDate } from "./award-calendar";
import { MATERIAL_OPTIONS, searchText, searchWords, type BrowserInitial, type BrowseListing } from "./search";

export const PAGE_SIZE = 50;
export function browseIndex(rows: BrowseListing[]) {
  return new Map(rows.map(row=>[row.id,searchText(row)]));
}

// Both the HTML response and the interactive browser use the same public filters.
// Profile answers are applied only in the browser, after the complete catalog arrives.
export function filterRows(rows: BrowseListing[], index: Map<string,string>, filters: BrowserInitial, today:string) {
  const { q="", type="all", size, elig, how, state, month, days, topic, material,
    hideClosed=true, includeNeed, dated, renewable } = filters;
  const words = searchWords(q);
  const wanted = MATERIAL_OPTIONS.find(option=>option.value===material);
  return rows.filter(l=>{
    if (filters.field && !hasField(l, filters.field)) return false;
    if (filters.activity && !hasActivity(l, filters.activity)) return false;
    if (filters.use && schoolUse(l) !== filters.use) return false;
    if (renewable && !l.tags.includes("renewable")) return false;
    if (dated && !exportableDate(l,today)) return false;
    if (wanted?.value && !wanted.tags.some(tag => l.tags.includes(tag))) return false;
    if (type !== "all" && l.type !== type) return false;
    if (!includeNeed && l.status === "mixed-need") return false;
    if (topic && !l.topics?.includes(topic)) return false;
    if (size && (l.tier ?? 1) < size) return false;
    if (how && !l.tags.includes(how)) return false;
    if (elig && !(elig === "international-eligible" ? admitsInternational(l) : l.tags.includes(elig))) return false;
    if (state && !stateTags(l).includes(state)) return false;
    if (days) {
      if (!l.deadlineDate || !today) return false;
      const left=daysUntil(l.deadlineDate,today);
      if (left<0 || left>=days) return false;
    }
    if (month && !(l.deadlineDate ?? "").startsWith(month)) return false;
    if (hideClosed && today && l.deadlineDate && !hasUpcomingListedDate(l,today)) return false;
    return words.every(word=>index.get(l.id)?.includes(word));
  });
}

export function sortResults(rows: BrowseListing[], today:string, sort:BrowserInitial["sort"]) {
  return rows.sort((a,b)=>{
    if (sort === "name") return a.name.localeCompare(b.name,"en");
    const earlierA = today && a.deadlineDate && a.deadlineDate < today ? 1 : 0;
    const earlierB = today && b.deadlineDate && b.deadlineDate < today ? 1 : 0;
    return earlierA - earlierB || (a.deadlineDate ?? "9999").localeCompare(b.deadlineDate ?? "9999") || a.name.localeCompare(b.name,"en");
  });
}
