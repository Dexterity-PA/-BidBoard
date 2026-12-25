import { SCHOOL_USE, schoolUse } from "./college-use";
import { TYPE_LABEL, type MeritListing } from "./listing";
import { SITE_URL } from "./site";

// Treat all provider-supplied text as data, including strings that spreadsheet
// software might otherwise interpret as formulas when opening a CSV.
function field(raw: string) {
  const singleLine = raw.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  const value = /^[=+@-]/.test(singleLine) ? "'" + singleLine : singleLine;
  return '"' + value.replaceAll('"', '""') + '"';
}

/** Export only public listing fields. Neither profile answers nor match results are included. */
export function resultsCSV(results: MeritListing[]) {
  const rows = [
    ["Award", "Provider", "Type", "Where you can use it", "Award value", "Primary date", "Check all deadlines and times", "Eligibility", "Official source", "Meritously page"],
    ...results.map(l => [l.name, l.provider, TYPE_LABEL[l.type], SCHOOL_USE[schoolUse(l)].badge, l.value, l.deadlineDate ?? "", l.deadline, l.eligibility,
      l.sources[0] ?? "", SITE_URL + "/scholarships/" + l.slug]),
  ];
  return "\uFEFF" + rows.map(row => row.map(field).join(",")).join("\r\n") + "\r\n";
}

export function downloadResults(results: MeritListing[], today: string) {
  const file = new Blob([resultsCSV(results)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "meritously-awards-" + today + ".csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
