import { READY_LABELS, type ReadyItem } from "./effort";
import { CITIZENSHIP_LABEL, FIELD_LABEL, STATES, EMPTY_PROFILE, type Profile } from "./match";
import { DEFAULTS, GOALS, SCOPES, type Preferences } from "./priorities";
import { STAGES } from "./priority-gates";
import { PRIORITY_LIMIT, validMinutes, readPriorityLink } from "./priority-path";

export const SESSION_KEY = "meritously.priority.v1";
export function cleanProfile(value?: Partial<Profile> | null): Profile {
  return {
    state: STATES.some(([id])=>id===value?.state) ? value!.state! : "",
    citizenship: typeof value?.citizenship === "string" && value.citizenship && Object.hasOwn(CITIZENSHIP_LABEL,value.citizenship) ? value.citizenship : "",
    field: typeof value?.field === "string" && value.field && Object.hasOwn(FIELD_LABEL,value.field) ? value.field : EMPTY_PROFILE.field,
    gpa: typeof value?.gpa === "number" && value.gpa >= 0 && value.gpa <= 4 ? value.gpa : null,
  };
}

export function restorePlan(raw:string|null, hash:string, available: ReadonlySet<string>, date:string, revision:string) {
  const entry=readPriorityLink(hash, available);
  const ids = (value:unknown) => Array.isArray(value) ? [...new Set(value.filter((id):id is string =>
    typeof id==="string" && available.has(id)))] : [];
  let p={...DEFAULTS};
  try {
    const data=JSON.parse(raw ?? "null");
    if(data && data.p && typeof data.p==="object"){
      const saved:Preferences=data.p;
      const current=data.date===date && data.revision===revision;
      const estimates = Object.fromEntries(Object.entries(saved.estimates ?? {}).filter(([id,n])=>available.has(id)&&validMinutes(n)));
      const byAward=Object.fromEntries(Object.entries(saved.byAward ?? {}).flatMap(([id,answers])=>{
        if(!available.has(id) || !answers || typeof answers!=="object") return [];
        const valid=Object.entries(answers).filter(([key,value])=>Object.hasOwn(READY_LABELS,key) && typeof value==="boolean");
        return valid.length?[[id,Object.fromEntries(valid)]]:[];
      }));
      p={
        ...(data.revision===revision && Object.keys(byAward).length?{byAward}:{}),
        ...(typeof saved.place==="string" && saved.place.trim()?{place:saved.place.trim().slice(0,80)}:{}),
        ...(saved.finishMore===true?{finishMore:true}:{}),
        ...(saved.useHistory===true?{useHistory:true}:{}),
        ...(saved.avoidFees===true?{avoidFees:true}:{}),
        ...(saved.avoidLetters===true?{avoidLetters:true}:{}),
        scope:typeof saved.scope==="string" && Object.hasOwn(SCOPES,saved.scope)?saved.scope:DEFAULTS.scope,
        goal:typeof saved.goal==="string" && Object.hasOwn(GOALS,saved.goal)?saved.goal:DEFAULTS.goal,
        stage:typeof saved.stage==="string" && Object.hasOwn(STAGES,saved.stage)?saved.stage:DEFAULTS.stage,
        minutes:validMinutes(saved.minutes)?saved.minutes:DEFAULTS.minutes,
        ids:ids(saved.ids).slice(0,PRIORITY_LIMIT),
        confirmed:current?ids(saved.confirmed):[],
        skipped:ids(saved.skipped),
        estimates:current?estimates:{},
        profile:cleanProfile(saved.profile),
        ready:(Object.keys(READY_LABELS) as ReadyItem[]).filter(k=>Array.isArray(saved.ready)&&saved.ready.includes(k)),
      };
    }
  } catch { /* A stale or unreadable entry should never prevent a new plan. */ }
  if(entry.hasList) p={...p, scope:"list", ids:entry.ids};
  if(entry.minutes) p={...p,minutes:entry.minutes};
  return {p,skipped:entry.skipped};
}
