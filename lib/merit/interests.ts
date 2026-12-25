import index from "@/data/merit/interests.json";
import type { MeritRecord } from "./listing";

// Browsing interests include sponsor preferences. They never exclude a profile from an award.
export const FIELDS = {
  agriculture: "Agriculture & animal science",
  arts: "Art, music & design",
  business: "Business & finance",
  computing: "Computing & technology",
  education: "Education & teaching",
  engineering: "Engineering & architecture",
  environment: "Environment & natural resources",
  health: "Health & nursing",
  humanities: "Humanities & languages",
  media: "Journalism & communications",
  science: "Math & natural sciences",
  society: "Public service & social sciences",
  trades: "Skilled trades & construction",
  transport: "Transportation & aviation",
  other: "Other fields & broad programs",
};
export const ACTIVITIES = {
  sports: "Athletics & sports",
  clubs: "Clubs & youth organizations",
  youth: "4-H & FFA",
  creative: "Creative & performing arts",
  communications: "Debate, media & writing",
  radio: "Amateur radio",
  flight: "Flight training",
  service: "Volunteering & service",
  projects: "Science & technical projects",
  hobbies: "Other interests & activities",
};

type Row = Pick<MeritRecord, "id">;
const build = (groups: Record<string, string[]>) =>
  new Map(Object.entries(groups).map(([name, ids]) => [name, new Set(ids)]));
const fields = build(index.fields);
const activities = build(index.activities);
const allFields = new Set<string>(Object.values(index.fields).flat());
const allActivities = new Set<string>(Object.values(index.activities).flat());
const regional = new Set<string>(index.regional);
export const hasField = (r: Row, field: string) => fields.get(field)?.has(r.id) ?? false;
export const hasActivity = (r: Row, activity: string) => activities.get(activity)?.has(r.id) ?? false;
export const byField = (r: Row) => allFields.has(r.id);
export const byActivity = (r: Row) => allActivities.has(r.id);
export const byRegion = (r: Row) => regional.has(r.id);
export const admitsInternational = (r: Pick<MeritRecord, "tags">) =>
  r.tags.includes("international-eligible") || r.tags.includes("international-only");
