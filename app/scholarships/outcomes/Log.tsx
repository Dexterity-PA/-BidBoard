"use client";

import Link from "next/link";
import { Clock3, Download, Search, Trophy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  OUTCOME_KEY, STATUS, completed, deltaLabel, duration, emptyOutcome, forgetTrackerStatus,
  outcomesCsv, parseOutcome, parseRecords, readTrackerStatus, summary, usd, validId,
  type Outcome, type RecordsById,
} from "@/lib/merit/outcomes";
import { getActiveTimerAward, clearWorkTimer } from "@/lib/merit/work-timer";
import { buildQuickIndex, findAwards } from "@/lib/merit/quick-find";
import { localToday } from "@/lib/merit/listing";
import { isIndividual, PRIORITY_PATH } from "@/lib/merit/priority-path";
import type { BrowseListing } from "@/lib/merit/search";
import styles from "./outcomes.module.css";
import Sharing from "./Sharing";
import Editor from "./Editor";

export default function Log({revision,total}:{revision:string;total:number}) {
  const [rows,setRows]=useState<BrowseListing[]>();
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const src="/scholarships/catalog.json?v="+revision;
  useEffect(()=>{
    let live=true;
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),20000);
    fetch(src,{signal:controller.signal}).then(async res=>{
      if(!res.ok)throw Error();
      const data=await res.json();
      if(!Array.isArray(data.listings) || data.listings.length!==total || data.revision!==revision)throw Error();
      if(live)setRows(data.listings.filter(isIndividual));
    }).catch(()=>{if(live)setFailed(true);}).finally(()=>clearTimeout(timeout));
    return ()=>{live=false;controller.abort();clearTimeout(timeout);};
  },[attempt,src,total,revision]);
  return <>
    <link rel="preload" as="fetch" href={src} crossOrigin="anonymous"/>
    {rows ? <Workspace rows={rows}/> : failed ? <div className={styles.card} role="alert">Couldn’t load the catalogue. Your saved log is unchanged. <button onClick={()=>{setFailed(false);setAttempt(n=>n+1);}}>Try again</button></div>:
      <p role="status">Loading the award directory…</p>}
  </>;
}

function Totals({records}:{records:Outcome[]}) {
  const stats=summary(records);
  const comparison=(kind:"logged"|"estimate")=>{
    const {net,pairs}=stats[kind];
    return <div><span>{kind==="logged"?"vs. past applications":"vs. your estimates"}</span>
      <strong>{pairs?deltaLabel(net):"—"}</strong>
      <small>{pairs?"Net across "+pairs+" "+(pairs===1?"comparison":"comparisons"):"No comparisons yet"}</small></div>;
  };
  return <section aria-label="My totals" className={styles.totals}>
    <div><span><Clock3 size={15} aria-hidden/> Time logged</span><strong>{duration(stats.seconds)}</strong>
      <small>{stats.submitted} submitted · {stats.submitted-stats.decided} pending</small></div>
    {comparison("logged")}{comparison("estimate")}
    <div><span><Trophy size={15} aria-hidden/> Awards won</span><strong>{stats.won}{stats.known>0&&" · "+usd(stats.dollars)}</strong>
      <small>{stats.known<stats.won?stats.won-stats.known+" without amounts":stats.decided+(stats.decided===1?" decision recorded":" decisions recorded")}</small></div>
  </section>;
}

function initialDraft() {
  try{return {records:parseRecords(localStorage.getItem(OUTCOME_KEY)),blocked:false};}
  catch{return {records:{} as RecordsById,blocked:true};}
}
function entry() {
  const id=new URLSearchParams(location.hash.slice(1)).get("award");
  return validId(id)?id:null;
}

