"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, ListChecks, Printer, RotateCcw } from "lucide-react";
import { useLocalDate } from "@/components/merit/useLocalDate";
import Tradeoffs from "@/components/merit/Tradeoffs";
import { OUTCOME_KEY, OUTCOME_PATH, parseRecords, type RecordsById } from "@/lib/merit/outcomes";
import { workloadHistory } from "@/lib/merit/priority-history";
import PriorityPicker from "@/components/merit/PriorityPicker";
import { SCHOOL_USE } from "@/lib/merit/college-use";
import { DEFAULTS, GOALS, LANES, SCOPES, priorities, sessionPlan, type Preferences } from "@/lib/merit/priorities";
import { cleanProfile, restorePlan, SESSION_KEY } from "@/lib/merit/priority-session";
import { effortRange, formatMinutes, MAX_MINUTES, MIN_MINUTES, validMinutes } from "@/lib/merit/priority-path";
import { localToday } from "@/lib/merit/listing";
import { READY_LABELS, type ReadyItem } from "@/lib/merit/effort";
import { STAGES } from "@/lib/merit/priority-gates";
import { kitPath } from "@/lib/merit/kit";
import { FIELD_LABEL, CITIZENSHIP_LABEL, STATES, loadProfile, type Profile } from "@/lib/merit/match";
import type { BrowseListing } from "@/lib/merit/search";
import groups from "@/data/merit/shared-applications.json";
import DecisionCard from "./DecisionCard";
import styles from "./plan.module.css";

const sharedMap = new Map(groups.flatMap(g=>g.ids.map(id=>[id,g.provider] as const)));
const groupMap = new Map(groups.flatMap(g=>g.ids.map(id=>[id,g] as const)));
type Lane=keyof typeof LANES;
type Change=(patch:Partial<Preferences>)=>void;
const options=(obj:Record<string,string>)=>Object.entries(obj).map(([key,label])=><option key={key} value={key}>{label}</option>);

export default function Planner({revision,total}:{revision:string;total:number}){
  const [data,setData]=useState<BrowseListing[]>();
  const [failure,setFailure]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const src="/scholarships/catalog.json?v="+revision;
  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>controller.abort(),20000);
    fetch(src,{signal:controller.signal}).then(async r=>{
      if(!r.ok) throw Error();
      const result=await r.json();
      if(result.revision!==revision || !Array.isArray(result.listings) || result.listings.length!==total) throw Error();
      if(active) setData(result.listings);
    }).catch(()=>{if(active) setFailure(true);}).finally(()=>window.clearTimeout(timer));
    return ()=>{active=false;controller.abort();window.clearTimeout(timer);};
  },[src,attempt,revision,total]);
  return <>
    <link rel="preload" as="fetch" crossOrigin="anonymous" href={src}/>
    {data ? <Workspace rows={data} revision={revision}/> : failure ?
      <div role="alert" className={styles.blank}>We couldn’t load the latest scholarship list. Your saved choices are unchanged.
        <div className={styles.actions}><button type="button" onClick={()=>{setFailure(false);setAttempt(n=>n+1);}}>Try again</button>
          <Link href="/scholarships/directory">Browse the directory</Link></div>
      </div> : <p role="status" className={styles.blank}>Loading {total.toLocaleString("en-US")} listings for a private comparison…</p>}
  </>;
}

function Budget({p,update}:{p:Preferences;update:Change}){
  const [draft,setDraft]=useState(String(p.minutes));
  return <fieldset>
    <legend><Clock3 size={17} aria-hidden/> Time available</legend>
    <div className={styles.presets}>{[30,60,120,240].map(n=>
      <button type="button" key={n} aria-pressed={n===p.minutes} onClick={()=>{setDraft(String(n));update({minutes:n});}}>{formatMinutes(n)}</button>)}</div>
    <label className={styles.custom}>Custom minutes
      <input type="number" value={draft} min={MIN_MINUTES} max={MAX_MINUTES} inputMode="numeric" onChange={e=>{
        const value=e.currentTarget.value;
        setDraft(value);
        if(validMinutes(Number(value))) update({minutes:Number(value)});
      }}/></label>
    {!validMinutes(Number(draft))&&<p role="status">Enter 5 to 720 whole minutes. Using {p.minutes} for now.</p>}
  </fieldset>;
}

