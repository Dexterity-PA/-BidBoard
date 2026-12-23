"use client";

import { useEffect } from "react";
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

export default function StateFinder({ counts }: { counts: Record<string, number> }) {
  useEffect(() => {
    openRegion();
    window.addEventListener("hashchange", openRegion);
    return () => window.removeEventListener("hashchange", openRegion);
  }, []);

  return <div className={styles.hero}>
    <div className={styles.copy}>
      <h1 className="m-h2">Scholarships by state</h1>
      <p className="m-lede">Find awards with a location requirement. Start where you live or go to school, then check the county, school and residency rules.</p>
      <label className="m-filter-label" htmlFor="region-picker">Jump to a state or D.C.</label>
      <select id="region-picker" className="m-select" value="" onChange={event => {
        const code = event.target.value;
        if (!code) return;
        if (location.hash === "#" + code) openRegion();
        else location.hash = code;
      }}>
        <option value="">Choose a location</option>
        {STATES.filter(([code]) => code in counts).map(([code, name]) =>
          <option key={code} value={code}>{name} ({counts[code]})</option>)}
      </select>
    </div>
    <nav aria-label="State map" className={styles.figure}>
      <div className={styles.map}>
        {STATES.filter(([code]) => code in counts).map(([code, name]) => {
          const count = counts[code];
          const pos = layout.indexOf(code);
          const label = name + " · " + count + (count === 1 ? " listing" : " listings");
          return <a href={"#" + code} key={code} className={styles.tile} title={label} aria-label={label}
            style={{ gridColumn: pos % 12 + 1, gridRow: Math.floor(pos / 12) + 1 }}
            data-level={count >= 7 ? 3 : count >= 4 ? 2 : 1}
            onClick={event => {
              if (location.hash === "#" + code && !event.ctrlKey && !event.metaKey && !event.shiftKey) openRegion();
            }}>{code}</a>;
        })}
      </div>
      <div className={styles.legend}>Listings
        <span data-level={1}>1–3</span><span data-level={2}>4–6</span><span data-level={3}>7+</span>
      </div>
    </nav>
  </div>;
}
