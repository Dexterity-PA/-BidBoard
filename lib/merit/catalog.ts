import colleges1 from "@/data/merit/colleges-1.json";
import colleges2 from "@/data/merit/colleges-2.json";
import outside1 from "@/data/merit/outside-1.json";
import outside2 from "@/data/merit/outside-2.json";
import colleges3 from "@/data/merit/colleges-3.json";
import states from "@/data/merit/states.json";
import outside3 from "@/data/merit/outside-3.json";
import colleges4 from "@/data/merit/colleges-4.json";
import outside4 from "@/data/merit/outside-4.json";
import regional from "@/data/merit/regional.json";
import colleges5 from "@/data/merit/colleges-5.json";
import outside5 from "@/data/merit/outside-5.json";
import regional2 from "@/data/merit/regional-2.json";
import outside6 from "@/data/merit/outside-6.json";
import regional3 from "@/data/merit/regional-3.json";
import winter from "@/data/merit/winter-2027.json";
import spring from "@/data/merit/spring-2027.json";
import expanded from "@/data/merit/expanded-2027.json";
import deadlines from "@/data/merit/deadlines-2027.json";
import opportunities from "@/data/merit/opportunities-2027.json";
import specialized from "@/data/merit/specialized-2027.json";
import regional2027 from "@/data/merit/regional-2027.json";
import community from "@/data/merit/community-2027.json";
import verificationLedger from "@/data/merit/verification.json";
import { validateVerificationLedger, type MeritVerification } from "./verification.mjs";
import { coverageFromValue, maxDollarsFromValue } from "./award-value.mjs";
export { isFullyVerified, validateVerificationLedger, verificationLabel, verificationState, VERIFICATION_STALE_DAYS } from "./verification.mjs";

import type { MeritRecord, MeritListing } from "./listing";
export * from "./listing";

const ALL = [
  ...colleges1,
  ...colleges2,
  ...outside1,
  ...outside2,
  ...colleges3,
  ...states,
  ...outside3,
  ...colleges4,
  ...outside4,
  ...regional,
  ...colleges5,
  ...outside5,
  ...regional2,
  ...outside6,
  ...regional3,
  ...winter,
  ...spring,
  ...expanded,
  ...deadlines,
  ...opportunities,
  ...community,
  ...regional2027,
  ...specialized,
] as MeritRecord[];

/** Includes retired research records for audit validation; public routes use LISTINGS. */
export const MERIT_RECORDS = ALL;

const VERIFICATION = validateVerificationLedger(verificationLedger, ALL);

/** Program classification and the date of an individual source check are separate. */
export function getVerification(record: Pick<MeritRecord, "id">): MeritVerification | null {
  return VERIFICATION[record.id] ?? null;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

function withSlug(r: MeritRecord): MeritListing {
  return { ...r, slug: r.slug ?? `${r.id.toLowerCase()}-${slugify(r.provider + " " + r.name)}` };
}

/** Public catalog routes omit excluded research records. */
export const LISTINGS: MeritListing[] = ALL.filter(
  (r) => r.status !== "excluded",
).map(withSlug);

const listingsBySlug = new Map(LISTINGS.map(listing => [listing.slug, listing]));

export function getListing(slug: string): MeritListing | undefined {
  return listingsBySlug.get(slug);
}

/** Keep reviewed retirements readable from saved links without rediscovering them. */
export function getDetailListing(slug: string): MeritListing | undefined {
  return getListing(slug) ?? ALL
    .filter((record) => record.status === "excluded" && getVerification(record)?.outcome === "retired")
    .map(withSlug)
    .find((record) => record.slug === slug);
}

/** Largest dollar figure mentioned in the award text, or 0. */
export function maxDollars(r: MeritRecord): number {
  if (getVerification(r)?.checks?.value === "unconfirmed") return 0;
  return maxDollarsFromValue(r.value);
}

/**
 * Rough award size for filtering: 4 full tuition or more, 3 is $20,000+,
 * 2 is $5,000+, 1 is smaller or unknown.
 */
export function awardTier(r: MeritRecord): number {
  if (coverageHint(r)) return 4;
  const d = maxDollars(r);
  if (d >= 20_000) return 3;
  if (d >= 5_000) return 2;
  return 1;
}

/** A short, honest "full ride"-style label derived from the award text. */
export function coverageHint(r: MeritRecord): string | null {
  if (getVerification(r)?.checks?.value === "unconfirmed") return null;
  return coverageFromValue(r.value);
}