function Settings({p,update,rows,reset}:{p:Preferences;update:Change;rows:BrowseListing[];reset:()=>void}){
  const [place,setPlace]=useState(p.place ?? "");
  const [gpa,setGpa]=useState(p.profile.gpa===null?"":String(p.profile.gpa));
  const [saved]=useState(()=>loadProfile());
  const [resetting,setResetting]=useState(false);
  const profile=(changes:Partial<Profile>)=>update({profile:{...p.profile,...changes},confirmed:[]});
  const invalidGpa=gpa!=="" && (!/^\d*\.?\d+$/.test(gpa) || Number(gpa)>4);
  return <aside className={styles.settings} aria-label="Plan settings">
    <Budget p={p} update={update}/>
    <fieldset>
      <legend>Where to look</legend>
      <select aria-label="Awards to prioritize" value={p.scope} onChange={e=>update({scope:e.target.value as Preferences["scope"]})}>{options(SCOPES)}</select>
      {(p.scope === "general" || p.scope === "specific" || p.scope === "limited") && <p>{SCHOOL_USE[p.scope].detail}</p>}
      <PriorityPicker rows={rows} ids={p.ids} onChange={ids=>update({ids,scope:"list"})}/>
      {p.ids.length>0 && p.scope!=="list"&&<button className={styles.text} onClick={()=>update({scope:"list"})}>Rank my {p.ids.length} selections →</button>}
    </fieldset>
    <fieldset>
      <legend>Your priorities</legend>
      <select aria-label="Ranking goal" value={p.goal} onChange={e=>update({goal:e.target.value as Preferences["goal"]})}>{options(GOALS)}</select>
      <label className={styles.box}><input type="checkbox" checked={!!p.finishMore} onChange={e=>update({finishMore:e.target.checked})}/> Finish more applications</label>
      <p>Fit up to three complete work blocks into your time. Confirm eligibility below first.</p>
      <label className={styles.box}><input type="checkbox" checked={!!p.useHistory} onChange={e=>update({useHistory:e.target.checked})}/> Use my time log</label>
      <p>Set aside submissions, decisions and skips. Compare your pace for similar work. <Link href={OUTCOME_PATH} className={styles.text}>Open time log →</Link></p>
      <label>Education stage<select value={p.stage} onChange={e=>update({stage:e.target.value as Preferences["stage"],confirmed:[]})}>{options(STAGES)}</select></label>
      <label>Home state<select value={p.profile.state} onChange={e=>profile({state:e.target.value})}>
        <option value="">Any location</option>{STATES.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <form onSubmit={e=>{e.preventDefault();if(place.trim().length>=3)update({place:place.trim()});}}>
        <label>School or county<input type="search" maxLength={80} value={place} placeholder="Optional · use the full name"
          onChange={e=>{setPlace(e.target.value);if(!e.target.value)update({place:""});}}/></label>
        <p>Move awards that mention this name higher. Check the exact rule before applying.</p>
        {p.place && place.trim()===p.place ?
          <button type="button" className={styles.text} onClick={()=>{setPlace("");update({place:""});}}>Clear local preference</button> :
          <button className={styles.text} disabled={place.trim().length<3}>Apply local preference</button>}
      </form>
      <details>
        <summary>Major, GPA and citizenship</summary>
        <label>Field of study<select value={p.profile.field} onChange={e=>profile({field:e.target.value as Profile["field"]})}>{options(FIELD_LABEL)}</select></label>
        <label>Unweighted GPA<input inputMode="decimal" value={gpa} placeholder="Optional · 0 to 4" maxLength={5} aria-invalid={invalidGpa} onChange={e=>{
          const val=e.target.value;
          setGpa(val);profile({gpa:/^\d*\.?\d+$/.test(val)&&Number(val)<=4?Number(val):null});
        }}/></label>
        {invalidGpa&&<p role="alert">GPA ignored. Enter a number from 0 to 4.</p>}
        <label>Citizenship<select value={p.profile.citizenship} onChange={e=>profile({citizenship:e.target.value as Profile["citizenship"]})}><option value="">Prefer not to say</option>{options(CITIZENSHIP_LABEL)}</select></label>
        {saved&&<button className={styles.text} onClick={()=>{const next=cleanProfile(saved);profile(next);setGpa(next.gpa===null?"":String(next.gpa));}}>Use saved matching profile</button>}
      </details>
    </fieldset>
    <fieldset>
      <legend>Work to avoid</legend>
      <label className={styles.box}><input type="checkbox" checked={!!p.avoidFees} onChange={e=>update({avoidFees:e.target.checked})}/> Awards with listed fees</label>
      <label className={styles.box}><input type="checkbox" checked={!!p.avoidLetters} onChange={e=>update({avoidLetters:e.target.checked})}/> New recommendations</label>
      <p>Based on known requirements. Check the form for extra steps.</p>
    </fieldset>
    <fieldset>
      <legend>What’s already ready?</legend>
      <p>Apply to all awards. Change individual materials on each award card.</p>
      {(Object.keys(READY_LABELS) as ReadyItem[]).map(item=><label key={item} className={styles.box}>
        <input type="checkbox" checked={p.ready.includes(item)} onChange={e=>update({ready:e.target.checked?[...p.ready,item]:p.ready.filter(i=>i!==item)})}/>
        {READY_LABELS[item]}</label>)}
    </fieldset>
    <p>Answers stay in this tab. Changes to your profile clear earlier eligibility confirmations.</p>
    {resetting?<div className={styles.actions}><button onClick={reset}>Clear all plan choices</button><button onClick={()=>setResetting(false)}>Cancel</button></div>:
      <button className={styles.text} onClick={()=>setResetting(true)}><RotateCcw size={13} aria-hidden/> Reset plan</button>}
  </aside>;
}

function Workspace({rows,revision}:{rows:BrowseListing[];revision:string}){
  const today=useLocalDate(localToday());
  const available=useMemo(()=>new Set(rows.map(r=>r.id)),[rows]);
  const read=useCallback(()=>{
    let raw=null;
    try {raw=sessionStorage.getItem(SESSION_KEY);} catch { /* works in memory */ }
    return restorePlan(raw,window.location.hash,available,today,revision);
  },[available,today,revision]);
  const [initial]=useState(read);
  const [p,setPlan]=useState(initial.p);
  const [notice,setNotice]=useState(initial.skipped?"Some awards were duplicates, unavailable or beyond the 40-award limit.":"");
  const [storageOff,setStorageOff]=useState(false);
  const [lane,setLane]=useState<Lane>("start");
  const [limit,setLimit]=useState(6);
  const [expanded,setExpanded]=useState(()=>!window.matchMedia?.("(max-width: 790px)").matches || (initial.p.scope==="list" && !initial.p.ids.length));
  useEffect(()=>{
    const media=window.matchMedia?.("(max-width: 790px)");
    const resize=()=>setExpanded(!media.matches);
    media?.addEventListener?.("change",resize);
    return ()=>media?.removeEventListener?.("change",resize);
  },[]);
  const [epoch,setEpoch]=useState(0);
  const [day,setDay]=useState(today);
  if(day!==today){
    setDay(today);
    setPlan({...p,confirmed:[],estimates:{}});
    setNotice("It’s a new day. Recheck the application windows and your remaining time.");
  }

  useEffect(()=>{
    function clearEntry(){
      if(/^#(?:minutes|awards)=/.test(location.hash)) history.replaceState(history.state,"",location.pathname+location.search);
    }
    function follow(){
      if(!/^#(?:minutes|awards)=/.test(location.hash)) return;
      const linked=read();
      setPlan(linked.p);setLane("start");setEpoch(e=>e+1);setLimit(6);
      setNotice(linked.skipped?"Some selections could not be loaded.":"");
      clearEntry();document.getElementById("priorities")?.scrollIntoView();
    }
    clearEntry();window.addEventListener("hashchange",follow);
    return ()=>window.removeEventListener("hashchange",follow);
  },[read]);

  useEffect(()=>{
    try {
      if(p===DEFAULTS) sessionStorage.removeItem(SESSION_KEY);
      else sessionStorage.setItem(SESSION_KEY,JSON.stringify({p,date:today,revision}));
    } catch {queueMicrotask(()=>setStorageOff(true));}
  },[p,today,revision]);

  const [log,setLog]=useState<RecordsById>({});
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    if(!p.useHistory)return;
    let live=true;
    function refresh(){
      if(!live)return;
      try {setLog(parseRecords(localStorage.getItem(OUTCOME_KEY)));setUnavailable(false);}
      catch {setLog({});setUnavailable(true);}
    }
    queueMicrotask(refresh);
    window.addEventListener("storage",refresh);
    window.addEventListener("focus",refresh);
    return ()=>{live=false;window.removeEventListener("storage",refresh);window.removeEventListener("focus",refresh);};
  },[p.useHistory]);
  const pace=useMemo(()=>workloadHistory(rows,p.useHistory?log:{}),[rows,p.useHistory,log]);
  const results=useMemo(()=>priorities(rows,p,today,log),[rows,p,today,log]);
  const localCount=p.place ? results.start.filter(d=>d.namedPlace).length : 0;
  const plan=sessionPlan(results,p.minutes,sharedMap,p.finishMore);
  const first=plan.blocks[0]?.decision;
  const ranked=first && first!==results.start[0] ? [first,...results.start.filter(d=>d!==first)] : results.start;
  const full=plan.blocks.filter(b=>b.kind==="work" && !b.decision.extraWork).length;
  const ids=plan.blocks.map(b=>b.decision.row.id);
  const visible=results[lane].filter(d=>!ids.includes(d.row.id));
  const update:Change=patch=>{
    setPlan(prev=>({...prev,...patch}));setNotice("");
    if(patch.scope||patch.goal||patch.profile||patch.stage||patch.place!==undefined){setLimit(6);setLane("start");}
  };
  function decide(id:string,action:"confirm"|"skip"|"restore"|"undo"|"add"|"remove",name:string){
    const exclude=(a:string[])=>a.filter(key=>key!==id);
    if(action==="add"||action==="remove"){
      update({ids:action==="add"?[...p.ids,id]:exclude(p.ids)});
      setNotice(name+(action==="add"?" added to your shortlist.":" removed from your shortlist."));
    }else if(action==="skip" || action==="restore"){
      update({skipped:action==="skip"?[...p.skipped,id]:exclude(p.skipped),confirmed:exclude(p.confirmed)});
      setNotice(name+(action==="skip"?" moved to Set aside.":" restored for review."));
    }else{
      update({confirmed:action==="confirm"?[...p.confirmed,id]:exclude(p.confirmed)});
      setLane("start");
      setNotice(name+(action==="confirm"?" confirmed. Your plan has been updated.":" returned to screening."));
    }
  }
  const spent=p.minutes-plan.remaining;
  const next=plan.blocks.filter(b=>b.kind!=="review");
  const shortlist=p.scope==="list";
  return <div className={styles.grid} id="priorities">
    <details className={styles.mobile} key={epoch} open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
      <summary>Adjust time, profile and shortlist <span>{formatMinutes(p.minutes)}</span></summary>
      <Settings p={p} rows={rows} update={update} reset={()=>{setPlan(DEFAULTS);setEpoch(n=>n+1);setLane("start");setLimit(6);setNotice("Plan cleared.");}}/>
    </details>
    <section className={styles.results} aria-label="Your application plan">
      <header className={styles.session}>
        <div className={styles.top}>
          <h2>{p.minutes===60?"Your next hour":"Your next "+formatMinutes(p.minutes)}</h2>
          <button onClick={()=>window.print()}><Printer size={15} aria-hidden/> Print</button>
        </div>
        <div className={styles.meter} role="img" aria-label={spent+" of "+p.minutes+" minutes planned"}>
          {plan.blocks.map(b=><i key={b.decision.row.id} style={{width:b.minutes/p.minutes*100+"%"}}/>)}
        </div>
        <div aria-live="polite" className={styles.caption}>
          <span>{spent} min planned · {plan.remaining} min free</span>
          <span>{SCOPES[p.scope]} · {(results.start.length+results.check.length+results.later.length).toLocaleString("en-US")}</span>
        </div>
        {p.place && <p role="status">{localCount} {localCount===1?"ranked award mentions":"ranked awards mention"} “{p.place}” in their eligibility rules.</p>}
        {p.finishMore&&<p>Finish more · {full} {full===1?"application fits":"applications fit"} in full from your confirmed choices.</p>}
        {p.useHistory&&<p>{unavailable?"Your time log is unavailable.":!Object.keys(log).length?"No time entries on this device.":"Using your local time log. Completed and skipped awards are set aside."}</p>}
        {plan.blocks.length>0&&<p>{!next.length?"Start with a quick eligibility check. Confirm a fit below to budget time for the application.":
          plan.remaining?"Time left is a buffer for extra questions and uploads.":"The plan uses your full budget. Save time for any extra steps on the form."}</p>}
      </header>
      {plan.blocks.length>1&&<nav className={styles.overview} aria-label="Compare suggested priorities">
        <div><b>Review order</b><b>Active work</b><b>Award</b></div>
        {plan.blocks.map(({decision:d},i)=>
          <a key={d.row.id} href={"#plan-"+d.row.id}>
            <span><b>{i+1}.</b> {d.row.name}</span>
            <span>{d.override?formatMinutes(d.override)+" left":effortRange(d.effort)}</span>
            <span>{d.reward.label}</span>
          </a>)}
      </nav>}
      <Tradeoffs ranked={ranked} minutes={p.minutes} goal={p.goal} finishMore={p.finishMore}/>
      <div role="status" className={styles.notice}>{notice}</div>
      {storageOff&&<p role="alert">Tab storage is off. Print your plan before leaving this page.</p>}
      {plan.blocks.map((b,index)=><DecisionCard key={b.decision.row.id} d={b.decision} block={b} number={index+1} p={p} decide={decide} update={update} history={pace} group={groupMap.get(b.decision.row.id)}/>)}
      {!plan.blocks.length&&<div className={styles.blank}>
        <h3>{shortlist&&!p.ids.length?"Add an award to get started":"No application to schedule yet"}</h3>
        <p>{shortlist&&!p.ids.length?"Search for an award in plan settings, or start with the full catalogue.":
          "Check the groups below for missing dates, application barriers or choices you set aside. Try another category to find more options."}</p>
        <button className={styles.text} onClick={()=>update({scope:"all"})}>Explore all awards <ArrowRight size={14} aria-hidden/></button>
      </div>}
      <div className={styles.planTools}>
        {ids.length>0&&<Link prefetch={false} href={kitPath(ids)}><ListChecks size={17} aria-hidden/> Build a checklist for these {ids.length===1?"steps":ids.length+" awards"}</Link>}
        <Link href={OUTCOME_PATH} prefetch={false}>My time and results</Link>
        <a href="#method">How it works</a>
      </div>
      <section className={styles.alternatives}>
        <h2>Other options</h2>
        <div className={styles.switches}>{(Object.keys(LANES) as Lane[]).map(l=>
          <button key={l} aria-pressed={l===lane} onClick={()=>{setLane(l);setLimit(6);}}>{LANES[l]} <b>{results[l].length-(l==="start"?ids.length:0)}</b></button>)}</div>
        <p>{lane==="check"?"The provider needs to clarify a date or other detail before we can schedule work.":
          lane==="later"?"Review an apparent conflict or restore something you skipped. Check exceptions with the provider.":
          "Review another option to change your plan. Confirmed choices come first."}</p>
        {visible.slice(0,limit).map(d=><DecisionCard key={d.row.id} d={d} p={p} decide={decide} update={update} history={pace} group={groupMap.get(d.row.id)}/>)}
        {!visible.length&&<p>No other awards in this group.</p>}
        {limit<visible.length&&<button className={styles.text} onClick={()=>setLimit(n=>n+10)}>Show {Math.min(10,visible.length-limit)} more</button>}
      </section>
    </section>
  </div>;
}
