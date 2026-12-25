import { admitsInternational, byActivity, byField, byRegion } from "./interests";
import { statewidePrograms } from "./state-programs";
import { schoolUse } from "./college-use";
import { completed, type RecordsById } from "./outcomes";
import { formByAward } from "./shared-forms";
import { mentionsPlace } from "./local-interest";
import { incompatible, finishFirst, hasExclusiveEntry } from "./priority-portfolio";
import { exportableDate } from "./award-calendar";
import { daysUntil, stateTags } from "./listing";
import { READY_LABELS, estimateEffort, type ReadyItem } from "./effort";
import { EMPTY_PROFILE, type Profile } from "./match";
import { priorityGates, type Stage } from "./priority-gates";
import { formatMinutes, isIndividual, validMinutes } from "./priority-path";
import { rewardSignal } from "./priority-value";
import type { BrowseListing } from "./search";
import broadRoutes from "@/data/merit/priority-routes.json";
import specialChecks from "@/data/merit/priority-checks.json";

export const GOALS = { balanced: "Balance time and award", quick: "Least work first", value: "Larger awards first", soon: "Nearest dates first" };
export const SCOPES = {
  explore: "Scholarships and contests",
  general: "General scholarships",
  specific: "College-specific scholarships",
  limited: "Limited college choice",
  statewide: "Statewide awards",
  regional: "Regional awards",
  majors: "Major and career awards",
  activities: "Extracurricular awards",
  international: "Open to international students",
  scholarship: "Outside scholarships",
  "college-program": "College programs",
  competition: "Competitions",
  all: "Full catalogue",
  list: "My shortlist",
};
export type Preferences = {
  place?: string; profile: Profile; stage: Stage; ready: ReadyItem[]; minutes: number;
  scope: keyof typeof SCOPES; goal: keyof typeof GOALS; ids: string[];
  finishMore?:boolean; useHistory?:boolean; avoidFees?:boolean; avoidLetters?:boolean;
  byAward?: Record<string, Partial<Record<ReadyItem,boolean>>>;
  confirmed: string[]; skipped: string[]; estimates: Record<string, number>;
};
export const DEFAULTS: Preferences = {
  profile: EMPTY_PROFILE, stage: "any", ready: [], minutes: 60, goal: "balanced",
  scope: "explore", ids: [], confirmed: [], skipped: [], estimates: {},
};
const routes = new Map(broadRoutes.map(r=>[r.id,r]));
const specific = new Map((specialChecks as { ids:string[];check:string }[]).flatMap(g=>g.ids.map(id=>[id,g.check] as const)));
export const LANES = { start: "Ranked", check: "Verify with provider", later: "Set aside" };
type Lane = keyof typeof LANES;

function barriers(row: BrowseListing, today: string) {
  if (!isIndividual(row)) return { stop:"This listing covers multiple programs. Choose an individual award first." };
  if (row.deadlineDate && row.deadlineDate < today) return { stop:"The first listed date has passed. A later round may require an earlier application." };
  if (!row.deadlineDate) return { hold:"No confirmed primary date. Check for a rolling or upcoming window." };
  if (row.status === "watchlist" || !row.verified) return { hold:"Some terms still need verification. Review the source notes on the award page." };
  if (!exportableDate(row, today)) return { hold:"The date needs a fresh source check. Confirm it with the provider." };
  return {};
}

const materials=Object.keys(READY_LABELS) as ReadyItem[];
export function readyFor(id:string,p:Preferences) {
  return materials.filter(key=>p.byAward?.[id]?.[key] ?? p.ready.includes(key));
}

// Calculate the counterfactuals on visible cards only, never the full catalogue.
export function materialChoices(row:BrowseListing,p:Preferences){
  const ready=readyFor(row.id,p);
  const cost=estimateEffort(row,ready).high;
  return materials.flatMap(key=>{
    const on=ready.includes(key);
    const other=estimateEffort(row,on ? ready.filter(k=>k!==key) : [...ready,key]).high;
    const minutes=on?other-cost:cost-other;
    if(minutes<=0 && !Object.hasOwn(p.byAward?.[row.id] ?? {},key)) return [];
    return [{key,on,minutes}];
  }).sort((a,b)=>b.minutes-a.minutes);
}

