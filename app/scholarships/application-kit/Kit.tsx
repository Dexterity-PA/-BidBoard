"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ClipboardList, Printer, Link2, X } from "lucide-react";
import { KIT_LIMIT, groupKitTasks, kitPath } from "@/lib/merit/kit";
import { isIndividual } from "@/lib/merit/priority-path";
import { formatISODate } from "@/lib/merit/listing";
import { SITE_URL } from "@/lib/merit/site";
import type { BrowseListing } from "@/lib/merit/search";
import { useLocalDate } from "@/components/merit/useLocalDate";
import AwardFinder from "@/components/merit/AwardFinder";
import CalendarDownload from "@/components/merit/CalendarDownload";
import PriorityHandoff from "@/components/merit/PriorityHandoff";
import styles from "./kit.module.css";

const storageKey = "meritously:kit-checks:v1";
function readProgress() {
  try {return sessionStorage.getItem(storageKey) || "[]";} catch {return "[]";}
}
function subscribe(callback:()=>void) {
  window.addEventListener(storageKey,callback);
  return ()=>window.removeEventListener(storageKey,callback);
}
function parseProgress(raw:string) {
  try {
    const values = JSON.parse(raw);
    return Array.isArray(values) ? values.filter((v): v is string => typeof v === "string") : [];
  } catch {return [];}
}

export default function Kit({rows,todayUTC}: {rows:BrowseListing[]; todayUTC:string}) {
  const today = useLocalDate(todayUTC);
  const ids = rows.map(r=>r.id);
  const groups = groupKitTasks(rows);
  const tasks = groups.flatMap(g=>g.rows.map(r=>r.id + "-" + g.key));
  const stored = useSyncExternalStore(subscribe,readProgress,()=>"[]");
  const [fallback,setFallback] = useState<string[]>();
  const done = fallback ?? parseProgress(stored);
  const complete = tasks.filter(key=>done.includes(key)).length;
  const [shared,setShared] = useState<{url:string;ok:boolean}>();
  const url = SITE_URL + kitPath(ids);

  function save(values:string[]) {
    try {
      sessionStorage.setItem(storageKey,JSON.stringify(values));
      window.dispatchEvent(new Event(storageKey));
      setFallback(undefined);
    } catch { setFallback(values); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(url);setShared({url,ok:true}); }
    catch { setShared({url,ok:false}); }
  }
  return <div className={styles.grid}>
    <section className={styles.picker} aria-label="Selected scholarships">
      <h2 className="m-h3">Your awards <small>{ids.length} of {KIT_LIMIT}</small></h2>
      {ids.length < KIT_LIMIT && <AwardFinder key={ids.join()} kit={ids} />}
      <p className="m-fine">{ids.length===KIT_LIMIT ? "Remove one to add another." : "Type at least two characters, then choose a result."}</p>
      {!ids.length && <Link className="lp-inline-link" prefetch={false} href={kitPath(["O752","O753","O754"])}>Try three landscape architecture awards →</Link>}
      <PriorityHandoff ids={rows.filter(isIndividual).map(row => row.id)} source="kit" />
      {rows.map(r=><article key={r.id}>
        <div className={styles.row}>
          <div><small>{r.provider}</small><h3><Link prefetch={false} href={"/scholarships/"+r.slug}>{r.name}</Link></h3></div>
          <Link href={kitPath(ids.filter(id=>id!==r.id))} prefetch={false} aria-label={"Remove " + r.name}><X size={18} aria-hidden="true" /></Link>
        </div>
        {r.deadlineDate && <span>{r.deadlineDate<today ? "Past listed date" : "Listed date"} · {formatISODate(r.deadlineDate)}</span>}
        <details><summary>Dates and instructions</summary>
          <p>{r.deadline}</p><p>{r.apply}</p>
          {r.sources[0] && <a href={r.sources[0]} target="_blank" rel="noopener noreferrer">Official source ↗</a>}
        </details>
        <Link href={"/scholarships/application-planner?award="+r.id} prefetch={false} className="lp-inline-link">Plan this application →</Link>
      </article>)}
      {!!ids.length && <CalendarDownload rows={rows} today={today} />}
    </section>
    <section className={styles.work} aria-labelledby="kit-heading">
      <div className={styles.row}>
        <h2 className="m-h3" id="kit-heading">Materials checklist</h2>
        <ClipboardList size={22} aria-hidden="true" />
      </div>
      {!tasks.length ? <div className={styles.intro}>
        <h3>Start with your shortlist</h3>
        <p>Select awards here or bring up to three over from a <Link href="/scholarships">comparison</Link>. Each group shows which applications share a task.</p>
        <h3>Check the details</h3>
        <p>Open each provider’s instructions. Some materials apply only to finalists, and a nomination can be due before the main deadline.</p>
        <h3>Print or share</h3>
        <p>Keep a copy of your progress or send the list of awards to a counselor. No account required.</p>
      </div> : <>
        <div className={styles.row}>
          <p role="status">{complete} of {tasks.length} tasks complete</p>
          {!!complete && <button className="m-clear" onClick={()=>save(done.filter(key=>!tasks.includes(key)))}>Reset checks</button>}
        </div>
        <progress aria-label="Kit progress" max={tasks.length} value={complete} />
        <div className={styles.actions}>
          <button type="button" className="m-btn m-btn-primary m-btn-sm" onClick={()=>window.print()}><Printer size={16} />Print checklist</button>
          <button type="button" className="m-btn m-btn-ghost m-btn-sm" onClick={copy}><Link2 size={16} />Copy award list link</button>
        </div>
        <p className="m-fine" aria-live="polite">
          {shared?.url===url && (shared.ok ? "Link copied. " : "Copy the link below. ")}
          {fallback ? "Storage unavailable. Print before leaving. " : "Checkmarks stay in this tab. "}The link includes only award IDs.
        </p>
        {shared?.url===url && !shared.ok && <input aria-label="Award list link" readOnly value={url} onFocus={e=>e.target.select()} className="m-input" />}
        {groups.map(g=><fieldset key={g.key}>
          <legend>{g.title} <small>· {g.rows.length}</small></legend>
          <p>{g.help}</p>
          {g.rows.map(r=>{
            const key=r.id + "-" + g.key;
            return <label key={r.id}>
              <input type="checkbox" checked={done.includes(key)} onChange={e=>save(e.target.checked ? [...done,key] : done.filter(k=>k!==key))} />
              <span>{r.name}<small>{r.provider}</small></span>
            </label>;
          })}
        </fieldset>)}
      </>}
    </section>
  </div>;
}
