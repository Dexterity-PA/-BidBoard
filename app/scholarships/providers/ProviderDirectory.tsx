"use client";

import { memo, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { normalizeSearch, searchPath } from "@/lib/merit/search";
import type { ProviderGroup } from "./provider-groups";
import styles from "./providers.module.css";

const alphabet = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "0–9"];
const sectionId = (letter: string) => "providers-" + (letter === "0–9" ? "numbers" : letter);
const count = (n: number, noun: string) => `${n.toLocaleString("en-US")} ${noun}${n === 1 ? "" : "s"}`;

const Provider = memo(function Provider({ group, showAll }: { group: ProviderGroup; showAll: boolean }) {
  const { name, listings } = group;
  const links = listings.map(listing => (
    <li key={listing.slug}>
      <a href={`/scholarships/${listing.slug}`} aria-label={`${listing.name}, ${name}`}>{listing.name}</a>
    </li>
  ));
  const collapse = !showAll && links.length > 3;
  return (
    <li className={styles.provider}>
      <div className={styles.name}>
        <h3>{name}</h3>
        <span>{count(links.length, "listing")}</span>
      </div>
      <ul>{collapse ? links.slice(0, 2) : links}</ul>
      {collapse && (
        <details>
          <summary>
            <span>Show {links.length - 2} more</span><span>Show fewer</span>
            <span className="sr-only"> listings from {name}</span>
          </summary>
          <ul>{links.slice(2)}</ul>
        </details>
      )}
    </li>
  );
});

export default function ProviderDirectory({ providers }: { providers: ProviderGroup[] }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const index = useMemo(() => providers.flatMap(group => {
    const listings = type ? group.listings.filter(item => item.type === type) : group.listings;
    if (!listings.length) return [];
    return [{ group: type ? { ...group, listings } : group, name: normalizeSearch(group.name) }];
  }), [providers, type]);
  const words = normalizeSearch(query).replace(/^the /, "").split(" ").filter(Boolean);
  const sections = new Map<string, ProviderGroup[]>();
  let total = 0;
  let providerCount = 0;
  for (const { group, name } of index) {
    if (!words.every(word => name.includes(word))) continue;
    if (!sections.has(group.initial)) sections.set(group.initial, []);
    sections.get(group.initial)!.push(group);
    total += group.listings.length;
    providerCount++;
  }
  const firstLetter = sections.keys().next().value;

  function reset() {
    setQuery("");
    setType("");
    input.current?.focus();
  }

  return (
    <>
      <div id="provider-index" className={styles.index} tabIndex={-1}>
        <div role="search" aria-label="Find a provider" className={styles.controls}>
          <label className="m-filter-search">
            <span className="sr-only">Provider name</span>
            <Search aria-hidden="true" className="m-filter-search-icon" />
            <input className="m-input" type="search" value={query} ref={input} maxLength={100}
              placeholder="Search by provider name" onChange={event => setQuery(event.target.value)} />
          </label>
          <select aria-label="Listing type" className="m-select" value={type} onChange={event => setType(event.target.value)}>
            <option value="">All listing types</option>
            <option value="college-program">College merit programs</option>
            <option value="scholarship">Scholarships</option>
            <option value="competition">Competitions</option>
          </select>
        </div>
        <div className={styles.totals}>
          <p role="status" aria-atomic="true">{count(providerCount, "provider")} · {count(total, "listing")}</p>
          {(query || type) && <button type="button" onClick={reset}>Clear filters</button>}
          <p>Includes past and unconfirmed dates.</p>
        </div>
        {firstLetter && <>
          <a href={`#${sectionId(firstLetter)}`} className="sr-only focus:not-sr-only">Skip to provider results</a>
          <nav className={styles.letters} aria-label="Jump to providers by initial">
            {alphabet.map(letter => sections.has(letter)
              ? <a key={letter} href={`#${sectionId(letter)}`}>{letter}</a>
              : <span key={letter} aria-hidden="true">{letter}</span>)}
          </nav>
        </>}
      </div>
      {!providerCount && (
        <div className={styles.empty}>
          <h2 className="m-h3">No matching providers</h2>
          <p className="m-body">Try a shorter name or check whether the words are part of an award title.</p>
          <Link className="m-btn m-btn-ghost" href={searchPath({ q: query, includeNeed: true, hideClosed: false })}>
            Search all listings
          </Link>
        </div>
      )}
      {[...sections].map(([letter, groups]) => (
        <section key={letter} className={styles.section} aria-labelledby={sectionId(letter)}>
          <div className={styles.bar}>
            <h2 tabIndex={-1} id={sectionId(letter)}>{letter}</h2>
            <span>{count(groups.length, "provider")}</span>
            <a href="#provider-index">Back to index <span aria-hidden="true">↑</span></a>
          </div>
          <ul className={styles.groups}>
            {groups.map(group => <Provider key={group.name} group={group} showAll={providerCount <= 4} />)}
          </ul>
        </section>
      ))}
    </>
  );
}
