export const OUTCOME_PATH = "/scholarships/outcomes";
export const OUTCOME_KEY = "meritously.outcomes.v1";
const TRACKER_HINT = "meritously.tracker.hint";
export const TIME_LIMIT = 360000;
export const STATUS = { in_progress: "In progress", submitted: "Submitted", won: "Won", lost: "Not selected", skipped: "Skipped" };
export type Outcome = {
  id: string;
  baselineMinutes: number | null;
  baselineKind: "estimate" | "logged" | "timed";
  seconds: number;
  method: "timer" | "manual" | "mixed";
  status: keyof typeof STATUS;
  amount: number | null;
};
export type RecordsById = Record<string, Outcome>;
export const emptyOutcome = (id: string): Outcome => ({
  id, baselineMinutes:null, baselineKind:"estimate", seconds:0, method:"manual", status:"in_progress", amount:null,
});
export const completed = (r: Outcome) => r.status === "submitted" || r.status === "won" || r.status === "lost";
export const validId = (id: unknown): id is string => typeof id === "string" && /^[A-Z]\d{1,9}[A-Z]?$/.test(id);
export function outcomePath(id?: string) {
  return OUTCOME_PATH + (validId(id) ? "#award=" + id : "");
}

export function rememberTrackerStatus(id: string, status: string) {
  if (!validId(id)) return;
  try {
    if (["submitted", "won", "lost"].includes(status))
      sessionStorage.setItem(TRACKER_HINT,JSON.stringify({id,status,time:Date.now()}));
    else sessionStorage.removeItem(TRACKER_HINT);
  } catch { /* Opening the public record still works. */ }
}

export function readTrackerStatus(id: string): Outcome["status"] | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(TRACKER_HINT) ?? "null");
    if (data?.id === id && ["submitted","won","lost"].includes(data.status) &&
        Number.isSafeInteger(data.time) && Math.abs(Date.now() - data.time) < 60000) return data.status;
  } catch { /* Tracker hints are optional. */ }
  return null;
}

export function forgetTrackerStatus() {
  try { sessionStorage.removeItem(TRACKER_HINT); } catch { /* unavailable */ }
}

export function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
}

export function parseOutcome(raw: unknown): Outcome | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const {id,baselineMinutes,baselineKind,seconds,method,status,amount} = raw as Outcome;
  if (!validId(id) || typeof status!=="string" || !Object.hasOwn(STATUS,status) ||
    !bounded(seconds,0,TIME_LIMIT) || !["timer","manual","mixed"].includes(method) ||
    !["estimate","logged","timed"].includes(baselineKind) ||
    (baselineMinutes !== null && (!bounded(baselineMinutes,1,6000) || (!seconds && status !== "in_progress"))) ||
    (amount!==null && (status!=="won" || !bounded(amount,1,1000000)))) return null;
  return {id,baselineMinutes,baselineKind,seconds,method,status,amount};
}

export function parseRecords(raw: string | null): RecordsById {
  if (!raw) return {};
  const data = JSON.parse(raw);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("Invalid log");
  const result: RecordsById = {};
  for (const [key, item] of Object.entries(data)) {
    const row = parseOutcome(item);
    if (row && row.id === key) result[key] = row;
  }
  return result;
}

export function recordSeconds(row:Outcome, seconds:number, source:"timer"|"manual"): Outcome {
  if (!bounded(seconds,1,TIME_LIMIT-row.seconds)) throw Error("Invalid duration");
  return { ...row, seconds:row.seconds+seconds, method:row.seconds && row.method !== source ? "mixed" : source };
}

// Signed difference. An overrun belongs in the same denominator as a saving.
// Only completed applications with both a prior comparison and recorded work qualify.
export function difference(row: Outcome) {
  return completed(row) && row.seconds > 0 && row.baselineMinutes !== null ? row.baselineMinutes*60-row.seconds : null;
}

export function summary(rows: Outcome[]) {
  const stats = {
    submitted:0, won:0, decided:0, dollars:0, known:0, seconds:0,
    estimate:{ pairs:0, net:0 }, logged:{ pairs:0, net:0 },
  };
  for (const row of rows) {
    stats.seconds += row.seconds;
    if (completed(row)) stats.submitted++;
    if (row.status === "won" || row.status === "lost") stats.decided++;
    if (row.status === "won") {
      stats.won++;
      if (row.amount!==null) { stats.known++; stats.dollars+=row.amount; }
    }
    const delta = difference(row);
    if (delta!==null) {
      const bucket = row.baselineKind==="estimate" ? stats.estimate : stats.logged;
      bucket.pairs++;
      bucket.net += delta;
    }
  }
  return stats;
}

export function duration(seconds:number) {
  const n = Math.abs(seconds);
  const values = [Math.floor(n/3600),Math.floor(n%3600/60), n%60];
  return values.map((v,i)=> v ? v+[" hr"," min"," sec"][i] : "").filter(Boolean).join(" ") || "0 min";
}
export const deltaLabel = (seconds: number) => seconds === 0 ? "Same time" : duration(seconds) + (seconds<0 ? " longer" : " less");
export const usd = (dollars:number) => "$"+dollars.toLocaleString("en-US");

export function outcomesCsv(rows:Outcome[], name:(id:string)=>string) {
  const heading = ["Catalogue ID","Scholarship","Status","Time logged (seconds)","Time source","Comparison type","Baseline (minutes)","Seconds under baseline (negative if over)","Awarded USD"];
  const data = rows.map(r=>[r.id,name(r.id),STATUS[r.status],r.seconds||"",r.seconds?r.method:"",r.baselineMinutes?r.baselineKind:"",r.baselineMinutes??"",difference(r)??"",r.amount??""]);
  return [heading,...data].map(row=>row.map(value=>{
    const text = typeof value==="string" && /^[\s\u0000-\u001f]*[+=@-]/.test(value) ? "'"+value : String(value);
    return '"'+text.replaceAll('"','""')+'"';
  }).join(",")).join("\r\n")+"\r\n";
}
