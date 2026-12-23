import type { MeritListing } from "./listing";

type RewardSignal = { band: 0 | 1 | 2 | 3 | 4; label: string; reason: string };

function unknown(label: string, reason: string): RewardSignal {
  return { band: 0, label, reason };
}

// Recognize simple award descriptions. An arbitrary dollar figure could be a
// stipend, tuition bill, income limit, or the cost of a different award.
const cash = /\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:\s?k)?(?![\w]|,\d|\.\d)/gi;
const awardLead = /^(?:(?:a|an|the|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|fifty|\d+|annual|(?:non-?)?renewable|one-time|one-year|individual|undergraduate|cash|tuition|scholarships?|awards?|grants?|of|each|recipients?|receives?|provides?|earns?|students?|ranges?|from)\s+)*$/;
const annual = /^\s*(?:(?:per|a|each) (?:academic |school )?year|annually|annual|\/year)\b/;
const semester = /^\s*(?:(?:per|a|each) (?:term|semester)|\/semester)\b/;
const duration = /\b(?:multi|two|three|four|five|six|seven|eight|[2-9])[- ](?:academic |school |undergraduate )?(?:years?|semesters?|terms?)\b/;
const shared = /\b(?:pools?|pooled|aggregate|teams?|teammates?|shared|among|combined (?:prizes|awards)|total funding|scholarship fund|in (?:scholarships|prizes|awards|grants)|across\b[^.]*\b(?:awards|recipients|students|winners|scholarships))\b/;
const divided = /\b(?:split|divided?|distributed) (?:equally |evenly )?(?:by|between|across|to) (?!fall|spring|terms|semesters|the school)/;
const uncertain = /\b(?:historical(?:ly)?|prior|previous|(?:last|past) (?:year|cycle|awards?)|unconfirmed|outdated|discontinued|tentative|proposed|pending|not (?:yet )?(?:confirmed|established|final|available|offered|guaranteed)|no longer|typical(?:ly)?|average|estimated?|approximately|roughly|may vary|can vary|varies|subject to change)\b/;
const sharedCount = /\b(?:between|for|to) (?:up to )?(?:\d+|two|three|four|five|six|seven|eight|nine|ten|multiple|several) (?:winners|recipients|students|awards|scholarships)\b/;
const tuition = /^(?:(?:one|two|three|four|five|six|seven|eight|several|\d+|renewable|four-year|two-year|covers?|scholarship equal to)\s+)*(full[- ](?:undergraduate |in-state |four-year )?tuition|100% of (?:annual )?tuition|full[- ](?:ride|cost of attendance))\b/;

function dollars(raw: string): number {
  return Number(raw.replace(/[$,\sk]/g, "")) * (raw.endsWith("k") ? 1_000 : 1);
}

