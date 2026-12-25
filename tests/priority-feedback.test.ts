import { expect, it } from "vitest";
import { browseListings } from "@/lib/merit/browse-data";
import { emptyOutcome, type RecordsById } from "@/lib/merit/outcomes";
import { workloadHistory } from "@/lib/merit/priority-history";
import { DEFAULTS, evaluate, priorities, sessionPlan } from "@/lib/merit/priorities";
import { restorePlan } from "@/lib/merit/priority-session";

const today="2026-12-23";
const award=(id:string)=>browseListings.find(r=>r.id===id)!;
const preferences={...DEFAULTS,useHistory:true,finishMore:true,avoidLetters:true,avoidFees:true};
const done=(id:string,seconds:number)=>({...emptyOutcome(id),status:"submitted" as const,seconds});
it("uses outcome history only when requested, including a prior incompatible submission",()=>{
  const closed:RecordsById={P150:done("P150",2700)};
  const rows=[award("P150"),award("O1055")];
  expect(priorities(rows,DEFAULTS,today,closed).start).toHaveLength(2);
  const p={...DEFAULTS,useHistory:true};
  expect(priorities(rows,p,today,closed).later).toHaveLength(2);
  closed.P150.status="skipped";
  expect(priorities(rows,p,today,closed).start.map(d=>d.row.id)).toEqual(["O1055"]);
  const both=priorities(rows,{...p,confirmed:["P150","O1055"]},today);
  expect(sessionPlan(both,720).blocks).toHaveLength(1);
  expect(sessionPlan(both,720,new Map(),true).blocks).toHaveLength(1);
});
it("plans just one APWU application and respects either submission in the time log", () => {
  const pair = ["O3010", "O3068"];
  const rows = pair.map(award);
  const p = { ...DEFAULTS, confirmed: pair, useHistory: true };
  const both = priorities(rows, p, today);
  expect(both.start).toHaveLength(2);
  for (const finishMore of [false, true]) {
    expect(sessionPlan(both, 720, new Map(), finishMore).blocks).toHaveLength(1);
  }
  for (const id of pair) {
    const log: RecordsById = { [id]: done(id, 1800) };
    expect(priorities(rows, p, today, log).later).toHaveLength(2);
    log[id].status = "skipped";
    expect(priorities(rows, p, today, log).start.map(d => d.row.id)).toEqual(pair.filter(x => x !== id));
  }
});
it("sets aside a new letter until ready, and rejects fees even after confirming",()=>{
  const a=award("O1411");
  expect(evaluate(a,preferences,today).conflict).toMatch(/recommendation/);
  expect(evaluate(a,{...preferences,byAward:{O1411:{letter:true}}},today).lane).toBe("start");
  expect(evaluate({...a,tags:[...a.tags,"fee"]},{...preferences,confirmed:["O1411"]},today).conflict).toMatch(/fees/);
  expect(restorePlan(JSON.stringify({p:preferences,date:today,revision:"r"}),"",new Set(),today,"r").p).toEqual(preferences);
});
it("uses the median of comparable completed applications without overwriting the student's estimate",()=>{
  const rows=["P016","T200","T201","T202","T203"].map(id=>({...award("P016"),id}));
  const log={T200:done("T200",35*60),T201:done("T201",46*60),T202:done("T202",30),T203:{...emptyOutcome("T203"),seconds:7200}};
  const pace=workloadHistory(rows,log);
  expect(pace(evaluate(rows[0],DEFAULTS,today))).toMatchObject({minutes:41,count:2});
  expect(pace(evaluate(rows[0],{...DEFAULTS,estimates:{P016:25}},today)).minutes).toBeUndefined();
  expect(pace(evaluate(rows[2],DEFAULTS,today)).minutes).toBeUndefined();
  expect(workloadHistory(rows,{T200:log.T200})(evaluate(rows[0],DEFAULTS,today)).minutes).toBeUndefined();
});
it("schedules more complete blocks in a real shortlist without dropping eligibility rules",()=>{
  const estimates={O1411:55,O1405:25,O1412:20,P016:15};
  const ids=Object.keys(estimates);
  const start=ids.map(id=>evaluate(award(id),{...DEFAULTS,confirmed:ids,estimates},today));
  const groups={start,later:[],check:[]};
  expect(sessionPlan(groups,60).blocks.map(b=>b.kind)).toEqual(["work","begin"]);
  const scheduled=sessionPlan(groups,60,new Map(),true);
  expect(scheduled.blocks.map(b=>b.minutes)).toEqual([25,20,15]);
  expect(scheduled.remaining).toBe(0);
});
