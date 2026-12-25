import groups from "@/data/merit/shared-applications.json";

export const FORMS_PATH = "/scholarships/shared-applications";
export const FORMS_PUBLISHED = "2026-12-25";
export const formByAward = new Map(groups.flatMap(group => group.ids.map(id => [id, group] as const)));

export function formSlug(provider: string) {
  return provider.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[’']/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function formPath(provider: string) {
  return FORMS_PATH + "/" + formSlug(provider);
}