/** verifiedValue includes freshness of the provider check, supplied by the caller. */
export function rewardSignal(row: MeritListing, verifiedValue: boolean): RewardSignal {
  const v = row.value.toLowerCase().trim().replace(/\s+/g, " ").replace(/[–—]/g, "-");
  if (!verifiedValue || !["live", "mixed-need"].includes(row.status) || uncertain.test(v)) {
    return unknown("Check current value", "Confirm the current award terms with the provider before counting this amount.");
  }
  if (shared.test(v) || divided.test(v) || (sharedCount.test(v) && !/\beach\b/.test(v)) || row.tags.includes("team")) {
    return unknown("Check your share", "Check what one student can receive. A fund or team total can be divided among recipients.");
  }

  const coverage = v.match(tuition)?.[1];
  const alternatives = v.replace(/fall or spring/g, "fall and spring");
  const renews = /\b(?:renewable|renewals?|renew)\b/.test(v) &&
    !/\b(?:non[- ]?renewable|no renewal|without renewal|does not renew|cannot renew|renewal (?:is )?not|one-time)\b/.test(v);
  const renewal = renews ? " Check the conditions for renewal." : "";
  if (coverage && !/\b(?:or|half|partial|remaining|after (?:other |financial )?aid|last[- ]dollar|depending|only for|up to \$|capped|maximum)\b/.test(alternatives)) {
    const label = /ride|cost/.test(coverage) ? "Full cost" : v.includes("in-state") ? "In-state tuition" : "Full tuition";
    return { band: 4, label, reason: "The provider lists tuition coverage at the stated rate. Check which costs and terms qualify." + renewal };
  }

  const maximum = unknown("Maximum only", "Your award could be smaller than the published maximum. The ranking leaves this amount out.");
  const unclear = unknown("Check individual value", "Check the amount for your award and enrollment period before comparing it with other offers.");
  if (/^up to (?:the |a )?full[- ]/.test(v)) return maximum;
  const amounts = Array.from(v.matchAll(cash));
  if (!amounts.length || amounts.length > 2 || amounts.length !== v.split("$").length - 1) return unclear;

  const [first, second] = amounts;
  // A limit on the number of awards says nothing about the size of each award.
  const before = v.slice(0, first.index).replace(/^(?:up to|at least) (?=\d+ |(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|fifty) )/, "");
  const after = v.slice(first.index + first[0].length);
  if (/\b(?:up to|maximum(?: of)?|at most|capped at) $/.test(before) ||
      /^\s*(?:(?:per (?:academic )?(?:year|semester)|annually|annual) )?(?:max(?:imum)?|at most|cap|ceiling)\b/.test(after)) return maximum;
  if (!awardLead.test(before) || /\b(?:income|budget|reimbursement|loan limit)\b/.test(v)) return unclear;
  if (/^\s*(?:\+|-\s*\d|(?:million|billion|per (?:credit|hour|month)|minimum|in total (?:prizes|awards))\b)/.test(after)) return unclear;

  let amount = dollars(first[0]);
  let period = annual.test(after) || /\bannual\b/.test(before) ? "year" : semester.test(after) ? "semester" : "";
  if (/^ for (?:the first|one) year\b/.test(after)) period = "year";
  let range = false;
  if (second) {
    const between = v.slice(first.index + first[0].length, second.index).trim();
    const rest = v.slice(second.index + second[0].length);
    const other = dollars(second[0]);
    if (/^(?:-|to|through)$/.test(between) && other > amount) {
      range = true;
      if (annual.test(rest)) period = "year";
      if (semester.test(rest)) period = "semester";
    } else if (!period && annual.test(rest) && other < amount &&
      /^(?:total|(?:over|across) \w+ years|paid as)\b/.test(between) &&
      !/\b(?:up to|maximum|at most|capped|additional|bonus|stipend|supplement)\b/.test(between + " " + rest)) {
      // The provider explicitly supplies the installment. Never divide a total.
      amount = other;
      period = "year";
    } else if (!period || other <= amount || annual.test(rest) || semester.test(rest) ||
      !/\b(?:total(?:ing)?|in all|maximum|capped at|up to)\b/.test(between + " " + rest) && !duration.test(rest)) {
      return unclear;
    }
  }
  if (!amount || !Number.isFinite(amount)) return unclear;
  if (!period && duration.test(v) && (!renews || /\b(?:over|across|total)\b/.test(after))) {
    return unknown("Check payment schedule", "The terms mention multiple years or semesters. Check how much is available each year.");
  }
  if (!period && /\btotal\b/.test(v) && !/\b(?:each|per recipient|per student)\b/.test(v)) return unclear;

  // Keep the catalog's size thresholds, applied to one listed payment only.
  const band = amount >= 20_000 ? 3 : amount >= 5_000 ? 2 : 1;
  const size = band === 3 ? "at least $20,000" : band === 2 ? "at least $5,000 and less than $20,000" : "under $5,000";
  const once = !renews && /\b(?:one[- ]time|one[- ]year|non[- ]?renewable|does not renew|without renewal)\b/.test(v);
  const unit = once && period !== "semester" ? " once" : period ? " per " + period : "";
  const basis = range ? "The low end of the range" : period && !once ? "The listed amount for one " + period : "The listed award";
  return {
    band,
    label: (range ? "From " : "") + "$" + amount.toLocaleString("en-US") + unit,
    reason: basis + " is " + size + "." + (renews ? " The ranking excludes future renewals." : ""),
  };
}
