import type { MeritListing } from "./listing";

type RewardSignal = { band: 0 | 1 | 2 | 3 | 4; label: string; reason: string };

function unknown(label: string, reason: string): RewardSignal {
  return { band: 0, label, reason };
}

// Recognize simple award descriptions. An arbitrary dollar figure could be a
// stipend, tuition bill, income limit, or the cost of a different award.
const cash = /\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:\s?k)?(?![\w]|,\d|\.\d)/gi;
const awardLead = /^(?:(?:a|an|the|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|fifty|\d+|annual|(?:non-?)?renewable|one-time|one-year|merit|payment|worth|individual|undergraduate|cash|tuition|scholarships?|awards?|grants?|of|each|recipients?|receives?|provides?|offers?|earns?|students?|ranges?|from)\s+)*$/;
const annual = /^\s*(?:each )?(?:(?:per|a|each) (?:academic |school )?year|annually|annual|\/year)\b/;
const semester = /^\s*(?:each )?(?:(?:per|a|each) (?:academic )?(?:term|semester)|\/semester|each fall and spring|per fall or spring (?:term|semester))\b/;
const quarter = /^\s*(?:(?:per|a|each) (?:academic )?quarter|\/quarter)\b/;
const duration = /\b(?:multi|two|three|four|five|six|seven|eight|nine|ten|[2-9]|1[0-9])[- ](?:(?:consecutive|academic|school|undergraduate|regular) )*(?:years?|semesters?|terms?|quarters?)\b/;
const shared = /\b(?:pools?|pooled|aggregate|teams?|teammates?|shared|among|combined (?:prizes|awards)|total funding|scholarship fund|in (?:scholarships|prizes|awards|grants)|across\b[^.]*\b(?:awards|recipients|students|winners|scholarships))\b/;
const divided = /\b(?:split|divided?|distributed) (?:equally |evenly )?(?:by|between|across|to) (?!fall|spring|terms|semesters|the school)/;
const uncertain = /\b(?:historical(?:ly)?|prior|previous|(?:last|past) (?:year|cycle|awards?)|unconfirmed|outdated|discontinued|tentative|proposed|pending|not (?:yet )?(?:confirmed|established|final|available|offered|guaranteed)|no longer|typical(?:ly)?|average|estimated?|approximately|roughly|may vary|can vary|varies|amounts? vary|amounts? (?:depends?|can change)|amounts? and preferences vary|may adjust the (?:number or )?amount|subject to (?:available )?(?:funding|funds|endowment income)|subject to change)\b/;
const sharedCount = /\b(?:between|for|(?<!up )to) (?:up to )?(?:\d+|two|three|four|five|six|seven|eight|nine|ten|multiple|several) (?:(?:high school|college|regional|district|national|eligible|selected|winning) )?(?:winners|recipients|students|awards|scholarships|finalists)\b/;
const perRecipient = /\b(?:each (?:for|to)|per (?:student|recipient|winner)|(?:recipients|winners|students) each(?! (?:year|semester|term)))\b/;
const tuition = /^(?:(?:one|two|three|four|five|six|seven|eight|several|\d+|renewable|four-year,?|two-year,?|one year of|awards covering the equivalent of|covers?|scholarship equal to)\s+)*(full[- ](?:undergraduate |in-state |four-year )?tuition|100% of (?:annual )?tuition|full[- ](?:ride|cost of attendance))\b/;

function dollars(raw: string): number {
  return Number(raw.replace(/[$,\sk]/g, "")) * (raw.endsWith("k") ? 1_000 : 1);
}

function paymentPeriod(text: string) {
  if (annual.test(text)) return "year";
  if (semester.test(text)) return "semester";
  if (quarter.test(text)) return "quarter";
  return "";
}

