export function searchWords(text: string) {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// A mention is a reason to check the rules, never proof of eligibility.
// Match the whole phrase so "York" doesn't match "Yorktown".
export function mentionsPlace(eligibility: string, place?: string) {
  if (!place) return false;
  const term = searchWords(place);
  return term.length >= 3 && !/^(?:county|public|school|district|high school|university|college|state|high|schools)$/.test(term) &&
    (" " + searchWords(eligibility) + " ").includes(" " + term + " ");
}
