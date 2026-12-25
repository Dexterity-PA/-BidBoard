"use client";

import { SCHOOL_USE, schoolUse } from "@/lib/merit/college-use";
import Link from "next/link";
import { formPath } from "@/lib/merit/shared-forms";
import { useState } from "react";
import { ArrowUpRight, Check, Clock3 } from "lucide-react";
import { EFFORT_NOTE, READY_LABELS } from "@/lib/merit/effort";
import { formatISODate } from "@/lib/merit/listing";
import { officialComparisonSource } from "@/lib/merit/comparison";
import { materialChoices, sessionSteps, GOALS, type Preferences, type Decision, type Block } from "@/lib/merit/priorities";
import { effortRange, formatMinutes, validMinutes, isIndividual, PRIORITY_LIMIT, priorityPath } from "@/lib/merit/priority-path";
import { STATUS, duration, outcomePath } from "@/lib/merit/outcomes";
import type { workloadHistory } from "@/lib/merit/priority-history";
import styles from "./plan.module.css";

type Props={
  d:Decision;
  p:Preferences;
  history?:ReturnType<typeof workloadHistory>;
  number?:number;
  block?:Block;
  group?:{provider:string;ids:string[];mode:string;step:string;source:string};
  decide:(id:string,action:"confirm"|"skip"|"restore"|"undo"|"add"|"remove",name:string)=>void;
  update:(patch:Partial<Preferences>)=>void;
};

function Materials({p,d,update}:Props){
  const options=materialChoices(d.row,p);
  const id=d.row.id;
  if(!options.length) return null;
  return <fieldset className={styles.materials}>
    <legend>Ready for this award only</legend>
    {options.map(({key,on,minutes})=><label key={key}>
      <input type="checkbox" checked={on} onChange={e=>{
        const byAward={...p.byAward};
        const choices={...byAward[id]};
        if(e.target.checked===p.ready.includes(key)) delete choices[key];
        else choices[key]=e.target.checked;
        if(Object.keys(choices).length) byAward[id]=choices;
        else delete byAward[id];
        update({byAward});
      }}/>
      <span>{key==="letter"&&d.effort.tasks.some(t=>t.label==="Confirm reference contact details")?"Reference contacts":READY_LABELS[key]}</span>
      <small>{minutes>0?"−"+formatMinutes(minutes):"No change"}</small></label>)}
    <p>Estimated reduction at the high end. Check originality rules before adapting any work.{d.override?" Your own time estimate still determines the order.":""}</p>
  </fieldset>;
}

function PersonalTime({d,p,update}:Props){
  const [input,setInput]=useState(d.override?.toString() ?? "");
  function apply(value?:number){
    const estimates={...p.estimates};
    if(value) estimates[d.row.id]=value;
    else delete estimates[d.row.id];
    update({estimates});
  }
  const valid=validMinutes(Number(input));
  return <form className={styles.adjust} onSubmit={e=>{e.preventDefault();if(valid)apply(Number(input));}}>
    <label>My remaining minutes
      <input type="number" inputMode="numeric" min={5} max={720} placeholder="5–720" value={input} onChange={e=>setInput(e.target.value)}/></label>
    <button disabled={!valid}>Use my time</button>
    {d.override&&<button type="button" onClick={()=>{setInput("");apply();}}>Use estimate</button>}
    {input&&!valid&&<span>Enter 5 to 720 whole minutes.</span>}
  </form>;
}

