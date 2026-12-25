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
  brief: { label: "Brief response", full: [10, 20], ready: [5, 10] },
  short: { label: "Short response", full: [25, 60], ready: [10, 25] },
  standard: { label: "Essay", full: [45, 120], ready: [15, 40] },
  long: { label: "Long essay", full: [90, 210], ready: [30, 75] },
} as const;

// Only application instructions can add evidence to the tags. A subject
// (writing, research, film) or financial need alone doesn't establish a task.
const materials = {
  essay: /\b(?:essays?|(?:personal|career|short|biographical|artist|director's|need|your) statements?|statement of (?:purpose|musical intent|(?:education and )?career goals)|short[- ]answers?|(?:written|writing|short|scholar|personal) responses?|writing (?:supplement|prompts?)|responses?(?: of| capped at|,? (?:maximum|up to)) (?:up to )?\d+|\d+[- ]character statement|(?:write|compose|answer|explain|describe)\b.{0,55}\b\d[\d,]*[- ]words?)\b/,
  letter: /\b(?:recommendations?|recommenders?|letters? of (?:support|reference)|reference (?:letters?|forms?|questionnaires?)|(?:teacher|counselor|mentor) evaluations?|(?:teacher|professional|academic|personal) references?|(?:two|three|[23]) letters)\b/,
  contacts: /\b(?:reference contacts?|references? with contact (?:details|information)|(?:contacts?(?: details| information)?|name and email) for [^.;]{0,45}\breferences?)\b/,
  resume: /\b(?:resumes?|cv|curriculum vitae|activities (?:list|record)|list of (?:your )?activities)\b/,
  transcript: /\btranscripts?\b/,
  aid: /\b(?:fafsa|isfaa|css profile|financial[- ]aid (?:forms?|applications?|reports?|information)|financial (?:information|details|documents?|statements?|questionnaires?)|income records|student aid report|form 1040)\b/,
  portfolio: /\b(?:portfolio|work samples?|art samples?|writing samples?)\b/,
  recording: /\b(?:recorded performances?|(?:concert-quality|solo|concerto|english|performance) recordings?|youtube performance links?)\b/,
  video: /\bvideos?\b/,
  nomination: /\b(?:nomination|nominator|nominated|nominate)\b/,
  interview: /\binterviews?\b/,
  audition: /\bauditions?\b/,
};
type Material = keyof typeof materials;
const keys = Object.keys(materials) as Material[];
// A count beside a writing task can establish scope. Counts elsewhere, such
// as a selection of topics, questions for recommenders or test dates, cannot.
const quantities = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const toCount = (n: string) => Number(n) || quantities.indexOf(n) + 1;
const writingQuantity = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|1[0-2]|[1-9])\s+(?:(?:brief|short(?:-answer)?|separate|required|supplemental|additional|written|writing|honors|personal|essay|original|typed|talent-specific|\d+(?:(?: to |-)\d+)?[- ]word) ){0,4}(?:essays|responses|answers|short-answers|statements|questions|prompts)\b/;
const numberedQuestion = /\b(?:answer(?:ing)?|answers to) (?:the )?(?:one|two|three|four|five|six|seven|eight|nine|[1-9]) (?:short |personal |essay )*questions?\b/;
const writtenPiece = /\b(?:original (?:english letter|news article|story)|(?:[\w/-]+[- ](?:need|involvement|goals|activities)) (?:statement|response)|(?:a )?(?:pdf|biography|artist statement) of|(?:\d+[- ]word (?:[\w/-]+ )?(?:response|statement|reflection))|reflection in english)\b/;
const writingLength = /\b\d[\d,]*[- ](?:words?|characters?)\b/;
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
    .replace(/\(no [^()]* if [^()]*\)/g, "")
    // This is an eligibility designation. It needn't imply a later round.
    .replace(/\bnational merit (?:semi)?finalists?\b/g, "national merit recognition")
    .replace(/\badmission essay(?:\/activities)?, (?=\w+ additional honors essays)/g, "")
    .replace(/\badmission application, [^.]{1,130}(?=and the honors application with)/g, "admission application ")
    .replace(/\boptional test scores, /g, "")
    .replace(/,? and test scores if applicable\b/g, "");
  // Preserve lists under one qualifier ("no essay, transcript or letters"),
  // but don't let it cancel a different instruction after "then submit ...".
  const sections = text.split(/[;!?\n]|\.\s+|\s+(?:but|however)\s+|(?:,\s*|\s+and\s+)(?=(?:semi)?finalists?\b)/);
  const nextInstruction = /\s+then\s+|(?:,\s*(?:and )?|\s+(?:and|with)\s+)(?=(?:submit|provide|include|upload|prepare|request|write|file|no|(?:an? )?optional|(?:an? )?required|(?:an? )?(?:essay|transcript|resume|video|recommendation)s? (?:is |are )?(?:optional|not required|if applicable))\b)/;
  const clauses = sections.flatMap(s => later.test(s) ? [s] : s.split(nextInstruction));
  const mentioned = new Set<Material>();
  if (/\bvideo essays?\b/i.test(apply)) mentioned.add("essay");
  const active = new Set<Material>();
  const prompts: string[] = [];
  const activeClauses: string[] = [];
  const videoClauses: string[] = [];
  const writingTag = tags.some(tag => ["essay", "essays", "short-essay"].includes(tag));
  let alternative = false;
  for (const clause of clauses) {
    const background = /\b(?:required admission materials|admission (?:essay|requires the essay|through common application)|earlier instructions|admission recommendation(?:s| letters?) are (?:not shared|reviewed|reused)|selection (?:primarily )?considers|separate spring route|does not describe)\b/.test(clause);
    const skip = background || /\b(?:adds your transcript automatically|any requested (?:responses|aid form))\b/.test(clause) || later.test(clause) || optional.some(rule => rule.test(clause));
    if (!skip) activeClauses.push(clause);
    if (skip && /\b(?:letters?|references?)\b/.test(clause)) mentioned.add("letter");
    // Some tagged instructions give only a quantity ("500–800 words on your goals").
    // Keep those limits scoped to active student writing, away from third-party forms.
    const extraWriting = numberedQuestion.test(clause) ||
      (writingLength.test(clause) && (writtenPiece.test(clause) || /\b(?:statements|responses)\b/.test(clause))) ||
      (writingTag && (paragraph.test(clause) || /\b\d[\d,]*[- ]words?\b/.test(clause)) &&
        !/\b(?:recommendation|reference) (?:letters?|forms?)\b|\bletters? of recommendation\b/.test(clause));
    for (const key of keys) {
      if (!materials[key].test(clause) && !(key === "essay" && extraWriting)) continue;
      mentioned.add(key);
      if (skip) continue;
      if (key === "letter" && /\bartistic reference form\b/.test(clause)) continue;
      if (key === "video" && /\b(?:video interviews?|by video|video (?:applicants|route)|classes in video|other categories)\b/.test(clause)) continue;
      if (key === "aid" && /\binternational applicants (?:also )?(?:submit|provide)|for (?:institutional )?need-based aid|if also applying for need|regardless of (?:a )?financial[- ]aid/.test(clause)) continue;
      if (/\b(?:only if submitted for admission|admission (?:recommendations|materials) are reviewed)\b/.test(clause)) continue;
      if (key === "video") videoClauses.push(clause);
      active.add(key);
      if (key === "essay") {
        prompts.push(clause);
        if (/\b(?:essays?|responses?)\b.{0,55}(?:\bor\b.{0,50}\bvideos?|\btext,? video or audio)\b|\bvideo\b.{0,55}\bor\b.{0,50}\bessay\b/.test(clause)) alternative = true;
      }
    }
  }
  // A tag can summarize a later round or optional item. When that is the
  // only mention in the instructions, don't charge it to the initial round.
  function has(key: Material, ...aliases: string[]) {
    if (key === "essay" && tags.includes("no-essay") && !active.has(key)) return false;
    return mentioned.has(key) ? active.has(key) : [key, ...aliases].some(tag => tags.includes(tag));
  }
  return { text, has, prompts, alternative, initial: activeClauses.join(". "), videoClauses };
}

