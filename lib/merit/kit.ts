import type { MeritListing } from "./listing";

export const KIT_LIMIT = 8;
export const KIT_PATH = "/scholarships/application-kit";
export function kitPath(ids: string[]) {
  const clean = Array.from(new Set(ids.filter(id => /^[a-z0-9]{1,12}$/i.test(id)))).slice(0,KIT_LIMIT);
  return KIT_PATH + (clean.length ? "?awards=" + clean.join(",") : "");
}

export function kitSelection(raw: string | string[] | undefined, rows: MeritListing[]) {
  if (typeof raw !== "string" || raw.length > 150) return [];
  const ids = [...new Set(raw.split(","))];
  return ids.flatMap(id => {
    const row = rows.find(r => r.status !== "excluded" && r.id === id);
    return row ? [row] : [];
  }).slice(0,KIT_LIMIT);
}

export const KIT_GROUPS = [
  ["eligibility", "Check eligibility and deadlines", [], "Review the official form, any earlier school dates and the exact time zone."],
  ["nomination", "Arrange nominations", ["nomination"], "Ask who can nominate you and check your school’s internal cutoff."],
  ["letters", "Request recommendations", ["recommendations"], "Give each writer a list of programs and delivery instructions. A letter may need a separate upload for each sponsor."],
  ["records", "Collect transcripts", ["transcript","transcripts"], "Check which programs need an official copy sent directly by your school."],
  ["resume", "Update your résumé", ["resume","résumé"], "Keep your activities, dates and hours together. Check page limits for each application."],
  ["essays", "Prepare written responses", ["essay","essays","short-essay"], "Collect examples from your experience. Answer each prompt separately and check originality rules."],
  ["creative", "Prepare creative work", ["audition","portfolio","video","speech"], "Check length, ownership and format. Test viewing links while signed out."],
  ["forms", "Complete financial aid forms", ["fafsa-required","financial-aid-form"], "Verify which financial forms each provider accepts and when they must arrive."],
  ["interview", "Plan for interviews", ["interview"], "Check whether interviews are by invitation and which dates you must reserve."],
  ["submit", "Confirm submission", [], "Open each portal to check the status, including any forms sent separately. Save your confirmation."],
] as const;

export function groupKitTasks(awards: MeritListing[]) {
  return KIT_GROUPS.map(([key,title,tags,help])=>({
    key,title,help,
    rows: awards.filter(l => !tags.length || tags.some(tag=>l.tags.includes(tag))),
  })).filter(group=>group.rows.length);
}
