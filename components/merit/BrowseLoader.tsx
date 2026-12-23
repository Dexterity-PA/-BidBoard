"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CatalogBrowser from "./CatalogBrowser";
import { searchPath, type TopicOption, type BrowserInitial, type BrowseListing } from "@/lib/merit/search";

type PageData = {
  preview:BrowseListing[];
  count:number;
  total:number;
  revision:string;
  topics:TopicOption[];
  initial:BrowserInitial;
  todayUTC:string;
};

export default function BrowseLoader({preview,count,total,revision,topics,initial,todayUTC}:PageData) {
  const [complete,setComplete] = useState<BrowseListing[]>();
  const [error,setError] = useState(false);
  const src = "/scholarships/catalog.json?v=" + revision;
  useEffect(()=>{
    const controller = new AbortController();
    const timer = window.setTimeout(()=>controller.abort(), 20000);
    let live = true;
    fetch(src,{signal:controller.signal})
      .then(async result=>{
        if(!result.ok) throw Error("Catalog unavailable");
        const data = await result.json();
        if(data.revision!==revision || !Array.isArray(data.listings) || data.listings.length!==total) throw Error("Catalog updated");
        if(live) setComplete(data.listings);
      })
      .catch(()=>{if(live) setError(true);})
      .finally(()=>window.clearTimeout(timer));
    return ()=>{live=false;window.clearTimeout(timer);controller.abort();};
  },[src,revision,total]);
  const path = searchPath(initial);
  const full = path + (path.includes("?") ? "&" : "?") + "render=full" + (initial.match ? "&match=1" : "");
  return <>
    <link rel="preload" as="fetch" crossOrigin="anonymous" href={src} />
    {error && <p role="alert" className="m-body">The full catalogue couldn’t load. <a href={full} className="lp-inline-link">Reload with all filters and results</a></p>}
    <noscript><p>Showing the first page of results. <Link href="/scholarships/directory" prefetch={false}>Browse the full directory</Link>.</p></noscript>
    <fieldset disabled={!complete} style={{border:0,padding:0,margin:0,minWidth:0}} aria-busy={!complete} aria-label="Catalogue search">
      <CatalogBrowser listings={complete ?? preview} pendingCount={complete ? undefined : count}
        initial={initial} topics={topics} todayUTC={todayUTC} />
    </fieldset>
  </>;
}