export function evaluate(row: BrowseListing, p: Preferences, today:string, log?:RecordsById) {
  const { profile, stage, minutes } = p;
  const ready=readyFor(row.id,p);
  const gate = priorityGates(row, profile, stage, today);
  const { stop, hold: verificationHold } = barriers(row,today);
  const form = formByAward.get(row.id);
  const loggedForm = p.useHistory && log && form?.mode === "single" &&
    form.ids.some(id => id !== row.id && log[id] && completed(log[id]));
  // A submission for a sibling award is a reason to check coverage.
  // Never infer that this particular award has been submitted or won.
  const checkSubmission = !!loggedForm && !verificationHold && !stop && !p.confirmed.includes(row.id);
  const hold = verificationHold || (checkSubmission
    ? "Your time log shows this form was submitted for another award. Check that you selected this fund before starting again."
    : undefined);
  const left = row.deadlineDate ? daysUntil(row.deadlineDate, today) : null;
  const effort = estimateEffort(row, ready);
  const reward = rewardSignal(row, !hold && !stop);
  const override = validMinutes(p.estimates[row.id]) ? p.estimates[row.id] : null;
  const cost = override ?? effort.high;
  const skipped = p.skipped.includes(row.id);
  const historyBlock = p.useHistory && log?.[row.id] && log[row.id].status!=="in_progress" ? "Submitted, decided or skipped in your time log. Turn off Use my time log to review again." :
    p.useHistory && log && hasExclusiveEntry(row.id) && Object.values(log).some(r=>incompatible(row.id,r.id) && !["skipped","in_progress"].includes(r.status)) ?
      "Your time log shows you already submitted the other entry. The sponsor allows only one." : undefined;
  const needsLetter = p.avoidLetters && !ready.includes("letter") && effort.tasks.some(t=>/recommend/i.test(t.label));
  const preferenceBlock = p.avoidFees && row.tags.includes("fee") ? "You chose to avoid listed fees." :
    needsLetter ?
      "You chose to avoid new recommendations. Mark the letter ready or change your preferences." : undefined;
  const conflict = stop || gate.conflicts[0] || historyBlock || preferenceBlock;
  const confirmed = !conflict && !hold && p.confirmed.includes(row.id);
  const originalWork=row.type==="competition" && !row.tags.some(t=>["essay","short-essay","essays"].includes(t));
  const questions = [...new Set([
    hold, left === 0 && "The listed date is today. Check the exact cutoff and local time before doing any work.",
    specific.get(row.id),
    effort.automatic && "Have you already completed the underlying application?",
    originalWork && "Is your entry ready? Original project work and event time are extra.",
    ...gate.checks,
    left !== null && left <= 7 && effort.dependencies.length > 0 && "Can everyone involved meet the cutoff?",
  ].filter((s): s is string => !!s))];
  const lane: Lane = skipped || conflict ? "later" : hold ? "check" : "start";
  const place = stateTags(row);
  const nearby = profile.state && place.includes(profile.state);
  const aligned = gate.strengths.filter(s => !/automatic/i.test(s)).length;
  const mismatch = place.length > 0 && !!profile.state && !nearby;
  const remaining = left ?? Infinity;
  const urgency = remaining <= 7 ? 4 : remaining <= 21 ? 3 : remaining <= 45 ? 2 : remaining <= 90 ? 1 : 0;
  const extraWork = originalWork && !override && !ready.includes("portfolio");
  const fits = cost <= minutes;
  const effortWeight = cost <= 45 ? 3 : cost <= 90 ? 2 : cost <= 180 ? 1 : 0;
  const hasMaterial = effort.tasks.some(t=>t.prepared) && !override;
  // Sorting weights express a planning preference only. They never represent
  // selection odds, expected money or a dollar return on student time.
  // Only count narrow matches here. Broader relationships warrant checking, not a ranking bonus.
  const fieldMatch=profile.field!=="undecided" && (
    row.tags.includes("major:"+profile.field) ||
    (profile.field==="business" && row.tags.includes("major:accounting")) ||
    (profile.field==="math" && row.tags.includes("major:mathematics")) ||
    (profile.field==="arts" && row.tags.includes("major:art"))
  );
  const namedPlace = !mismatch && !conflict && mentionsPlace(row.eligibility, p.place);
  const fit = (fieldMatch?4:0) + (nearby ? 4 : mismatch ? -6 : 0) + Math.min(3,aligned) + (hasMaterial ? 1 : 0);
  const benefit = reward.band * 2;
  const risk = confirmed ? 0 : Math.min(4,questions.length - (specific.has(row.id)?1:0)) + Math.min(2,effort.dependencies.length);
  const factors = [
    { label:"Fits the full time budget", points: fits&&!extraWork?5:0 },
    { label:"Shorter application", points:effortWeight },
    { label:"Approaching date", points:urgency },
    { label:"Published award band", points:benefit },
    { label:"Profile and prepared materials", points:fit },
    { label:"School or county mentioned", points:namedPlace ? 4 : 0 },
    { label:"Checks and dependencies", points:-risk },
    { label:"Extra project work", points:extraWork ? -4 : 0 },
    { label:"Fee", points:row.tags.includes("fee") ? -3 : 0 },
  ].filter(f=>f.points!==0);
  const score = factors.reduce((acc,f)=>acc+f.points,0);
  // On discovery screens put broad routes and local leads ahead of
  // restricted programs. A student's own shortlist takes precedence.
  const route = routes.get(row.id);
  const abroad = profile.state === "XX" || profile.citizenship === "international";
  const listedStage = route && (stage === "any" || route.stages.includes(stage) ||
    (stage==="transfer" && route.stages.includes("college")));
  const accessible = listedStage && (abroad ? route.worldwide || row.citizenship==="any" : !route.worldwide);
  const use = schoolUse(row);
  const restricted = use === "specific" || use === "limited";
  const special = row.tags.some(t => t === "international-only" || t.startsWith("activity:")) || restricted || row.type === "college-program" || mismatch || row.tags.some(t=>
    ["membership","family-membership","region-restricted","regional","school-restricted","service-obligation","invitation-only","college-restricted","team","nomination"].includes(t));
  const abroadRule = abroad && !route?.worldwide && row.citizenship!=="any" && !admitsInternational(row);
  const lowerGpa = profile.gpa!==null && typeof row.minGpa==="number" && profile.gpa<row.minGpa;
  const otherMajor = profile.field!=="undecided" && row.tags.some(t=>t.startsWith("major:")) && !fieldMatch;
  const localMatch = nearby && !abroad && !restricted && (!special || fieldMatch || (row.tags.includes("state:"+profile.state) && !row.tags.some(t=>["school-restricted","membership","college-restricted","family-membership"].includes(t)))) &&
    (stage==="any" || gate.strengths.some(s=>/seniors|undergraduate|transfer route|graduate students/i.test(s)));
  const reach = confirmed || p.scope==="list" ? 0 :
    abroadRule ? 4 : lowerGpa || otherMajor ? 3 : namedPlace ? 0 : p.scope==="all" && row.type==="college-program" ? 2 :
    accessible || localMatch || (fieldMatch && !special) ? 0 :
    mismatch || (route && !listedStage) ? 3 : special ? 2 : 1;
  const order = [
    skipped ? -1 : 0, conflict ? 1 : 0, hold ? 1 : 0, confirmed ? 0 : 1, reach,
    ...(p.goal==="quick"?[extraWork?1:0,cost]:p.goal==="value"?[-benefit]:p.goal==="soon"?[remaining]:[]),
    -score, remaining, cost, -benefit,
  ];
  const sortNote = confirmed ? "You confirmed eligibility and timing." : p.scope==="list" ? "You selected this award." :
    abroadRule ? "Check residence and citizenship requirements." :
    lowerGpa ? "Your GPA is below a stated minimum. Check the scale." :
    otherMajor ? "Check whether your field is accepted." :
    namedPlace ? "The eligibility text mentions your school or county. Check the exact rule." :
    accessible ? "The published student group fits this search. Check any extra conditions." :
    localMatch ? "Listed for your state. Check the school or district." :
    fieldMatch ? "Your field is listed." :
    special ? "The award has additional restrictions." :
    "Check the listed eligibility.";
  const timeReason = fits
    ? (override ? "Your estimate fits this session." : originalWork ? "The form fits if you already have an entry." : effort.automatic ? "This extra work fits if you already applied." : "The high estimate fits this session.")
    : (override || effort.low > minutes ? "Plan a first step. " : "Allow a buffer. ") + "You may need " + formatMinutes(cost - minutes) + " more.";
  const why = [
    ...(route && listedStage && !hold && !conflict ? [route.reason] : []),
    ...(confirmed ? ["You checked the rules and timing."] : []),
    ...(fieldMatch?["A related field is listed. Verify your specific program."]:[]),
    ...(namedPlace ? ["Your school or county appears in the eligibility rules. Check the exact restriction."] : []),
    ...(nearby && !namedPlace ? ["Listed for " + profile.state + ". Check local restrictions."] : []),
    ...(mismatch ? ["Another region is listed. Check any exceptions."] : []),
    ...(hasMaterial ? ["Uses material you have ready."] : []),
    ...(urgency >= 3 && remaining >= 0 ? [remaining === 0 ? "Check today’s cutoff." : "Only " + remaining + (remaining === 1 ? " day" : " days") + " to the listed date."] : []),
    timeReason,
  ];
  return {row,gate,effort,reward,factors,sortNote,override,cost,confirmed,skipped,conflict,hold,questions,lane,reach,extraWork,needsLetter,order,why,fits,left,namedPlace,checkSubmission};
}