function writingPlan(prompts: string[], tags: string[]) {
  const separateStatement = prompts.some(prompt => /\bpersonal (?:statement|essay)\b.{0,20}\band\b.{0,25}\bessays?\b/.test(prompt)) ||
    (prompts.some(p => /\bpersonal statement\b/.test(p)) &&
      prompts.some(p => /^(?:submit|include|write)\b.*(?:\bessay\b|\bwords\b)/.test(p) && !p.includes("personal statement")));
  // Keep a single response that is described twice, but separate cumulative
  // tasks ("two essays and a short answer", "Add a 500-word essay").
  const hasPrompt = (s: string) => /\b(?:essays?|answers of|(?<!video )responses?|short[- ]answers?|personal statement|financial-need statement|\d+[- ]word (?:[\w/-]+ )?statement)\b/.test(s);
  const groups: string[][] = [[]];
  for (const prompt of prompts) {
    // A list can omit the repeated noun ("two answers ... and six of ...").
    // Expand it before looking for separate word limits.
    const normalized = prompt.replace(/\b(answers|essays|responses) ([^,]{1,36} words) and (\w+) of (?=(?:up to )?\d+ words)/, "$1 $2 and $3 $1 of ");
    const clauses = normalized.split(/,\s*(?:and )?|\s+(?:and|plus) /);
    // Independently bounded responses may omit nouns entirely, as in
    // "400 words on your goals and 200 words on your experience".
    const slots = clauses.filter(s => /\b(?:in \d[\d,]* words|\d[\d,]* words (?:on|about|responding to))\b/.test(s));
    if (!separateStatement && slots.length > 1 && !/\b(?:words or|choose|either)\b/.test(prompt)) {
      groups[0].push(slots[0]);
      for (const part of slots.slice(1)) groups.push([part]);
      continue;
    }
    const relevant = clauses.filter(hasPrompt);
    if (!separateStatement && relevant.length > 1 && !/\b(?:or|choose|either)\b/.test(prompt)) {
      groups[0].push(relevant[0]);
      for (const part of relevant.slice(1)) groups.push([part]);
    } else if (groups[0].length && /^(?:add |also |(?:write|submit|include) (?:an? )?additional )/.test(prompt)) {
      groups.push([prompt]);
    } else groups[0].push(prompt);
  }

  let assumed = false;
  const tasks = new Map<keyof typeof writing, number>();
  function add(size: keyof typeof writing, count: number) {
    tasks.set(size, (tasks.get(size) ?? 0) + count);
  }
  const sizeFor = (n: number): keyof typeof writing => n > 750 ? "long" : n > 300 ? "standard" : n <= 50 ? "brief" : "short";
  for (const group of groups) {
    const description = group.join(". ");
    const limits = description.match(/\b(?:responses|answers|essays) of ((?:\d+,? )+and \d+) words\b/);
    if (limits) {
      for (const n of limits[1].match(/\d+/g)!) add(sizeFor(Number(n)), 1);
      continue;
    }
    let count = 0;
    let longest = 0;
    let concise = tags.includes("short-essay") && groups.length === 1;
    for (const prompt of group) {
      const quantity = prompt.match(writingQuantity);
      if (quantity) {
        const prefix = prompt.slice(0, quantity.index);
        const question = /\bquestions\b/.test(quantity[0]);
        const alternative = /\b(?:one of|choose from|select from|up to)\s*$/.test(prefix);
        if (!question || numberedQuestion.test(prompt)) count = Math.max(count, alternative ? 1 : toCount(quantity[1]));
      }
      concise ||= paragraph.test(prompt) || /\b(?:short|brief)[- ](?:written |personal )?(?:essay|answer|response|question|statement)|\d+[- ]character statement/.test(prompt);
      for (const limit of prompt.matchAll(/(\d[\d,]*)[- ]words?\b/g)) {
        longest = Math.max(longest, Number(limit[1].replace(/,/g, "")));
      }
    }
    // Only infer the count from a list of topics if "each" is explicit.
    const each = description.match(/\bwords each (?:about|on) (.+)$/);
    if (!count && each && /\band\b/.test(each[1])) {
      count = each[1].split(/,\s*(?:and )?|\s+and /).length;
    }
    // For long form questionnaires with no per-response length, budget
    // short answers and surface the assumption for the student to check.
    if (!longest && count > 6 && /\bresponses\b/.test(description) && !/\bessays\b/.test(description)) concise = true;
    const plural = /\b(?:essays|responses|short[- ]answers|personal statements)\b/.test(description) ||
      (tags.includes("essays") && groups.length === 1 && !/\b(?:(?:an?|one|single) (?:short )?essay|essay of)\b/.test(description));
    if (!count && plural && !separateStatement && !/\b(?:one of|choose one|answer one)\b/.test(description)) {
      count = 2;
      assumed = true;
    }
    concise ||= !longest && /\b(?:maximum of|at most|up to) (?:\d{1,3}|1,?000) characters\b/.test(description);
    add(longest ? sizeFor(longest) : concise ? "short" : "standard", count || 1);
  }
  return {
    tasks: [...tasks].map(([size, count]) => ({ ...writing[size], count })),
    assumed, separateStatement,
  };
}

