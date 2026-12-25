"use client";

import { useEffect, useState } from "react";
import { STATES } from "@/lib/merit/match";
import styles from "./states.module.css";

// Each tile represents one jurisdiction. The schematic layout keeps small states selectable.
const layout = [
  "AK .. .. .. .. .. .. .. .. .. .. ME",
  ".. .. .. .. .. WI .. .. .. VT NH ..",
  "WA ID MT ND MN IL MI .. NY MA RI ..",
  "OR NV WY SD IA IN OH PA NJ CT .. ..",
  "CA UT CO NE MO KY WV VA MD DE .. ..",
  ".. AZ NM KS AR TN NC SC DC .. .. ..",
  ".. .. .. OK LA MS AL GA .. .. .. ..",
  "HI .. .. TX .. .. .. .. FL .. .. ..",
].flatMap(line => line.split(" "));

function openRegion() {
  const code = location.hash.slice(1);
  if (!/^[A-Z]{2}$/.test(code)) return;
  const region = document.getElementById(code);
  if (!(region instanceof HTMLDetailsElement)) return;
  region.open = true;
  region.querySelector("summary")?.focus({ preventScroll: true });
  region.scrollIntoView({ block: "start" });
}

export default function StateFinder({ counts, guides }: {
  counts: Record<string, number>;
  guides: Record<string, { count: number; path: string }>;
}) {
  const [statewide, setStatewide] = useState(false);
  const countFor = (code: string) => statewide ? guides[code].count : counts[code];
  const target = (code: string) => statewide ? guides[code].path + "#statewide" : "#" + code;
  useEffect(() => {
    openRegion();
    window.addEventListener("hashchange", openRegion);
    return () => window.removeEventListener("hashchange", openRegion);
  }, []);

  return <div className={styles.hero} data-statewide={statewide}>
    <div className={styles.copy}>
      <h1 className="m-h2">Scholarships by state</h1>
      <p className="m-lede">Start where you live or go to school. Explore local awards or go straight to statewide programs and official aid offices.</p>
      <div className={"m-seg " + styles.switcher} role="group" aria-label="Map coverage">
        <button type="button" className="m-seg-btn" aria-pressed={!statewide} onClick={() => setStatewide(false)}>All listings</button>
        <button type="button" className="m-seg-btn" aria-pressed={statewide} onClick={() => setStatewide(true)}>Statewide only</button>
      </div>
      <label className="m-filter-label" htmlFor="region-picker">Jump to a state or D.C.</label>
      <select id="region-picker" className="m-select" value="" onChange={event => {
        const code = event.target.value;
        if (!code) return;
        if (statewide) location.assign(target(code));
        else if (location.hash === "#" + code) openRegion();
        else location.hash = code;
      }}>
        <option value="">Choose a location</option>
        {STATES.filter(([code]) => code in counts).map(([code, name]) =>
          <option key={code} value={code}>{name} ({countFor(code)})</option>)}
      </select>
    </div>
    <nav aria-label="State map" className={styles.figure}>
      <div className={styles.map}>
        {STATES.filter(([code]) => code in counts).map(([code, name]) => {
          const count = countFor(code);
          const pos = layout.indexOf(code);
          const label = name + " · " + count + (statewide ? " statewide" : "") + (count === 1 ? " listing" : " listings");
          return <a href={target(code)} key={code} className={styles.tile} title={label} aria-label={label}
            style={{ gridColumn: pos % 12 + 1, gridRow: Math.floor(pos / 12) + 1 }}
            data-level={statewide ? (count >= 6 ? 3 : count >= 3 ? 2 : count > 0 ? 1 : 0) : (count >= 50 ? 3 : count >= 15 ? 2 : 1)}
            onClick={event => {
              if (!statewide && location.hash === "#" + code && !event.ctrlKey && !event.metaKey && !event.shiftKey) openRegion();
            }}>{code}</a>;
        })}
      </div>
      <div className={styles.legend} aria-live="polite">{statewide ? "Statewide" : "Listings"}
        {statewide && Object.values(guides).some(g => !g.count) && <span data-level={0}>0</span>}
        <span data-level={1}>{statewide ? "1–2" : "1–14"}</span>
        <span data-level={2}>{statewide ? "3–5" : "15–49"}</span>
        <span data-level={3}>{statewide ? "6+" : "50+"}</span>
      </div>
    </nav>
  </div>;
}