/** verifiedValue includes freshness of the provider check, supplied by the caller. */
export function rewardSignal(row: MeritListing, verifiedValue: boolean): RewardSignal {
  const current = unknown("Check current value", "Confirm the current award terms with the provider before counting this amount.");
  if (!verifiedValue || !["live", "mixed-need"].includes(row.status)) return current;
  const raw = row.value.toLowerCase().trim().replace(/\s+/g, " ").replace(/[–—]/g, "-");
  // A change to recipient count or reapplication rules doesn't change a fixed payment.
  const v = raw
    .replace(/\b(?:the number of recipients varies|the foundation varies the number of scholarships|(?:prior|previous) recipients (?:may|cannot) (?:re)?apply)\b/g, "")
    .replace(/\b(?:two|four)-year (?:institution|school)\b|\bdeferral allowed up to \w+ years\b|\b\w+ years to use\/defer funds\b/g, "");
  if (uncertain.test(v)) return current;
  if (shared.test(v) || divided.test(v) || (sharedCount.test(v) && !perRecipient.test(v)) || row.tags.includes("team")) {
    return unknown("Check your share", "Check what one student can receive. A fund or team total can be divided among recipients.");
  }

  if (/\bcombined (?!with )[^.]{0,45}aid\b/.test(v)) {
    return unknown("Combined aid", "Check how much this scholarship adds after other aid is included in your offer.");
  }
  if (/\b(?:gift (?:cards?|certificates?)|vouchers?|store credit|prize package|in-kind|noncash|non-cash|retail value|seed funding|business grant|for (?:automotive )?tools\b|(?:application|entry|registration|processing|participation|submission) fees?)\b/.test(v)) {
    return unknown("Check what’s covered", "Check how much you can put toward school costs. A fee, restricted benefit or prize package may not provide spendable aid.");
  }
  if (/\b(?:(?:canadian|australian|new zealand|hong kong|singapore) dollars?|cad|nzd|aud|hkd|sgd)\b/.test(v)) {
    return unknown("Check currency", "The ranking compares dollar amounts in USD. Check the award currency and conversion rate.");
  }
  const coverage = v.match(tuition)?.[1];
  const alternatives = v.replace(/fall or spring/g, "fall and spring")
    .replace(/maximum of (?:two|three|four|five|six|eight|\d+) (?:years|semesters)/g, "limited duration");
  const renews = /\b(?:renewable|renewals?|renew)\b/.test(v) &&
    !/\b(?:non[- ]?renewable|no renewal|without renewal|(?:does|do) not renew|cannot renew|renewal (?:is )?not|renewal terms (?:are )?not|one-time)\b/.test(v);
  const renewal = renews ? " Check the conditions for renewal." : "";
  if (coverage && !/\b(?:or|half|partial|remaining|after (?:other |financial )?(?:aid|scholarships|grants)|less (?:other |financial )?(?:aid|scholarships|grants)|last[- ]dollar|differential only|tuition (?:discount|reduction|credit)|depending|only for|up to \$|capped|maximum)\b/.test(alternatives)) {
    const label = /ride|cost/.test(coverage) ? "Full cost" : v.includes("in-state") ? "In-state tuition" : "Full tuition";
    return { band: 4, label, reason: "The provider lists tuition coverage at the stated rate. Check which costs and terms qualify." + renewal };
  }

  const maximum = unknown("Maximum only", "Your award could be smaller than the published maximum. The ranking leaves this amount out.");
  const unclear = unknown("Check individual value", "Check the amount for your award and enrollment period before comparing it with other offers.");
  if (/^up to (?:the |a )?full[- ]|\b(?:award caps|award limits|as much as|as high as|capped at (?:the )?(?:actual|direct))\b/.test(v)) return maximum;
  // Compare a stated base payment without adding optional housing, travel or bonus funds.
  const base = v.split(/,? plus (?:an? (?:optional )?|up to )?\$|\. additional support can include |\. eligible nonresidents receive an additional /)[0];
  const amounts = Array.from(base.matchAll(cash));
  if (amounts.length !== base.split("$").length - 1) return unclear;
  if (/\bfirst\b/.test(v) && /\bsecond\b/.test(v) && !/\b(?:semester|year|term|fall|spring|freshman|sophomore)\b/.test(v)) {
    return unknown("Prize by placement", "Check the prize for each placement. The ranking leaves out the first-place amount.");
  }
  if (!amounts.length) {
    if (/\b(?:resident (?:tuition|rate)|tuition (?:drops|waiver|discount)|(?:half|\d+%) (?:of )?tuition)\b/.test(v)) {
      return unknown("Tuition reduction", "Compare your actual tuition rate and eligible credits. A discount depends on the price you would otherwise pay.");
    }
    return unclear;
  }
  const tier = unknown("Check your tier", "Check which category or component applies to your award before counting any of the listed amounts.");
  const differentSchedules = /\bstudents receive a one-time award\b/.test(v) && /\b(?:a year|annually|per year)\b/.test(v);
  if (amounts.length > 2 || differentSchedules) return tier;

  const [first, second] = amounts;
  // A limit on the number of awards says nothing about the size of each award.
  const prefix = base.slice(0, first.index).replace(/^(?:up to|at least) (?=\d+ |(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|fifty) )/, "");
  const before = prefix.replace(/\b(?:at least|starts? at|starting at|minimum of) $/, "");
  const after = base.slice(first.index + first[0].length);
  const minimum = before !== prefix || /^\s*(?:or more|minimum)\b/.test(after);
  if (/\b(?:up to|maximum(?: of)?|at most|capped at|no more than) $/.test(before) ||
      /^\s*(?:(?:per (?:academic )?(?:year|semester)|annually|annual) )?(?:(?:award|scholarship) )?(?:max(?:imum)?|at most|cap|ceiling)\b/.test(after)) return maximum;
  if (!awardLead.test(before) || /\b(?:income|budget|reimbursement|loan limit|total prize money)\b/.test(v)) return unclear;
  if (/^\s*(?:\+|-\s*\d|(?:million|billion|per (?:credit|hour|week|month)|monthly|hourly|in total (?:prizes|awards))\b)/.test(after)) return unclear;

  let amount = dollars(first[0]);
  let period: ReturnType<typeof paymentPeriod> | "installment" = paymentPeriod(after) || (/\bannual\b/.test(before) ? "year" : "");
  if (/^ (?:for|during) (?:the first|one) (?:academic )?year\b/.test(after) || /^ toward [^.$]+ each year\b/.test(after)) period = "year";
  let range = false;
  if (second) {
    const between = base.slice(first.index + first[0].length, second.index).trim();
    const rest = base.slice(second.index + second[0].length);
    const other = dollars(second[0]);
    if (minimum || !other || !Number.isFinite(other)) return unclear;
    if (other < amount && /\b(?:up to|maximum|at most|capped|additional|bonus|stipend|supplement)\b/.test(between + " " + rest)) return unclear;
    if (/^(?:-|to|through|or)$/.test(between) && other > amount) {
      range = true;
      period = paymentPeriod(rest) || period;
      if (/^\s*(?:million|billion|monthly|per (?:month|week|credit|hour))\b/.test(rest)) return unclear;
    } else if (other < amount && /\bin (?:two|three|four|\d+) annual installments of$/.test(between)) {
      amount = other;
      period = "year";
    } else if (other < amount && semester.test(rest) && /(?:\bpaid as|\bper (?:academic )?year,? or)$/.test(between)) {
      amount = other;
      period = "semester";
    } else if (other < amount && (/\bin (?:two|three|four|\d+) installments of$/.test(between) ||
      (/\bin (?:two|three|four|\d+)$/.test(between) && /^ installments\b/.test(rest)))) {
      amount = other;
      period = "installment";
    } else if (/^for one year to$/.test(between) && other > amount && duration.test(rest)) {
      range = true;
    } else if (!period && annual.test(rest) && other < amount &&
      /^(?:total|(?:over|across) \w+ years|paid as)\b/.test(between)) {
      // The provider explicitly supplies the installment. Never divide a total.
      amount = other;
      period = "year";
    } else {
      // If the first payment is followed by its cap or cumulative value, keep the first payment.
      const annualEquivalent = /^per semester,? or$/.test(between) && annual.test(rest);
      const summary = !paymentPeriod(rest) && (/\b(?:total(?:ing)?|in all|maximum|capped at|up to)\b/.test(between + " " + rest) || duration.test(rest));
      if (!period || other <= amount || (!annualEquivalent && !summary)) return tier;
    }
  }
  if (!amount || !Number.isFinite(amount)) return unclear;
  if (!period && duration.test(base) && (!renews || /\b(?:over|across|total|term)\b/.test(after))) {
    return unknown("Check payment schedule", "The terms mention multiple years or semesters. Check how much is available each year.");
  }
  if (!period && /\btotal\b/.test(base) && !/\b(?:each|per recipient|per student)\b/.test(base)) return unclear;

  // Keep the catalog's size thresholds, applied to one listed payment only.
  const band = amount >= 20_000 ? 3 : amount >= 5_000 ? 2 : 1;
  const size = band === 3 ? "at least $20,000" : band === 2 ? "at least $5,000 and less than $20,000" : "under $5,000";
  const once = !renews && /\b(?:once|one[- ]time|one[- ]year|non[- ]?renewable|does not renew|without renewal)\b/.test(v);
  const firstYear = !renews && /^ for the first year\b/.test(after) && period === "year";
  const unit = once && (!period || period === "year") ? " once" :
    firstYear ? " first year" : period ? " per " + period : "";
  const basis = minimum ? "The published minimum" : range ? "The low end of the range" :
    period && unit.startsWith(" per ") ? "The listed amount for one " + period : "The listed award";
  return {
    band,
    label: (range || minimum ? "From " : "") + "$" + amount.toLocaleString("en-US") + unit,
    reason: basis + " is " + size + "." + (renews ? " The ranking excludes future renewals." : "") +
      (base !== v ? " Extra benefits are excluded." : ""),
  };
}
