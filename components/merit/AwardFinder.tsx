"use client";

import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { useId, useRef, useState } from "react";
import { localToday, formatISODate } from "@/lib/merit/listing";
import { normalizeSearch, searchPath } from "@/lib/merit/search";
import { buildQuickIndex, findAwards } from "@/lib/merit/quick-find";
import { kitPath } from "@/lib/merit/kit";
import styles from "./AwardFinder.module.css";

type Index = ReturnType<typeof buildQuickIndex>;
let pending: Promise<Index> | undefined;
function loadIndex() {
  if (!pending) pending = fetch("/scholarships/lookup.json", {credentials: "omit"})
    .then(async r => {
      if (!r.ok) throw new Error("Directory not available");
      return buildQuickIndex(await r.json());
    }).catch(error => {pending = undefined; throw error;});
  return pending;
}

export default function AwardFinder({kit}: {kit?: string[]}) {
  const [index,setIndex] = useState<Index>();
  const [failed,setFailed] = useState(false);
  const [open,setOpen] = useState(false);
  const [q,setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLFormElement>(null);
  const list = useId();
  const id = kit ? "kit-q" : "lp-q";
  const enough = normalizeSearch(q).length >= 2;
  const show = open && enough;
  const results = show && index ? findAwards(index,q,localToday(),kit) : [];
  function prepare() {
    setOpen(true);
    if (!index) loadIndex().then(x=>{setIndex(x);setFailed(false);}).catch(()=>setFailed(true));
  }
  return <form className={"lp-search " + styles.finder} ref={box} action="/scholarships" method="get" role="search"
    onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);}}
    onSubmit={e=>{ if(kit){ e.preventDefault(); prepare(); box.current?.querySelector("a")?.focus(); } }}
    onKeyDown={e=>{
      if (e.key === "Escape") {
        e.preventDefault();ref.current?.focus();setOpen(false);
      } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && enough) {
        e.preventDefault();setOpen(true);
        const links = Array.from(box.current?.querySelectorAll("a") ?? []);
        const i = links.indexOf(e.target as HTMLAnchorElement);
        const next = e.key === "ArrowDown" ? i+1 : i===-1 ? links.length-1 : i-1;
        (links[next] ?? ref.current)?.focus();
      }
    }}>
    <label htmlFor={id} className="lp-sr">{kit ? "Add an award" : "Search scholarships"}</label>
    <Search size={21} aria-hidden="true" />
    <input ref={ref} id={id} name="q" type="search" className="lp-search-input" maxLength={100} autoComplete="off"
      aria-controls={show ? list : undefined} value={q}
      placeholder={kit ? "Search by award or provider" : "Award, college or topic"}
      onChange={e=>{setQ(e.target.value);prepare();}} onFocus={prepare} onClick={()=>setOpen(true)} />
    {!kit && <button type="submit" className="m-btn m-btn-primary lp-search-btn">Search</button>}
    {show && <div id={list} className={styles.popup}>
      <span role="status">{failed ? "Suggestions unavailable" : !index ? "Finding awards…" :
        results.length ? (kit ? "Select an award to add" : "Go to an award") : kit ? "No new matches. Try a shorter name." : "Try the full search for topics and eligibility."}</span>
      {results.map(row=><Link prefetch={false} href={kit ? kitPath([...kit,row.id]) : "/scholarships/" + row.slug}
        key={row.id} onClick={()=>setOpen(false)}>
        <span>{row.name}<small>{row.provider}{row.deadlineDate && " · " + formatISODate(row.deadlineDate)}</small></span>
        <ArrowUpRight aria-hidden="true" size={16} />
      </Link>)}
      {!kit && <Link prefetch={false} href={searchPath({q, includeNeed:true, hideClosed:false})}>Search all listings for “{q}”</Link>}
      {kit && failed && <button type="button" className="m-clear" onClick={prepare}>Retry suggestions</button>}
    </div>}
  </form>;
}