function Workspace({rows}:{rows:BrowseListing[]}) {
  const [initial]=useState(initialDraft);
  const [records,setRecords]=useState(initial.records);
  const [blocked,setBlocked]=useState(initial.blocked);
  const byId=useMemo(()=>new Map(rows.map(r=>[r.id,r])),[rows]);
  const index=useMemo(()=>buildQuickIndex(rows),[rows]);
  const [selected,setSelected]=useState(()=>{
    const requested=entry();
    if(requested && (byId.has(requested) || initial.records[requested]))return requested;
    return getActiveTimerAward() || Object.keys(initial.records)[0] || "";
  });
  const [hint,setHint]=useState(()=>readTrackerStatus(selected));
  const [message,setMessage]=useState(()=>entry() && entry()!==selected?"This award is unavailable. Search for another listing.":"");
  const [query,setQuery]=useState("");
  const [clearing,setClearing]=useState(false);
  const [view,setView]=useState("all");
  const search=useRef<HTMLInputElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const history=Object.values(records);
  const filtered=history.filter(r=>view==="all" || r.status===view);
  const matches=query.trim().length>=2?findAwards(index,query,localToday()):[];
  const name=(id:string)=>byId.get(id)?.name??id;
  const record=records[selected];
  const past=history.filter(item=>item.id!==selected && item.method==="timer" && completed(item) &&
    item.seconds>=60 && item.baselineMinutes===null && byId.has(item.id) && byId.get(item.id)?.type===byId.get(selected)?.type)
    .map(item=>({id:item.id,name:name(item.id),seconds:item.seconds}));
  function select(id:string) {
    setSelected(id);setHint(null);setQuery("");setMessage("");setClearing(false);
    if(window.matchMedia?.("(max-width: 800px)").matches) panel.current?.scrollIntoView({block:"start"});
    panel.current?.focus({preventScroll:true});
  }
  useEffect(()=>{
    forgetTrackerStatus();
    if(location.hash.startsWith("#award=")) window.history.replaceState(window.history.state,"",location.pathname+location.search);
    function update(event:StorageEvent) {
      if(event.key!==OUTCOME_KEY && event.key!==null)return;
      try {setRecords(parseRecords(localStorage.getItem(OUTCOME_KEY)));setMessage("Log updated in another tab.");}
      catch{setBlocked(true);}
    }
    window.addEventListener("storage",update);
    return ()=>window.removeEventListener("storage",update);
  },[]);
  function persist(next:RecordsById,text:string) {
    setRecords(next);setMessage(blocked?"Current session only. "+text.replace("Saved on this device. ",""):text);
    try {
      if(blocked)return;
      if(!Object.keys(next).length) localStorage.removeItem(OUTCOME_KEY);
      else localStorage.setItem(OUTCOME_KEY,JSON.stringify(next));
    } catch {setBlocked(true);}
  }
  function save(value:Outcome,text:string) {
    const updated=parseOutcome(value);
    if(!updated || updated.id!==selected){setMessage("Check the time, result and amount and try again.");return;}
    const other={...records};delete other[selected];
    if(updated.status===hint || text.startsWith("Saved on this device."))setHint(null);
    setView("all");
    persist({[selected]:updated,...other},text);
  }
  function download() {
    const url=URL.createObjectURL(new Blob([outcomesCsv(history,name)],{type:"text/csv;charset=utf-8"}));
    const anchor=document.createElement("a");anchor.href=url;anchor.download="meritously-results.csv";anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),2000);
  }

  return <>
    <Totals records={history}/>
    <div className={styles.note}>
      <span>Saved in this browser, visible to anyone using it. Sharing is optional.</span>
      <a href="#method">How time comparisons work</a>
    </div>
    {blocked && <p role="alert" className={styles.warning}>Browser storage is unavailable or the log could not be read. Changes only last until you leave. Download a copy before closing.</p>}
    <div className={styles.grid}>
      <div className={styles.picker}>
        <div className={styles.card}>
          <label htmlFor="result-q" className={styles.title}><Search size={18} aria-hidden/> Find an award</label>
          <input ref={search} type="search" autoComplete="off" value={query} id="result-q" placeholder="Award, provider or ID" onChange={e=>setQuery(e.target.value)}
            onKeyDown={e=>{if(e.key==="Escape")setQuery("");if(e.key==="Enter" && matches.length===1)select(matches[0].id);}}/>
          {query.trim().length>=2&&<div role="status" className={styles.help}>{matches.length?"Choose an award to open its log.":"No matches. Try the provider name."}</div>}
          <div className={styles.list}>{matches.map(m=><button key={m.id} onClick={()=>select(m.id)}>
            {m.name}<small>{m.provider} · {m.id}</small>
          </button>)}</div>
        </div>
      </div>
      <div className={styles.workspace} ref={panel} tabIndex={-1}>
        <div className={styles.card}>
          {selected?<Editor key={selected} row={record??emptyOutcome(selected)} past={past} exists={!!record} listing={byId.get(selected)}
            hint={hint} save={save} select={select} remove={()=>{
              const next={...records};delete next[selected];select(Object.keys(next)[0]??"");persist(next,"Removed from this browser.");
            }}/>:
            <div className={styles.empty}>
              <span className={styles.kicker}>Start a private log</span>
              <h2>Which application are you working on?</h2>
              <p>Search for a scholarship, then time your work or add minutes by hand. If you already heard back, you can record the result without entering time.</p>
              <ol>
                <li><b>Set a comparison.</b> Use a previous application or your own estimate.</li>
                <li><b>Log active time.</b> Pause for breaks and while waiting for others.</li>
                <li><b>Return when you hear back.</b> Update a submission to Won or Not selected.</li>
              </ol>
              <div className={styles.line}>
                <button className={styles.primary} onClick={()=>search.current?.focus()}>Find my scholarship</button>
                <Link href={PRIORITY_PATH}>Choose what to work on →</Link>
              </div>
            </div>}
          <div className={styles.feedback} role="status">{message}</div>
        </div>
        <Sharing current={record} name={name} known={id=>byId.has(id)}/>
      </div>
      <aside className={styles.history} aria-label="Saved results">
        <div className={styles.card}>
          <h2>My log <span>{history.length}</span></h2>
          {!history.length?<p>Entries appear here as you save them. No account required.</p>:<>
            <select aria-label="Show results" value={view} onChange={e=>setView(e.target.value)}>
              <option value="all">All applications</option>
              {Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v} ({history.filter(r=>r.status===k).length})</option>)}
            </select>
            <div className={styles.list}>{filtered.map(item=><button key={item.id} aria-pressed={item.id===selected} onClick={()=>select(item.id)}>
              {name(item.id)}<small>{STATUS[item.status]}{item.seconds?" · "+duration(item.seconds):""}{item.amount?" · "+usd(item.amount):""}</small>
            </button>)}</div>
            {!filtered.length && <p>No applications in this group.</p>}
            <div className={styles.line}>
              <button onClick={download}><Download size={15} aria-hidden/> Export all CSV</button>
              <button className={styles.subtle} onClick={()=>setClearing(true)}>Clear log</button>
            </div>
            {clearing&&<div className={styles.remove}>
              <p>Delete every local entry and stop the timer in this tab? Withdraw any shared reports separately.</p>
              <div className={styles.line}>
                <button onClick={()=>{clearWorkTimer();select("");setView("all");persist({},"Local log cleared.");}}>Delete all local entries</button>
                <button onClick={()=>setClearing(false)}>Cancel</button>
              </div>
            </div>}
          </>}
        </div>
      </aside>
    </div>
  </>;
}
