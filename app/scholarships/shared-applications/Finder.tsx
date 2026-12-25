"use client";

import { useState } from "react";
import Link from "next/link";
import { formatISODate } from "@/lib/merit/listing";
import { STATES } from "@/lib/merit/match";
import { priorityPath, PRIORITY_LIMIT } from "@/lib/merit/priority-path";
import { kitPath, KIT_LIMIT } from "@/lib/merit/kit";
import { searchWords } from "@/lib/merit/local-interest";
import type { directory, forms } from "./data";
import styles from "./forms.module.css";

export function FormFinder({rows}: {rows: typeof directory}) {
  const [state, setState] = useState("");
  const [query, setQuery] = useState("");
  const [single, setSingle] = useState(false);
  const options = new Set(rows.flatMap(row => row.states));
  const visible = rows.filter(row => (!state || row.states.includes(state)) &&
    (!single || row.mode === "single") && searchWords(row.provider).includes(searchWords(query)));
  return <>
    <div className={styles.controls}>
      <input type="search" aria-label="Search providers" placeholder="Find a provider" value={query} onChange={e => setQuery(e.target.value)} />
      <select aria-label="Listed state" value={state} onChange={e => setState(e.target.value)}>
        <option value="">All locations</option>
        {STATES.filter(([code]) => options.has(code)).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
      <label><input type="checkbox" checked={single} onChange={e => setSingle(e.target.checked)} /> One submission only</label>
    </div>
    <div className={styles.bar}>
      <span role="status">{visible.length} {visible.length === 1 ? "application" : "applications"} · {visible.reduce((sum, r) => sum+r.count, 0).toLocaleString("en-US")} awards</span>
      {(single || state || query) ? <button onClick={() => {setState(""); setQuery(""); setSingle(false);}}>Clear filters</button> : <span>Earliest listed date first</span>}
    </div>
    {!visible.length && <p className={styles.empty}>Try a shorter name or clear the state filter to include national programs.</p>}
    <ul className={styles.list}>{visible.map(row => <li key={row.path}>
      <Link href={row.path} prefetch={false} className={styles.route}>
        <span className={styles.date}>{formatISODate(row.dates[0])}{row.dates.length > 1 && <small> + {row.dates.length-1} more</small>}</span>
        <span className={styles.provider}>{row.provider}<small>{row.mode === "single" ? "One submission" : "Shared form · check extra steps"}{row.states.length ? " · "+row.states.join(", ") : ""}</small></span>
        <span className={styles.total}>{row.count} awards <span aria-hidden="true">→</span></span>
      </Link>
    </li>)}</ul>
  </>;
}

type Award = Pick<(typeof forms)[number]["awards"][number], "id"|"slug"|"name"|"value"|"deadlineDate"|"eligibility"|"apply"|"deadline">;
export function AwardPicker({rows}: {rows: Award[]}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [only, setOnly] = useState(false);
  const words = searchWords(query).split(" ");
  const visible = rows.filter(row => {
    if (only && !selected.includes(row.id)) return false;
    const haystack = searchWords(row.name+" "+row.eligibility);
    return words.every(word => haystack.includes(word));
  });
  const full = selected.length >= PRIORITY_LIMIT;
  return <>
    <div className={styles.controls}>
      <input type="search" value={query} aria-label="Search awards and eligibility" placeholder="Search by school, county, major or award" onChange={e => setQuery(e.target.value)} />
      <label><input type="checkbox" checked={only} disabled={!selected.length} onChange={e => setOnly(e.target.checked)} /> Show selected only</label>
    </div>
    <div className={styles.bar + " " + styles.selection}>
      <span role="status">{visible.length} of {rows.length} awards · {selected.length} selected{full && " (limit reached)"}</span>
      {selected.length ? <>
        <button onClick={() => {setSelected([]); setOnly(false);}}>Clear selection</button>
        {selected.length <= KIT_LIMIT && <Link prefetch={false} href={kitPath(selected)}>Build checklist</Link>}
        <Link className="m-btn m-btn-primary m-btn-sm" prefetch={false} href={priorityPath(selected)}>Prioritize selected →</Link>
      </> : <span>Select up to {PRIORITY_LIMIT} to prioritize together</span>}
    </div>
    {!visible.length && <p className={styles.empty}>No matches. <button onClick={()=>{setQuery("");setOnly(false);}}>Show all awards</button></p>}
    <ul className={styles.list}>{visible.map(row => {
      const checked = selected.includes(row.id);
      return <li className={styles.award} key={row.id}>
        <label>
          <input type="checkbox" checked={checked} disabled={full && !checked} aria-label={"Select "+row.name}
            onChange={()=>{
              setSelected(checked ? selected.filter(id=>id!==row.id) : [...selected,row.id]);
              if (checked && selected.length===1) setOnly(false);
            }} />
          {formatISODate(row.deadlineDate)}
        </label>
        <article>
          <h2><Link prefetch={false} href={"/scholarships/"+row.slug}>{row.name}</Link></h2>
          <strong>{row.value}</strong>
          <p>{row.eligibility}</p>
          <details><summary>How to apply</summary><p>{row.deadline}</p><p>{row.apply}</p></details>
        </article>
      </li>;
    })}</ul>
  </>;
}
