import type { MeritListing } from "@/lib/merit/listing";
import { normalizeSearch } from "@/lib/merit/search";

type ProviderListing = Pick<MeritListing, "name" | "type" | "slug">;
export type ProviderGroup<T extends ProviderListing = ProviderListing> = {
  name: string;
  initial: string;
  listings: T[];
};

// Entries with and without the sponsor's abbreviation use the same application site.
// Keep jointly sponsored awards separate from awards by either sponsor alone.
const providerNames = new Map([
  ["ASME", "American Society of Mechanical Engineers (ASME)"],
  ["American Foreign Service Association", "American Foreign Service Association (AFSA)"],
  ["Georgia Foundation for Agriculture", "Georgia Foundation for Agriculture (Georgia Farm Bureau)"],
]);

export function groupProviders(listings: MeritListing[]): ProviderGroup<MeritListing>[] {
  const groups = new Map<string, ProviderGroup<MeritListing>>();
  for (const listing of listings) {
    if (listing.status === "excluded") continue;
    const name = providerNames.get(listing.provider) ?? listing.provider;
    const key = normalizeSearch(name).replace(/^the /, "");
    const initial = /^[a-z]/.test(key) ? key[0].toUpperCase() : "0–9";
    const group: ProviderGroup<MeritListing> = groups.get(key) ?? { name, initial, listings: [] };
    if (name.length < group.name.length) group.name = name;
    group.listings.push(listing);
    groups.set(key, group);
  }
  const ordered = [...groups].sort(([a, left], [b, right]) =>
    Number(left.initial === "0–9") - Number(right.initial === "0–9") || a.localeCompare(b, "en"));
  return ordered.map(([, group]) => {
    group.listings.sort((a, b) => a.name.localeCompare(b.name, "en") || a.slug.localeCompare(b.slug, "en"));
    return group;
  });
}
