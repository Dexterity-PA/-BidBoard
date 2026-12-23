import type { MeritListing } from "./listing";

export type ReadyItem = "essay" | "letter" | "resume" | "transcript" | "portfolio" | "aid";
export const EFFORT_NOTE = "These ranges estimate active time for the initial application. Check the form for extra steps and allow time for others to respond.";
export const READY_LABELS: Record<ReadyItem, string> = {
  essay: "Essay drafts",
  letter: "Recommendation arranged",
  resume: "Résumé or activities list",
  transcript: "Current transcript",
  portfolio: "Portfolio or recording",
  aid: "Financial aid paperwork",
};

export type Effort = {
  low: number;
  high: number;
  tasks: { label: string; low: number; high: number; prepared: boolean }[];
  warnings: string[];
  automatic: boolean;
  dependencies: string[];
};

// These are planning allowances in active student minutes. Prepared materials
// still need to be adapted, checked against this program's rules and delivered.
type Range = readonly [low: number, high: number];
const writing = {
  short: { label: "Short response", full: [25, 60], ready: [10, 25] },
  standard: { label: "Essay", full: [45, 120], ready: [15, 40] },
  long: { label: "Long essay", full: [90, 210], ready: [30, 75] },
} as const;

// Only application instructions can add evidence to the tags. A subject
// (writing, research, film) or financial need alone doesn't establish a task.
const materials = {
  essay: /\b(?:essays?|personal statements?|short[- ]answers?|(?:written|short|scholar) responses?|writing supplement|responses?(?: of|,? (?:maximum|up to)) (?:up to )?\d+|\d+[- ]character statement|(?:write|compose|answer|explain|describe)\b.{0,55}\b\d[\d,]*[- ]words?)\b/,
  letter: /\b(?:recommendations?|recommenders?|letters? of (?:support|reference)|(?:teacher|counselor|mentor) evaluations?|(?:teacher|professional|academic|personal) references?|(?:two|three|[23]) letters)\b/,
  contacts: /\b(?:reference contacts?|references? with contact (?:details|information)|(?:contacts?(?: details| information)?|name and email) for [^.;]{0,45}\breferences?)\b/,
  resume: /\b(?:resumes?|cv|curriculum vitae|activities (?:list|record)|list of (?:your )?activities)\b/,
  transcript: /\btranscripts?\b/,
  aid: /\b(?:fafsa|isfaa|css profile|financial[- ]aid (?:forms?|applications?|reports?)|financial (?:information|details|documents?|statements?)|student aid report|form 1040)\b/,
  portfolio: /\b(?:portfolio|work samples?|art samples?|writing samples?)\b/,
  video: /\bvideos?\b/,
  nomination: /\b(?:nomination|nominator|nominated|nominate)\b/,
  interview: /\binterviews?\b/,
  audition: /\bauditions?\b/,
};
type Material = keyof typeof materials;
const keys = Object.keys(materials) as Material[];
const paragraph = /\b(?:one|single|1)[- ]paragraph\b/;
const later = /\b(?:(?:(?:quarter|semi)-?)?finalists?|winners?|recipients?|selectees|(?:advancing|selected) (?:applicants|candidates|students|teams)|if (?:selected|invited|chosen|shortlisted)|second (?:round|stage)|after selection)\b/;
const optional = [
  // Word limits and formatting rules can contain "no" or "without" too.
  /\b(?:no(?! (?:more|fewer|longer|later) than| financial need)|neither|without(?! ai| waiting| identifying))\b/,
  /\b(?:optional|encouraged|recommended|suggested|waived|if (?:available|requested|applicable))\b/,
  /\b(?:may (?:be requested|submit|include|provide|require)|need not|(?:do not|don't|doesn't) (?:need|require|submit|send|include))\b/,
  /\bnot (?:required|needed|necessary|accepted|considered|permitted|submit|send|include|accept|require|have to)\b/,
];

