"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ExternalLink } from "lucide-react";
import WorkTimer from "@/components/merit/WorkTimer";
import { clearWorkTimer, serverTimerSnapshot, subscribeWorkTimer, timerSnapshot } from "@/lib/merit/work-timer";
import { STATUS, TIME_LIMIT, bounded, deltaLabel, difference, duration, recordSeconds, usd, type Outcome } from "@/lib/merit/outcomes";
import type { BrowseListing } from "@/lib/merit/search";
import { officialComparisonSource } from "@/lib/merit/comparison";
import { priorityPath } from "@/lib/merit/priority-path";
import styles from "./outcomes.module.css";

type Props = {
  past:{id:string;name:string;seconds:number}[];
  row:Outcome; listing?:BrowseListing; exists:boolean; hint:Outcome["status"] | null;
  save:(value:Outcome,message:string)=>void; remove:()=>void; select:(id:string)=>void;
};

function Baseline({row,save,past}:Pick<Props,"row"|"save"|"past">) {
  const timer=useSyncExternalStore(subscribeWorkTimer,timerSnapshot,serverTimerSnapshot);
  const [minutes,setMinutes]=useState(row.baselineMinutes?.toString()??"");
  const [kind,setKind]=useState(row.baselineKind);
  const [ref,setRef]=useState("");
  const previous=past.find(r=>r.id===ref);
  const value=kind==="timed"?(previous?Math.round(previous.seconds/60):0):Number(minutes);
  const valid=bounded(value,1,6000);
  const locked=row.seconds>0 || timer.session?.awardId===row.id || row.status!=="in_progress";
  const label=row.baselineKind==="estimate"?"Your estimate":row.baselineKind==="timed"?"Previous timer":"Past application";
  if(locked) return <div className={styles.comparison}>
    <span>{row.baselineMinutes?label+" · "+row.baselineMinutes+" min":"No prior comparison"}</span>
    <small>Set the comparison before starting work. It stays fixed once you begin.</small>
  </div>;
  return <details className={styles.setup} open={!row.baselineMinutes}>
    <summary>{row.baselineMinutes?label+" · "+row.baselineMinutes+" min · Edit":"Compare your time (optional)"}</summary>
    <p>Before you begin, how long would a similar application take without Meritously? Use a time you recorded previously or give your best estimate.</p>
    <div className={styles.formLine}>
      <label>Compare with<select value={kind} onChange={e=>setKind(e.target.value as Outcome["baselineKind"])}>
        <option value="estimate">My estimate before starting</option>
        <option value="logged">Time from my records</option>
        {(past.length>0 || kind==="timed") && <option value="timed">Previous stopwatch entry</option>}
      </select></label>
      {kind==="timed"?<label>Comparable award<select value={ref} onChange={e=>setRef(e.target.value)}>
        <option value="">Select a past entry</option>
        {past.map(item=><option key={item.id} value={item.id}>{duration(item.seconds)} · {item.name}</option>)}
      </select></label>:<label>Baseline minutes<input type="number" min="1" max="6000" value={minutes} placeholder="Minutes" onChange={e=>setMinutes(e.target.value)}/></label>}
      <button className={styles.primary} disabled={!valid} onClick={()=>save({...row,baselineMinutes:value,baselineKind:kind},"Comparison saved. You can start timing.")}>Set comparison</button>
      {row.baselineMinutes && <button onClick={()=>{setMinutes("");save({...row,baselineMinutes:null,baselineKind:"estimate"},"Comparison cleared.");}}>Clear</button>}
    </div>
    {kind==="timed" && <p>Pick a similar application you completed without using the planner. Only previous timer-only submissions of the same type, at least a minute long and without a comparison, are listed. {previous && "Use "+value+" min rounded to the nearest minute. Only the time and comparison method are copied."}</p>}
    {kind!=="timed" && minutes && !valid && <p role="alert">Enter 1 to 6,000 whole minutes.</p>}
    {valid && (value!==row.baselineMinutes||kind!==row.baselineKind) && <p role="status">Choose Set comparison before you start the timer to save these minutes.</p>}
  </details>;
}

