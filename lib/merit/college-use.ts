import classifications from "@/data/merit/college-use.json";
import type { MeritRecord } from "./listing";

// School of use is independent of both the provider and the applicant's home state.
// An outside sponsor can require a particular college. Missing terms never imply portability.
export const SCHOOL_USE = {
  general: {
    label: "General",
    badge: "General scholarship",
    detail: "Choose among eligible colleges. Check accreditation, degree and enrollment rules before you apply.",
  },
  specific: {
    label: "One college",
    badge: "College-specific",
    detail: "You must attend the college named in the award terms. Check the campus and admission requirements.",
  },
  limited: {
    label: "Limited choice",
    badge: "Limited college choice",
    detail: "Only certain colleges qualify. Check the school list, location or institution type in the rules.",
  },
  unknown: {
    label: "Rules unclear",
    badge: "Check college rules",
    detail: "We couldn’t confirm where you can use this award. Ask the sponsor about your college before applying.",
  },
} as const;

export type SchoolUse = keyof typeof SCHOOL_USE;
export const schoolUses = Object.keys(SCHOOL_USE) as SchoolUse[];
export const SCHOOL_USE_PUBLISHED = "2026-12-25";
const byId = new Map(schoolUses.flatMap(use => classifications[use].map(id => [id, use] as const)));

export function schoolUse(row: Pick<MeritRecord, "id" | "status" | "type" | "tags">): SchoolUse {
  if (row.status === "excluded" || row.status === "directory" || row.tags.includes("needs-split")) return "unknown";
  return byId.get(row.id) ?? (row.type === "college-program" ? "specific" : "unknown");
}
