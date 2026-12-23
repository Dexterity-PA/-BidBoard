"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SignedIn, SignedOut, useAuth } from "@clerk/nextjs";
import { getSharedOutcomes, removeSharedOutcome, shareOutcome } from "@/app/actions/outcomes";
import { STATUS, completed, duration, usd, type Outcome } from "@/lib/merit/outcomes";
import styles from "./outcomes.module.css";

type Props={current?:Outcome; name:(id:string)=>string; known:(id:string)=>boolean};
export default function Sharing(props:Props) {
  const {userId}=useAuth();
  return <section className={styles.sharing} aria-label="Optional reporting">
    <h2>Contribute a result</h2>
    <p>Your log stays in this browser. If you choose to share a completed application, Meritously can count it toward group statistics on time and awards. Every report is optional.</p>
    <SignedOut><Link href="/sign-in?redirect_url=%2Fscholarships%2Foutcomes">Sign in to contribute or manage reports →</Link></SignedOut>
    <SignedIn>{userId&&<AccountReports key={userId} {...props}/>}</SignedIn>
    <details><summary>What gets shared?</summary>
      <p>Only the selected scholarship ID, outcome, amount if entered, total time, timing method and comparison type and minutes. We store the report with your account and timestamps until you withdraw it or delete your account. The private admin report only names a scholarship after at least five accounts report winning it. Results are student reports. We do not contact sponsors to verify them.</p>
      <p>Local edits and deletion do not change a shared copy. Use Update report or Withdraw in Manage reports. Each update replaces the previous report for that award. Your application notes, materials and profile are excluded. <Link href="/privacy">Privacy policy</Link></p>
    </details>
  </section>;
}

function recordSummary(r:Outcome) {
  return [STATUS[r.status],r.amount?usd(r.amount):null,r.seconds?duration(r.seconds)+" ("+r.method+")":"Time unrecorded",
    r.baselineMinutes?r.baselineMinutes+" min "+(r.baselineKind==="estimate"?"estimate":r.baselineKind==="timed"?"past timer":"past work"):null].filter(Boolean).join(" · ");
}

function AccountReports({current,name,known}:Props) {
  const [rows,setRows]=useState<Outcome[]>();
  const [retry,setRetry]=useState(0);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [confirmation,setConfirmation]=useState("");
  useEffect(()=>{
    let live=true;
    getSharedOutcomes().then(next=>{if(live)setRows(next);}).catch(()=>{
      if(live)setMessage("Reports are unavailable. Your local log is unaffected.");
    });
    return ()=>{live=false;};
  },[retry]);
  const prior=rows?.find(o=>o.id===current?.id);
  const shared=current && prior && recordSummary(current)===recordSummary(prior);
  async function save(row:Outcome,withdraw:boolean) {
    setBusy(true);setMessage("");
    try {
      if(withdraw)await removeSharedOutcome(row.id);
      else await shareOutcome(row);
      setRows(old=>[...(withdraw?[]:[row]),...(old??[]).filter(r=>r.id!==row.id)]);
      setMessage(withdraw?"Report withdrawn. Your local log is unchanged.":"Report saved to your account.");
      setConfirmation("");
    } catch {
      setMessage("The change could not be confirmed. Refresh to check your shared reports.");
    } finally { setBusy(false); }
  }
  return <>
    <div role="status">{message || (!rows?"Checking your reports…":"")}</div>
    {!rows && message && <button onClick={()=>{setMessage("");setRetry(n=>n+1);}}>Retry</button>}
    {rows && current && known(current.id) && completed(current) && <div className={styles.report}>
      <strong>{name(current.id)}</strong>
      <p>{recordSummary(current)}</p>
      {shared ? <b>Shared with Meritously</b>:<>
        <p>{prior?"Your local result has changed. Update the shared copy to include this change.":"Share this result with Meritously for group statistics?"}</p>
        <button disabled={busy} onClick={()=>save(current,false)}>{prior?"Update report":"Share this result"}</button>
      </>}
    </div>}
    {rows && !rows.length && <p>You have no shared reports. Select a submitted or decided award to contribute.</p>}
    {!!rows?.length&&<details>
      <summary>Manage {rows.length} shared {rows.length===1?"report":"reports"}</summary>
      {rows.map(row=><div key={row.id} className={styles.report}>
        <strong>{name(row.id)}</strong>
        <p>{recordSummary(row)}</p>
        {confirmation===row.id?<div className={styles.line}><button disabled={busy} onClick={()=>save(row,true)}>Confirm withdrawal</button>
          <button disabled={busy} onClick={()=>setConfirmation("")}>Cancel</button></div>:
          <button disabled={busy} onClick={()=>setConfirmation(row.id)}>Withdraw</button>}
      </div>)}
    </details>}
  </>;
}