export type Decision = ReturnType<typeof evaluate>;
export function compareDecisions(a: Decision, b: Decision) {
  for (let i=0;i<a.order.length;i++) {
    if (a.order[i] !== b.order[i]) return a.order[i] < b.order[i] ? -1 : 1;
  }
  return a.row.id.localeCompare(b.row.id,"en");
}

export function priorities(rows: BrowseListing[], p: Preferences, today:string, log?:RecordsById) {
  const ids = new Set(p.ids);
  const results = rows.filter(row => {
    if (p.scope === "list") return ids.has(row.id);
    if (p.scope === "statewide") return statewidePrograms.has(row.id);
    if (p.scope === "regional") return byRegion(row);
    if (p.scope === "majors") return byField(row);
    if (p.scope === "activities") return byActivity(row);
    if (p.scope === "international") return admitsInternational(row);
    if (p.scope === "explore") return row.type !== "college-program";
    if (p.scope === "general" || p.scope === "specific" || p.scope === "limited") return schoolUse(row) === p.scope;
    return p.scope === "all" || p.scope === row.type;
  })
    .map(row=>evaluate(row,p,today,log)).sort(compareDecisions);
  return {
    start: results.filter(r=>r.lane==="start"),
    check: results.filter(r=>r.lane==="check"),
    later: results.filter(r=>r.lane==="later"),
  };
}