function readInstructions(apply: string, tags: string[]) {
  const text = apply.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[–—]/g, "-").replace(/’/g, "'").replace(/\bu\.s\./g, "us").replace(/\bvideo essays?\b/g, "video")
    // An authorship policy about essays is not a second writing prompt.
    .replace(/\bai[- ](?:written|generated|assisted) (?:essays?|responses?)\b/g, "ai writing")
    .replace(/\(no [^()]* if [^()]*\)/g, "");
  // Preserve lists under one qualifier ("no essay, transcript or letters"),
  // but don't let it cancel a different instruction after "then submit ...".
  const sections = text.split(/[;!?\n]|\.\s+|\s+(?:but|however)\s+|(?:,\s*|\s+and\s+)(?=(?:semi)?finalists?\b)/);
  const nextInstruction = /\s+then\s+|(?:,\s*(?:and )?|\s+(?:and|with)\s+)(?=(?:submit|provide|include|upload|prepare|request|write|file|no|(?:an? )?optional)\b)/;
  const clauses = sections.flatMap(s => later.test(s) ? [s] : s.split(nextInstruction));
  const mentioned = new Set<Material>();
  if (/\bvideo essays?\b/i.test(apply)) mentioned.add("essay");
  const active = new Set<Material>();
  const prompts: string[] = [];
  const writingTag = tags.some(tag => ["essay", "essays", "short-essay"].includes(tag));
  let alternative = false;
  for (const clause of clauses) {
    const skip = later.test(clause) || optional.some(rule => rule.test(clause));
    if (skip && /\b(?:letters?|references?)\b/.test(clause)) mentioned.add("letter");
    // Some tagged instructions give only a quantity ("500–800 words on your goals").
    // Keep those limits scoped to active student writing, away from third-party forms.
    const taggedLimit = writingTag && (paragraph.test(clause) || /\b\d[\d,]*[- ]words?\b/.test(clause)) &&
      !/\b(?:recommendation|reference) (?:letters?|forms?)\b|\bletters? of recommendation\b/.test(clause);
    for (const key of keys) {
      if (!materials[key].test(clause) && !(key === "essay" && taggedLimit)) continue;
      mentioned.add(key);
      if (skip) continue;
      if (key === "video" && /\b(?:video interviews?|by video|video (?:applicants|route)|classes in video|other categories)\b/.test(clause)) continue;
      if (key === "aid" && /\binternational applicants (?:also )?(?:submit|provide)|for (?:institutional )?need-based aid|if also applying for need|regardless of (?:a )?financial[- ]aid/.test(clause)) continue;
      if (/\b(?:only if submitted for admission|admission (?:recommendations|materials) are reviewed)\b/.test(clause)) continue;
      active.add(key);
      if (key === "essay") {
        prompts.push(clause);
        if (/\b(?:essays?|responses?)\b.{0,55}\bor\b.{0,50}\bvideos?\b|\bvideo\b.{0,55}\bor\b.{0,50}\bessay\b/.test(clause)) alternative = true;
      }
    }
  }
  // A tag can summarize a later round or optional item. When that is the
  // only mention in the instructions, don't charge it to the initial round.
  function has(key: Material, ...aliases: string[]) {
    return mentioned.has(key) ? active.has(key) : [key, ...aliases].some(tag => tags.includes(tag));
  }
  return { text, has, prompts, alternative };
}

function writingPlan(prompts: string[], tags: string[]) {
  const countWords = ["one", "two", "three", "four", "five", "six"];
  let count = 1;
  let plural = tags.includes("essays") && !prompts.some(p => /\b(?:one|single) (?:short )?essay\b/.test(p));
  let longest = 0;
  let short = tags.includes("short-essay");
  for (const prompt of prompts) {
    // Limit the search to the words next to the task, not a count of
    // recommendations elsewhere in the sentence or a 500-word limit.
    const quantity = prompt.match(/\b(two|three|four|five|six|[2-9])\s+(?:(?:short|separate|supplemental|additional|written|honors|personal|\d+(?:(?: to |-)\d+)?[- ]word) ){0,3}(?:essays|responses|answers|short-answers)\b/);
    if (quantity) count = Math.max(count, Number(quantity[1]) || countWords.indexOf(quantity[1]) + 1);
    const limits = prompt.match(/\bresponses of ((?:\d+,? )+and \d+) words\b/);
    if (limits) count = Math.max(count, limits[1].match(/\d+/g)!.length);
    plural ||= /\b(?:essays|responses|short[- ]answers)\b/.test(prompt);
    short ||= paragraph.test(prompt) || /\bshort[- ](?:essay|answer|response)|\d+[- ]character statement/.test(prompt);
    for (const limit of prompt.matchAll(/(\d[\d,]*)[- ]words?\b/g)) {
      longest = Math.max(longest, Number(limit[1].replace(/,/g, "")));
    }
  }
  const separateStatement = prompts.some(prompt => /\bpersonal (?:statement|essay)\b.{0,20}\band\b.{0,25}\bessays?\b/.test(prompt)) ||
    (prompts.some(p => /\bpersonal statement\b/.test(p)) &&
      prompts.some(p => /^(?:submit|include|write)\b.*(?:\bessay\b|\bwords\b)/.test(p) && !p.includes("personal statement")));
  const assumed = plural && count === 1 && !separateStatement;
  const size = longest > 750 ? writing.long : (longest ? longest <= 300 : short) ? writing.short : writing.standard;
  return { ...size, count: assumed ? 2 : count, assumed, separateStatement };
}

