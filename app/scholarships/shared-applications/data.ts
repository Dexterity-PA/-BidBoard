import groups from "@/data/merit/shared-applications.json";
import { LISTINGS, getVerification } from "@/lib/merit/catalog";
import { stateTags } from "@/lib/merit/listing";
import { formPath, formSlug, FORMS_PUBLISHED } from "@/lib/merit/shared-forms";

const byId = new Map(LISTINGS.map(l => [l.id, l]));
export const forms = groups.map(group => {
  const awards = group.ids.map(id => {
    const row = byId.get(id);
    if (!row?.deadlineDate || getVerification(row)?.outcome !== "verified") {
      throw new Error("Missing dated verified award for shared application " + id);
    }
    return { ...row, deadlineDate: row.deadlineDate };
  }).sort((a,b) => a.deadlineDate.localeCompare(b.deadlineDate) || a.name.localeCompare(b.name, "en"));
  const dates = [...new Set(awards.map(a => a.deadlineDate))];
  const states = [...new Set(awards.flatMap(stateTags))].sort();
  const modified = awards.reduce((day, row) => {
    const checked = getVerification(row)!.checkedAt;
    return checked > day ? checked : day;
  }, FORMS_PUBLISHED as string);
  return {
    ...group, slug: formSlug(group.provider), path: formPath(group.provider),
    awards, dates, states, modified,
  };
}).sort((a, b) => a.dates[0].localeCompare(b.dates[0]) || a.provider.localeCompare(b.provider, "en"));

export const bySlug = new Map(forms.map(f => [f.slug, f]));
export const directory = forms.map(({provider, mode, states, dates, awards, path}) => ({
  provider, mode, states, dates, count: awards.length, path,
}));