function pinnedProvider(d:Decision) {
  return d.confirmed ? d.row.id : d.row.provider;
}

export function workSequence(d:Decision) {
  const priority=(task:Decision["effort"]["tasks"][number])=>{
    if (/^(?:Review,|Confirm automatic)/.test(task.label)) return 4;
    if (/Check eligibility/.test(task.label)) return 3;
    if (task.prepared) return 2;
    return /nomination|recommend|transcript/i.test(task.label) ? 0 : 1;
  };
  return [...d.effort.tasks].sort((a,b)=>priority(a)-priority(b) || b.high-a.high);
}

export type Block = { decision:Decision; minutes:number; kind:"review"|"begin"|"work"; task:string };
// Sequence the actual work within a block. A custom total takes precedence
// over our task model, so avoid inventing a breakdown for that case.
export function sessionSteps(block:Block) {
  if(block.kind==="review" || block.decision.override || block.decision.effort.automatic) return [];
  let left=block.minutes;
  return workSequence(block.decision).flatMap(task=>{
    if(left<=0) return [];
    const minutes=Math.min(left,task.high);
    left-=minutes;
    return [{label:task.label==="Check eligibility and dates"?"Recheck rules and attachments":task.label,minutes,partial:minutes<task.high}];
  });
}

export function sessionPlan(groups:ReturnType<typeof priorities>, minutes:number, shared:ReadonlyMap<string,string> = new Map(), finishMore=false) {
  const blocks:Block[]=[];
  const used = new Set<string>();
  let remaining = minutes;
  // Count a shared application only once. Never reserve writing time for an
  // unconfirmed applicant. They can unlock that block by checking the rules.
  const ordered = finishMore ? finishFirst(groups.start,minutes,shared) : groups.start;
  for (const d of ordered) {
    if (remaining < 5 || blocks.length === 3) break;
    const key = shared.get(d.row.id) ?? (pinnedProvider(d));
    if (used.has(key) || d.hold || d.conflict || d.skipped || blocks.some(b=>incompatible(d.row.id,b.decision.row.id))) continue;
    const work = d.confirmed;
    const kind = !work ? "review" : d.cost > remaining ? "begin" : "work";
    // Keep the first pass useful even if the full application needs several sessions.
    const duration = Math.min(remaining, work ? d.cost : 10);
    const first = workSequence(d)[0];
    const task = kind === "review" ? "Check the rules and cutoff" :
      d.effort.automatic ? "Confirm consideration" :
      kind === "begin" ? (d.override ? "Start your remaining work" : first.label) : "Work through the application";
    blocks.push({decision:d,minutes:duration,kind,task});
    remaining -= duration;
    used.add(key);
  }
  return {blocks,remaining};
}