export default function DecisionCard(props:Props) {
  const {d,p,number,block,group,decide}=props;
  const {row:r,effort,confirmed,override}=d;
  const href="/scholarships/"+r.slug;
  const source=officialComparisonSource(r.sources);
  const inList=p.ids.includes(r.id);
  const individual=isIndividual(r);
  const stage=d.skipped?"You set this aside.":d.conflict || d.hold;
  const firstCheck=d.questions[0];
  const primary = d.confirmed ? "Rules checked" : d.lane ==="start" ? "Review eligibility" : "";
  const previous=props.history?.(d);
  const shared = group && group.ids.filter(id=>p.ids.includes(id));
  const groupVisible=group && d.lane==="start" && (block || (shared && shared.length>1));
  const steps=block?sessionSteps(block):[];
  const longest=[...effort.tasks].sort((a,b)=>b.high-a.high)[0];
  return <article className={block?styles.card:styles.row} aria-labelledby={"award-"+r.id} data-award={r.id} id={"plan-"+r.id}>
    {block&&<div className={styles.block}>
      <span>{number}</span><strong>{block.task}</strong><b>{formatMinutes(block.minutes)}</b>
    </div>}
    <div className={styles.content}>
      <div className={styles.provider}>{r.provider}{(r.type !== "competition" || schoolUse(r) !== "unknown") && " · " + SCHOOL_USE[schoolUse(r)].badge}</div>
      <h3 id={"award-"+r.id}><Link href={href} prefetch={false}>{r.name}</Link></h3>
      <div className={styles.facts}>
        <strong>{d.reward.label}</strong>
        {individual&&<span><Clock3 aria-hidden size={14}/>{override?formatMinutes(override)+" left":effortRange(effort)+(effort.automatic?" extra":" est.")}</span>}
        <span>{r.deadlineDate?"Listed "+formatISODate(r.deadlineDate):"Date pending"}</span>
      </div>
      {stage?<p className={styles.caution}>{stage}</p>:<>
        {block&&<p className={styles.eligibility}>{r.eligibility}</p>}
        {!confirmed && firstCheck && <p className={styles.caution}><b>Check first</b> {firstCheck}</p>}
        <p className={styles.why}>{confirmed&&<Check size={15} aria-hidden/>}{d.why.join(" ")}</p>
        {block && ((!override && confirmed && steps.length===0) || effort.dependencies.length>0) &&
          <p className={styles.next}>{effort.dependencies[0] ?? ("Largest task · "+longest.label+" ("+effortRange(longest)+")")}</p>}
        {steps.length>0&&<ol className={styles.steps}>
          {steps.map(step=><li key={step.label}><b>{formatMinutes(step.minutes)}</b><span>{step.label}{step.partial?" · start only":""}</span></li>)}
        </ol>}
        {confirmed&&block&&<p>{r.apply}</p>}
        {block?.kind==="begin"&&<p className={styles.caution}>First work session only. Budget another {formatMinutes(d.cost-block.minutes)} at this pace.</p>}
      </>}
      {groupVisible&&<div className={styles.common}>
        <strong>{group.mode==="single"?"One application":"Shared form"} · {group.ids.length} listings</strong>
        <p>{group.step}</p>
        <div><a href={group.source} target="_blank" rel="noopener noreferrer">Provider instructions ↗</a>
          <Link prefetch={false} href={formPath(group.provider)}>See all {group.ids.length} awards</Link>
          {group.ids.length<=PRIORITY_LIMIT && <a href={priorityPath([r.id,...(shared??[]),...group.ids])}>Compare this group</a>}</div>
      </div>}
      {previous?.entry && <p className={styles.next}>My time log · {STATUS[previous.entry.status]} · {duration(previous.entry.seconds)} logged{previous.entry.status==="in_progress" && " · Adjust the remaining minutes below to reflect progress."}</p>}
      {previous?.minutes && <div className={styles.common}>
        <strong>My pace · {formatMinutes(previous.minutes)}</strong>
        <p>Median logged time across {previous.count} completed applications with similar tasks. Check for differences in materials or prompts before using it.</p>
        <button className={styles.text} onClick={()=>props.update({estimates:{...p.estimates,[r.id]:previous.minutes!}})}>Use my pace for this award</button>
      </div>}
      {((block&&d.lane==="start") || (d.needsLetter && !d.skipped && !d.gate.conflicts.length && !d.hold))&&<Materials {...props}/>}
      <details className={styles.detail}>
        <summary>{stage?"See rules and evidence":"Why this order? See tasks or adjust time"}</summary>
        {!stage&&<>
          <h4>{GOALS[p.goal]}</h4>
          <p>{d.sortNote} {p.goal==="balanced"?"These factors determine the order within similar matches.":"We sort similar matches by your goal. These factors break ties."}</p>
          <dl className={styles.points}>{d.factors.map(f=><div key={f.label}><dt>{f.label}</dt><dd>{f.points>0?"+":""}{f.points}</dd></div>)}</dl>
          <p>Points express planning preferences. They cannot predict your chance of winning.</p>
        </>}
        {!block && d.lane==="start"&&<Materials {...props}/>}
        <h4>Award terms</h4><p>{r.value}</p>
        <p>{d.reward.reason}</p>
        {!block||stage?<><h4>Eligibility</h4><p>{r.eligibility}</p></>:null}
        {d.gate.strengths.length>0&&!stage&&<p className={styles.why}>{d.gate.strengths.join(" · ")}</p>}
        {d.gate.conflicts.slice(1).map(x=><p key={x}>{x}</p>)}
        {d.questions.length>0&&<><h4>Verify before you commit</h4><ul>{d.questions.map(x=><li key={x}>{x}</li>)}</ul></>}
        <h4>Timing</h4><p>{r.deadline}</p>
        {r.dateChecked&&<p>Source check for this date · {formatISODate(r.dateChecked)}</p>}
        {(!confirmed||!block)&&<><h4>How to apply</h4><p>{r.apply}</p></>}
        {individual&&<>
          <h4>Estimated work · {effortRange(effort)}</h4>
          <dl>{effort.tasks.map(t=><div key={t.label}><dt>{t.label}{t.prepared&&<em> · prepared</em>}</dt><dd>{effortRange(t)}</dd></div>)}</dl>
          <p>{EFFORT_NOTE}</p>
          {[...effort.warnings,...effort.dependencies].map(w=><p key={w}>{w}</p>)}
          {r.tags.includes("no-ai")&&<p>Review the sponsor’s restrictions on AI assistance before drafting.</p>}
          {d.lane==="start"&&<PersonalTime {...props}/>}
        </>}
        <Link href={href} prefetch={false}>Full listing and source review →</Link>
      </details>
      <div className={styles.actions}>
        {source&&<a href={source} target="_blank" rel="noopener noreferrer">Official rules <ArrowUpRight size={15} aria-hidden/></a>}
        {d.checkSubmission&&!d.conflict&&!d.skipped&&<button type="button" className={styles.primary} onClick={()=>decide(r.id,"confirm",r.name)}>
          I checked the rules and still need to apply</button>}
        {primary&&!stage&&<button type="button" className={styles.primary} onClick={()=>decide(r.id,confirmed?"undo":"confirm",r.name)}>
          {confirmed?"Undo confirmation":"I meet the rules and can apply"}</button>}
        {individual && <Link href={outcomePath(r.id)} prefetch={false}><Clock3 size={14} aria-hidden/> Log time or result</Link>}
        {d.skipped?<button onClick={()=>decide(r.id,"restore",r.name)}>Restore</button>:
          !d.conflict&&<button onClick={()=>decide(r.id,"skip",r.name)}>Set aside</button>}
        {individual&&(inList||p.ids.length<PRIORITY_LIMIT)&&
          <button onClick={()=>decide(r.id,inList?"remove":"add",r.name)}>{inList?"Remove from list":"+ Shortlist"}</button>}
      </div>
    </div>
  </article>;
}