function scale([low, high]: Range, n: number): Range {
  return [low * n, high * n];
}

/** Estimate initial submission work, excluding admission, waiting and later rounds. */
export function estimateEffort(row: MeritListing, ready: readonly ReadyItem[] = []): Effort {
  const { tags } = row;
  const { text, has, prompts, alternative, initial, videoClauses } = readInstructions(row.apply, tags);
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
  if (/\bany requested (?:responses|aid form)\b/.test(text)) {
    warnings.push("Check the matched form for extra requirements. Time for conditional uploads or responses is excluded.");
  }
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
  const videoCount = Math.max(1, ...videoClauses.map(clause => {
    const n = clause.match(/\b(two|three|four|five|six|[2-6]) (?:short |separate )?video(?:s| responses)\b/);
    return n ? toCount(n[1]) : 1;
  }));
  const videoReady = scale([15, 45], videoCount);
  const preferVideo = choice && ready.includes("portfolio") && plan &&
    plan.tasks.reduce((sum, task) => sum + (ready.includes("essay") ? task.ready : task.full)[1] * task.count, 0) > videoReady[1];
  if (choice) warnings.push("This estimate counts one response format. Confirm which options the program accepts.");
  if (plan && !preferVideo) {
    if (plan.separateStatement) add("Personal statement · draft and revise", writing.standard.full, "essay", writing.standard.ready);
    for (const task of plan.tasks) {
      const label = task.label + (task.count > 1 ? "s × " + task.count : "") + " · draft and revise";
      add(label, scale(task.full, task.count), "essay", scale(task.ready, task.count));
    }
    if (/\bup to (?:two|three|four|five|[2-5]) essays\b/.test(initial)) warnings.push("This estimate covers one entry. Allow separate time for each additional essay.");
    if (plan.assumed) warnings.push("Budgeted for two written responses. Confirm the prompt count and length.");
    if (ready.includes("essay") && (plan.separateStatement || plan.tasks.length > 1 || plan.tasks.some(t => t.count > 1))) {
      warnings.push("This assumes you have a draft for every prompt. Enter your remaining minutes if only some drafts are ready.");
    }
    if (plan.tasks.some(t => t.count > 6)) warnings.push("Several prompts are listed. Check each length and adjust the estimate if any need more work.");
  }
  // Supplemental forms and open-ended fields still take work, even when
  // there isn't enough evidence to call them essays or assume a word count.
  if (!automatic && !essay && !video) {
    if (/\b(?:additional|award-specific|matched) questions\b|\bintake form\b.{0,100}\b(?:questions|supplement)\b/.test(initial)) {
      add("Complete award-specific questions", [15, 45]);
      warnings.push("Check the matched application for separate uploads or longer prompts.");
    } else if (/\b(?:write a letter of introduction|answer the prompts|explain (?:how|why|what|your)|describe (?:your|a specific|how)|show how (?:you|your))\b/.test(initial)) {
      add("Prepare the application response", [15, 40], "essay", [5, 15]);
    }
  }
  if (!admission && has("portfolio") && !(choice && chooseFormat)) add("Select and format portfolio pieces", [45, 120], "portfolio", [10, 30]);
  if (video && (!choice || preferVideo)) {
    const label = "Record, edit and check video" + (videoCount > 1 ? "s × " + videoCount : "");
    add(label, scale([60, 180], videoCount), "portfolio", videoReady);
  } else if (!admission && !video && !has("portfolio") && has("recording")) {
    add("Prepare and check recordings", [60, 180], "portfolio", [15, 45]);
    warnings.push("Allow separate time to rehearse and arrange recording space.");
  }
  // Some entries take the form of a creative sample or report rather than
  // an essay. Count the submission work once, including when a student can
  // choose among different media. Original project time remains separate.
  if (!automatic && !video && !has("portfolio") && !has("recording")) {
    if (!essay && /\b(?:poems?|poetry|original unpublished work)\b/.test(initial) && !/\b(?:anthology|recitation)\b/.test(initial)) {
      add("Prepare and format a creative entry", [45, 120], "portfolio", [10, 30]);
    } else if (/\b(?:original (?:[\w-]+ ){0,4}(?:art|artwork|photo|design)|(?:create|design|upload|submit|send)\b[^.]{0,55}\b(?:poster|designs|own photo))\b/.test(initial)) {
      add("Check and format the artwork for submission", [20, 60], "portfolio", [10, 25]);
    } else if (/\b(?:project documentation|research (?:report|paper)|executive summary|project pdf|pdf solution|abstract \(\d+ words)\b/.test(initial)) {
      add("Assemble and check project documents", [30, 90], "portfolio", [15, 35]);
    }
  }
  if (!automatic && /\bannotated bibliography\b/.test(initial)) {
    add("Annotate and verify sources", [45, 120]);
    dependencies.push("Allow extra time to find and read sources before writing annotations.");
  } else if (!automatic && /(?:\b(?:cite (?:your )?sources(?! where possible)|(?:mla(?: \d)? |parenthetical )citations|works[- ]cited (?:page|list)|(?:and (?:a )?|include a |turabian )bibliography)|, bibliography)\b/.test(initial)) {
    add("Check citations and format sources", [15, 40]);
  }
  if (!automatic && /\b(?:parent(?:s|al)?|guardian|school official|faculty sponsor|adult sponsor)\b[^.]{0,52}\b(?:consent|permission|sign(?:atures?|s)?|agree|approval)\b|\b(?:signatures?|consent|permission|approval) (?:from|of) (?:an? |your )?(?:parent|guardian|school official|faculty sponsor)\b/.test(initial)) {
    dependencies.push("Check whether a sponsor, school official or guardian must sign before the cutoff.");
  }
  if (!automatic && /\b(?:read the (?:novel|book)|read one of the)\b/.test(initial)) {
    dependencies.push("Set aside reading time before writing. This estimate covers the application itself.");
  }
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
