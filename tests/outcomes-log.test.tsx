// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import Log from "@/app/scholarships/outcomes/Log";
import { browseListings } from "@/lib/merit/browse-data";
import {
  OUTCOME_KEY, difference, emptyOutcome, outcomesCsv, parseOutcome, parseRecords, readTrackerStatus,
  recordSeconds, rememberTrackerStatus, summary, type Outcome,
} from "@/lib/merit/outcomes";
import { clearWorkTimer } from "@/lib/merit/work-timer";

const actions=vi.hoisted(()=>({
  getSharedOutcomes:vi.fn(async()=>[] as Outcome[]),
  shareOutcome:vi.fn<(row:Outcome)=>Promise<void>>().mockResolvedValue(undefined),
  removeSharedOutcome:vi.fn<(id:string)=>Promise<void>>().mockResolvedValue(undefined),
}));
vi.mock("@/app/actions/outcomes",()=>actions);
vi.mock("@clerk/nextjs",()=>({
  useAuth:()=>({userId:"student"}), SignedIn:({children}:{children:ReactNode})=>children, SignedOut:()=>null,
}));
const rows=browseListings.filter(row=>["O1411","O1405","O1412"].includes(row.id));
const first=emptyOutcome("O1412");
const row=(change:Partial<Outcome>={}):Outcome=>({...first,seconds:1800,status:"submitted",baselineMinutes:45,...change});
const log=()=>parseRecords(localStorage.getItem(OUTCOME_KEY));
const change=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}});
const click=(name:string)=>fireEvent.click(screen.getByRole("button",{name}));
async function mount(){
  window.history.replaceState(null,"","/scholarships/outcomes#award=O1412");
  render(<Log revision="r" total={rows.length}/>);
  await screen.findByText("Save result");
  await waitFor(()=>expect(actions.getSharedOutcomes).toHaveBeenCalled());
  expect(window.location.hash).toBe("");
}
beforeEach(()=>{
  vi.stubGlobal("fetch",vi.fn(async()=>Response.json({revision:"r",listings:rows})));
});
afterEach(()=>{
  cleanup();clearWorkTimer();vi.unstubAllGlobals();vi.clearAllMocks();
  localStorage.clear();sessionStorage.clear();window.history.replaceState(null,"","/");
});

describe("personal log",()=>{
  it("locks prior minutes, preserves overruns, asks before reporting, replaces and withdraws a result",async()=>{
    await mount();
    change("Compare with","logged");change("Baseline minutes","45");click("Set comparison");
    change("Add minutes manually","55");click("Add time");
    expect(screen.queryByLabelText("Baseline minutes")).toBeNull();
    expect(difference(log().O1412)).toBeNull();
    change("Application status","submitted");click("Save result");
    expect(difference(log().O1412)).toBe(-600);
    expect(screen.getByText("10 min longer")).toBeTruthy();
    expect(actions.shareOutcome).not.toHaveBeenCalled();
    click("Share this result");
    await screen.findByText("Shared with Meritously");
    expect(actions.shareOutcome).toHaveBeenCalledWith(log().O1412);
    change("Application status","won");change("Awarded USD (optional)","800");click("Save result");
    expect(actions.shareOutcome).toHaveBeenCalledTimes(1);
    click("Update report");
    await screen.findByText("Shared with Meritously");
    expect(actions.shareOutcome).toHaveBeenLastCalledWith(expect.objectContaining({id:"O1412",status:"won",amount:800}));
    fireEvent.click(screen.getByText("Manage 1 shared report"));
    click("Withdraw");click("Confirm withdrawal");
    await screen.findByText(/Report withdrawn/);
    expect(actions.removeSharedOutcome).toHaveBeenCalledWith("O1412");
    expect(log().O1412.amount).toBe(800);
    change("Application status","lost");click("Save result");
    expect(log().O1412.amount).toBeNull();
    click("Clear log");click("Delete all local entries");
    expect(localStorage.getItem(OUTCOME_KEY)).toBeNull();
  });

  it("only copies previous comparable timer-only entries, with no other ID or award information",async()=>{
    localStorage.setItem(OUTCOME_KEY,JSON.stringify({
      O1411:row({id:"O1411",baselineMinutes:null,method:"timer",seconds:3435,status:"won",amount:5000}),
      O1405:row({id:"O1405",baselineMinutes:null,method:"manual"}),
    }));
    await mount();
    change("Compare with","timed");
    const prior=screen.getByLabelText("Comparable award");
    expect(within(prior).getAllByRole("option")).toHaveLength(2);
    change("Comparable award","O1411");click("Set comparison");
    expect(log().O1412).toEqual({...first,baselineMinutes:57,baselineKind:"timed"});
    change("Add minutes manually","45");click("Add time");change("Application status","submitted");click("Save result");
    expect(summary(Object.values(log())).logged).toEqual({pairs:1,net:720});
    expect(actions.shareOutcome).not.toHaveBeenCalled();
  });

  it("reviews a short-lived tracker hint privately without committing it",async()=>{
    rememberTrackerStatus("O1412","won");
    await mount();
    expect((screen.getByLabelText("Application status") as HTMLSelectElement).value).toBe("won");
    expect(readTrackerStatus("O1412")).toBeNull();
    expect(log()).toEqual({});
    change("Awarded USD (optional)","-180");
    expect((screen.getByText("Save result") as HTMLButtonElement).disabled).toBe(true);
    change("Awarded USD (optional)","");click("Save result");
    expect(log().O1412).toEqual({...first,status:"won"});
    expect(actions.shareOutcome).not.toHaveBeenCalled();
  });

  it("does not treat untimed awards or skipped entries as time savings",()=>{
    const items=[row(),row({status:"skipped"}),row({id:"O1405",status:"won",seconds:0,baselineMinutes:null}),
      row({id:"O1411",seconds:3600,baselineKind:"logged"})];
    expect(summary(items)).toMatchObject({won:1,known:0,dollars:0,estimate:{net:900,pairs:1},logged:{net:-900,pairs:1}});
    expect(outcomesCsv(items,()=>"=Evil")).toContain("'=Evil");
    expect(outcomesCsv(items,()=>"safe")).toContain('"-900"');
    expect(parseOutcome({...first,seconds:0.2})).toBeNull();
    expect(parseOutcome({...first,amount:123})).toBeNull();
    expect(parseOutcome({...first,id:"__proto__"})).toBeNull();
    expect(parseOutcome({...first,id:"O1412",notes:"ignore",email:"ignore"})).toEqual(first);
    expect(recordSeconds(recordSeconds(first,10,"manual"),4,"timer")).toMatchObject({method:"mixed",seconds:14});
    expect(()=>recordSeconds(first,360001,"timer")).toThrow();
  });
});
