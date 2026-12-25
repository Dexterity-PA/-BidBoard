import { FIELDS, ACTIVITIES } from "./interests";
import type { MeritListing, MeritType } from "./listing";
import { schoolUses, type SchoolUse } from "./college-use";
import { STATES } from "./match";

export const HOW_OPTIONS = [
  { value: "", label: "Any way to apply" },
  { value: "automatic-consideration", label: "Automatic with admission" },
  { value: "separate-application", label: "Separate application" },
  { value: "honors-application", label: "Honors application" },
  { value: "nomination", label: "Nomination" },
];

export const ELIG_OPTIONS = [
  { value: "", label: "All eligibility options" },
  { value: "pr-eligible", label: "Permanent residents eligible" },
  { value: "international-eligible", label: "International students eligible" },
  { value: "international-only", label: "International students only" },
  { value: "test-optional", label: "Test optional" },
  { value: "transfer", label: "Transfer students" },
];

export const SIZE_OPTIONS = [
  { value: 0, label: "Any amount" },
  { value: 2, label: "$5,000 or more" },
  { value: 3, label: "$20,000 or more" },
  { value: 4, label: "Full tuition or more" },
];

export const MATERIAL_OPTIONS = [
  { value: "", label: "Any materials", tags: [] },
  { value: "essay", label: "Essay or written response", tags: ["essay", "essays", "short-essay"] },
  { value: "letter", label: "Recommendations", tags: ["recommendations"] },
  { value: "resume", label: "Résumé or activities list", tags: ["resume", "résumé"] },
  { value: "transcript", label: "Transcripts", tags: ["transcript","transcripts"] },
  { value: "portfolio", label: "Portfolio", tags: ["portfolio"] },
  { value: "video", label: "Video", tags: ["video"] },
  { value: "interview", label: "Interview", tags: ["interview"] },
  { value: "research", label: "Original research", tags: ["research-required"] },
];

export const DEADLINE_WINDOWS = [7, 30, 90] as const;

export type TypeFilter = "all" | MeritType;
export type Sort = "deadline" | "name";
export const TYPE_ORDER: TypeFilter[] = ["all", "college-program", "scholarship", "competition"];
export type BrowserInitial = {
  use?: SchoolUse;
  field?: keyof typeof FIELDS;
  activity?: keyof typeof ACTIVITIES;
  renewable?: boolean; dated?: boolean; material?: string; days?: number; type?: TypeFilter; month?: string; match?: boolean; q?: string;
  size?: number; how?: string; elig?: string; state?: string; topic?: string;
  includeNeed?: boolean; hideClosed?: boolean; sort?: Sort;
};

export type BrowseListing = MeritListing & { verified?: boolean; dateChecked?: string; tier?: number; hint?: string | null; topics?: string[] };
export type TopicOption = { slug: string; title: string };

export function parseSearch(params: Record<string, string | string[] | undefined>, topics: TopicOption[] = []): BrowserInitial {
  const one = (key: string) => typeof params[key] === "string" ? params[key] : "";
  const field = (Object.keys(FIELDS) as (keyof typeof FIELDS)[]).find(key => key === one("field"));
  const activity = (Object.keys(ACTIVITIES) as (keyof typeof ACTIVITIES)[]).find(key => key === one("activity"));
  const use = schoolUses.find(key => key === one("use"));
  const type = TYPE_ORDER.find((t) => t === one("type"));
  const material = MATERIAL_OPTIONS.find(m => m.value === one("material"))?.value;
  const days = DEADLINE_WINDOWS.find(n => String(n) === one("days"));
  return {
    ...(field ? { field } : {}),
    ...(activity ? { activity } : {}),
    ...(use ? { use } : {}),
    ...(days ? { days } : {}),
    ...(material ? { material } : {}),
    ...(one("renewable") === "1" ? { renewable:true } : {}),
    ...(one("dated") === "1" ? {dated: true} : {}),
    type: type ?? "all", q: one("q").slice(0, 100), match: one("match") === "1",
    month: !days && /^20\d{2}-(0[1-9]|1[0-2])$/.test(one("month")) ? one("month") : "",
    size: SIZE_OPTIONS.find((o) => String(o.value) === one("size"))?.value ?? 0,
    elig: ELIG_OPTIONS.find((o) => o.value === one("elig"))?.value ?? "",
    how: HOW_OPTIONS.find((o) => o.value === one("how"))?.value ?? "",
    state: STATES.find(([abbr]) => abbr !== "XX" && abbr === one("state"))?.[0] ?? "",
    topic: topics.find((entry) => entry.slug === one("topic"))?.slug ?? "",
    sort: one("sort") === "name" ? "name" : "deadline",
    includeNeed: one("need") === "1", hideClosed: one("past") !== "1",
  };
}

/** Only explicit search controls go into a link. Profile answers and saved IDs stay local. */
export function searchPath(filters: BrowserInitial) {
  const params = new URLSearchParams();
  const { q, type, size, month, elig, how, state, topic, includeNeed, hideClosed, sort } = filters;
  if (q?.trim()) params.set("q", q.trim().slice(0, 100));
  if (type && type !== "all") params.set("type", type);
  if (filters.field) params.set("field", filters.field);
  if (filters.activity) params.set("activity", filters.activity);
  if (filters.use) params.set("use", filters.use);
  if (topic) params.set("topic", topic);
  if (filters.days) params.set("days", String(filters.days));
  else if (month) params.set("month", month);
  if (filters.material) params.set("material", filters.material);
  if (filters.renewable) params.set("renewable", "1");
  if (filters.dated) params.set("dated", "1");
  if (size) params.set("size", String(size));
  if (elig) params.set("elig", elig);
  if (how) params.set("how", how);
  if (state) params.set("state", state);
  if (includeNeed) params.set("need", "1");
  if (hideClosed === false) params.set("past", "1");
  if (sort === "name") params.set("sort", sort);
  return "/scholarships" + (params.size ? "?" + params.toString() : "");
}

export function normalizeSearch(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’.,]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
}

const stateNames = new Map(STATES);
export function searchText(listing: BrowseListing) {
  const tags = listing.tags.map((tag) => /^(state|region):/.test(tag) ? tag + " " + (stateNames.get(tag.slice(-2)) ?? "") : tag);
  const kind = listing.type === "competition" ? "competition contest" :
    listing.type === "college-program" ? "college merit scholarship" : "outside scholarship";
  return normalizeSearch([listing.id, listing.name, listing.provider, kind, "award", listing.value, listing.eligibility, ...tags].join(" "));
}

/** Singularize common search terms without changing names, surnames or acronyms. */
const aliases = new Map([
  ["scholarships", "scholarship"], ["competitions", "competition"], ["contests", "contest"],
  ["essays", "essay"], ["awards", "award"], ["transfers", "transfer"], ["colleges", "college"], ["grants", "grant"], ["programs", "program"],
]);

export function searchWords(query: string): string[] {
  return normalizeSearch(query).split(" ").filter(Boolean).map(word => aliases.get(word) ?? word);
}