/** Estimate initial submission work, excluding admission, waiting and later rounds. */
export function estimateEffort(row: MeritListing, ready: readonly ReadyItem[] = []): Effort {
  const { tags } = row;
  const { text, has, prompts, alternative } = readInstructions(row.apply, tags);
  const tagged = (...names: string[]) => names.some(name => tags.includes(name));
  const automatic = !tagged("separate-application", "honors-application") &&
    (tagged("automatic-consideration") || (row.type !== "competition" &&
      /\b(?:no separate (?:\w+ ){0,3}(?:application|form)|automatic (?:merit )?consideration|considered automatically)\b/.test(text)));
  const admission = automatic && row.type === "college-program";
  const tasks: Effort["tasks"] = [];
  const warnings: string[] = [];
  const dependencies: string[] = [];
  function add(label: string, range: Range, item?: ReadyItem, reduced?: Range) {
    const prepared = Boolean(item && reduced && ready.includes(item));
    const [low, high] = prepared && reduced ? reduced : range;
    tasks.push({ label, low, high, prepared });
  }

  add("Check eligibility and dates", [5, 10]);
  if (automatic) {
    if (admission) warnings.push("Assumes your admission application is complete. Only extra scholarship work is counted.");
    if (tagged("checkbox-opt-in") || /\bopt in\b/.test(text)) add("Check the opt-in and save proof", [5, 10]);
  } else {
    add(tagged("honors-application") ? "Complete the honors form" : "Complete the application form", [10, 25]);
  }
  if (tagged("invitation-only", "invitation-required")) dependencies.push("Check whether you need an invitation before starting.");
  if (!admission && has("nomination", "self-nomination", "nominator")) {
    add("Arrange the nomination", [10, 25]);
    dependencies.push(tagged("self-nomination") ? "Check whether you can nominate yourself." : "Check whether the nominator has an earlier deadline.");
  }
  const contactOnly = has("contacts") && !/\b(?:recommendations?|reference (?:letters?|forms?)|letters? of reference|references? (?:can |must |will )?(?:submit|complete|send|upload))\b/.test(text);
  if (!admission && contactOnly) {
    add("Confirm reference contact details", [5, 15], "letter", [5, 10]);
    dependencies.push("Ask permission before listing a reference.");
  } else if (!admission && has("letter", "recommendations", "recommendation", "references")) {
    add("Coordinate recommendations or references", [15, 35], "letter", [5, 15]);
    dependencies.push("Give your recommender time to send their part.");
  }
  if (!admission && has("transcript", "transcripts")) {
    add("Request or upload transcripts", [10, 20], "transcript", [5, 10]);
    dependencies.push("Check when the school can release your records.");
  }
  if (has("aid", "fafsa-required", "financial-aid-form", "fafsa")) {
    add("Gather financial aid information", [20, 60], "aid", [5, 15]);
    dependencies.push("Allow extra time for family information and any required aid filings.");
  }
  if (!admission && has("resume")) add("Prepare a résumé or activities list", [25, 60], "resume", [5, 15]);

  const essay = !admission && has("essay", "essays", "short-essay");
  const video = !admission && has("video", "video-essay");
  const chooseFormat = /\b(?:choose|one of each|or other format)\b/.test(text) && /\bessay\b.{0,100}\bvideo\b|\bvideo\b.{0,100}\bessay\b/.test(text);
  const choice = essay && video && (alternative || chooseFormat);
  const plan = essay ? writingPlan(prompts, tags) : null;
  const videoReady: Range = [15, 45];
  const preferVideo = choice && ready.includes("portfolio") && plan &&
    (!ready.includes("essay") || plan.ready[1] * plan.count > videoReady[1]);
  if (choice) warnings.push("This estimate counts one response format. Confirm which options the program accepts.");
  if (plan && !preferVideo) {
    if (plan.separateStatement) add("Personal statement · draft and revise", writing.standard.full, "essay", writing.standard.ready);
    const scale = ([low, high]: Range): Range => [low * plan.count, high * plan.count];
    add(plan.label + (plan.count > 1 ? "s × " + plan.count : "") + " · draft and revise", scale(plan.full), "essay", scale(plan.ready));
    if (plan.assumed) warnings.push("Budgeted for two written responses. Confirm the prompt count and length.");
  }
  if (!admission && has("portfolio") && !(choice && chooseFormat)) add("Select and format portfolio pieces", [45, 120], "portfolio", [10, 30]);
  if (video && (!choice || preferVideo)) add("Record, edit and check video", [60, 180], "portfolio", videoReady);
  if (tagged("research-required", "creative-work", "portfolio", "speech") || row.type === "competition" || has("audition")) {
    warnings.push("Budget separately for original projects, research, rehearsal or competition events.");
  }
  if (has("interview") || has("audition") || later.test(text) || tagged("finalist-round")) {
    dependencies.push("Allow separate time for interviews, auditions or later rounds that apply.");
  }
  if (tagged("team", "local-route")) dependencies.push("Check your team or local organizer’s deadlines.");
  add(automatic ? "Confirm automatic consideration" : "Review, submit and save proof", [5, 10]);
  if (row.status === "directory" || row.status === "watchlist" || tagged("needs-split")) {
    warnings.push("Confirm the current program and application route before using this estimate.");
  }
  if (!automatic && tasks.length === 3) warnings.push("Only the form and basic checks are included. Look for other materials in the full instructions.");
  return {
    low: tasks.reduce((sum, task) => sum + task.low, 0),
    high: tasks.reduce((sum, task) => sum + task.high, 0),
    tasks, warnings, automatic, dependencies,
  };
}