function Entry({row,save,hint}:Pick<Props,"row"|"save"|"hint">) {
  const [status,setStatus]=useState(hint??row.status);
  const [amount,setAmount]=useState(row.amount?.toString()??"");
  const valid=status!=="won" || !amount || bounded(Number(amount),1,1000000);
  const awarded=status==="won" && amount ? Number(amount) : null;
  const timer=useSyncExternalStore(subscribeWorkTimer,timerSnapshot,serverTimerSnapshot);
  const pendingTimer=timer.session?.awardId===row.id;
  const changing=row.status!==status || row.amount!==awarded;
  return <section className={styles.result}>
    <h3>Application result</h3>
    {hint && hint!==row.status && <p>Your tracker shows “{STATUS[hint]}”. Review it here before saving. This log and the tracker are separate.</p>}
    <div className={styles.formLine}>
      <label>Application status<select value={status} onChange={e=>setStatus(e.target.value as Outcome["status"])}>
        {Object.entries(STATUS).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      {status==="won" && <label>Awarded USD (optional)<input type="number" min="1" max="1000000" step="1" placeholder="Whole dollars" value={amount} onChange={e=>setAmount(e.target.value)}/></label>}
      <button disabled={!valid||pendingTimer} className={styles.primary} onClick={()=>save({
        ...row,status,amount:awarded,baselineMinutes:row.seconds||status==="in_progress"?row.baselineMinutes:null,
      },"Saved on this device. "+STATUS[status]+(awarded?" · "+usd(awarded):"")+".")}>Save result</button>
    </div>
    {!valid && <p role="alert">Enter 1 to 1,000,000 whole dollars or leave the amount blank.</p>}
    {status==="won" && <p>Use the amount awarded to you for this period. Leave possible renewals and the provider’s maximum out.</p>}
    {pendingTimer?<p>Log or discard your timer session before saving a result.</p>:
      changing && <p role="status">Save this result to update your totals.{row.amount && status!=="won"?" Changing status removes this amount.":""}{!row.seconds && row.baselineMinutes && status!=="in_progress"?" No work is logged. Saving will clear the unused comparison.":""}</p>}
  </section>;
}

export default function Editor({row,listing,exists,hint,save,remove,select,past}:Props) {
  const [manual,setManual]=useState("");
  const [replace,setReplace]=useState(false);
  const [deleting,setDeleting]=useState(false);
  const delta=difference(row);
  const max=Math.floor((TIME_LIMIT-(replace?0:row.seconds))/60);
  const valid=manual!==""&&bounded(Number(manual),replace?0:1,max);
  const source=listing&&officialComparisonSource(listing.sources);
  return <>
    <div className={styles.awardHead}>
      <div><span className={styles.kicker}>{listing?.provider ?? "Past listing"} · {row.id}</span>
        <h2>{listing?<Link href={"/scholarships/"+listing.slug} prefetch={false}>{listing.name}</Link>:row.id}</h2>
      </div>
      <div className={styles.links}>
        {source&&<a href={source} target="_blank" rel="noopener noreferrer">Official site <ExternalLink size={13} aria-hidden/></a>}
        {listing&&<Link prefetch={false} href={priorityPath([row.id])}>Plan this application →</Link>}
      </div>
    </div>
    <div className={styles.ribbon}>
      <span>{exists?STATUS[row.status]:"New entry"}</span>
      <strong>{duration(row.seconds)} logged</strong>
      {row.seconds>0&&<span>{row.method==="mixed"?"Timer + manual":row.method==="timer"?"Timer":"Manual"}</span>}
      {row.amount!==null&&<span>{usd(row.amount)} won</span>}
      {delta!==null && <strong>{deltaLabel(delta)} vs {row.baselineKind==="estimate"?"estimate":"past work"}</strong>}
    </div>
    <Baseline key={String(row.baselineMinutes)+row.baselineKind} row={row} save={save} past={past}/>
    <WorkTimer awardId={row.id} maxSeconds={TIME_LIMIT-row.seconds} onLog={seconds=>{
      save(recordSeconds(row,seconds,"timer"),duration(seconds)+" added from the timer.");
    }} onOpenAward={select}/>
    <div className={styles.manual}>
      <div className={styles.formLine}>
        <label>{replace?"Corrected total in minutes":"Add minutes manually"}
          <input type="number" inputMode="numeric" min={replace?0:1} max={max} value={manual} placeholder="Minutes" onChange={e=>setManual(e.target.value)}/></label>
        <button disabled={!valid} onClick={()=>{
          const seconds=Number(manual)*60;
          const next=replace ? {...row,seconds,method:"manual" as const,baselineMinutes:seconds?row.baselineMinutes:null} : recordSeconds(row,seconds,"manual");
          save(next,replace?"Total corrected and marked as manual.":manual+" min added.");
          setManual("");setReplace(false);
        }}>{replace?"Replace total":"Add time"}</button>
        {row.seconds>0&&<button className={styles.subtle} onClick={()=>{setManual("");setReplace(!replace);}}>{replace?"Cancel correction":"Correct total"}</button>}
      </div>
      {manual && !valid && <p role="alert">Enter {replace?0:1} to {max.toLocaleString("en-US")} whole minutes.</p>}
      {replace?<p>Replace all recorded time with this manual total. Entering zero also removes the comparison.</p>:
        <p>Only add work you haven’t timed. Count common forms once across awards.</p>}
    </div>
    <Entry key={String(hint)+"-"+row.status+"-"+row.amount} hint={hint} row={row} save={save}/>
    {exists && (deleting?<div className={styles.remove}>
      <p>Remove this local entry and its timer? Any shared report will stay in your account until you withdraw it.</p>
      <div className={styles.line}>
        <button onClick={()=>{clearWorkTimer(row.id);setDeleting(false);remove();}}>Delete local entry</button>
        <button onClick={()=>setDeleting(false)}>Cancel</button>
      </div>
    </div>:<button className={styles.subtle} onClick={()=>setDeleting(true)}>Remove entry</button>)}
  </>;
}
