"use client";

import { useState } from "react";
import { LockKeyhole, Printer, RotateCcw } from "lucide-react";
import { calculateOffer, parseDollars } from "@/lib/merit/offer-calculator";
import styles from "./calculator.module.css";

const fields = [
  { key: "annualCost", label: "Annual cost before aid", hint: "Include tuition, fees, housing, meals and other expenses." },
  { key: "annualAid", label: "Renewable aid per year", hint: "Enter one year of grants and scholarships that repeat." },
  { key: "fundedYears", label: "Years of renewable aid", hint: "Include the first year in this count." },
  { key: "oneTimeAid", label: "One-time aid", hint: "Grants and scholarships for the first year only." },
] as const;

const offers = ["Offer A", "Offer B"] as const;
type OfferLabel = typeof offers[number];
type Field = typeof fields[number]["key"];
type Entry = Record<Field, string>;
type Worksheet = { years: number; entries: Record<OfferLabel, Entry> };

const blank: Entry = { annualCost: "", annualAid: "", oneTimeAid: "", fundedYears: "all" };
const initial: Worksheet = { years: 4, entries: { "Offer A": blank, "Offer B": blank } };
const example: Worksheet = {
  years: 4,
  entries: {
    "Offer A": { annualCost: "38,000", annualAid: "8,000", oneTimeAid: "12,000", fundedYears: "all" },
    "Offer B": { annualCost: "35,000", annualAid: "12,000", oneTimeAid: "1,000", fundedYears: "all" },
  },
};

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
function money(cents: number) {
  return currency.format(cents / 100).replace(/\.00$/, "");
}

function projected(entry: Entry, years: number) {
  const annualCost = parseDollars(entry.annualCost);
  const annualAid = parseDollars(entry.annualAid.trim() || "0");
  const oneTimeAid = parseDollars(entry.oneTimeAid.trim() || "0");
  if (annualCost === null || annualAid === null || oneTimeAid === null) return null;
  const fundedYears = entry.fundedYears === "all" ? years : Number(entry.fundedYears);
  return calculateOffer({ annualCost, annualAid, oneTimeAid, fundedYears }, years);
}

function compare(a: number, b: number, period: string) {
  if (a === b) return `Both offers cost the same ${period}.`;
  return `Offer ${a < b ? "A" : "B"} costs ${money(Math.abs(a - b))} less ${period}.`;
}

function Results({ years, entries }: Worksheet) {
  const results = offers.map((label) => projected(entries[label], years));
  const [a, b] = results;
  const maximum = Math.max(a?.total ?? 0, b?.total ?? 0, 1);
  const hasError = offers.some((label) => fields.some(({ key }) =>
    key !== "fundedYears" && entries[label][key].trim() && parseDollars(entries[label][key]) === null,
  ));

  return (
    <section id="comparison" className={styles.results} aria-labelledby="comparison-title">
      <div className={styles.resultHeader}>
        <h2 className="m-h3" id="comparison-title">Estimated net cost</h2>
        <button type="button" className={styles.action} onClick={() => window.print()} disabled={!a || !b}>
          <Printer size={16} aria-hidden="true" /> Print
        </button>
      </div>
      <div className={styles.summary} role="status" aria-atomic="true">
        {a && b ? (
          <>
            <p>{compare(a.total, b.total, `over ${years} years`)}</p>
            <p>{compare(a.yearly[0], b.yearly[0], "in year one")}</p>
          </>
        ) : (
          <p>{hasError ? "Correct the highlighted amounts to compare both offers." :
            "Enter the annual cost for each offer to see the difference."}</p>
        )}
      </div>
      <div className={styles.bars}>
        {offers.map((label, i) => {
          const result = results[i];
          return (
            <div key={label}>
              <p>{label} · {years} years <strong>{result ? money(result.total) : "—"}</strong></p>
              <div className={styles.track} aria-hidden="true">
                <div style={{ width: `${100 * (result?.total ?? 0) / maximum}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <table className={styles.breakdown}>
        <caption className="sr-only">Net costs after grants and scholarships</caption>
        <thead>
          <tr><th scope="col">Period</th>{offers.map((label) => <th key={label} scope="col">{label}</th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: years }, (_, index) => (
            <tr key={index}>
              <th scope="row">Year {index + 1}</th>
              {results.map((result, i) => <td key={offers[i]}>{result ? money(result.yearly[index]) : "—"}</td>)}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            {results.map((result, i) => <td key={offers[i]}>{result ? money(result.total) : "—"}</td>)}
          </tr>
        </tfoot>
      </table>
      {results.map((result, i) => result?.exceedsCost && (
        <p key={offers[i]} className={styles.note}>
          {offers[i]} has more aid than costs in year one. This estimate shows $0 for that year and excludes any surplus.
        </p>
      ))}
    </section>
  );
}

export default function OfferCalculator() {
  const [own, setOwn] = useState(initial);
  const [sample, setSample] = useState<Worksheet | null>(null);
  const active = sample ?? own;
  const { entries, years } = active;

  function update(next: Worksheet) {
    if (sample) setSample(next);
    else setOwn(next);
  }

  function edit(label: OfferLabel, field: Field, value: string) {
    update({ ...active, entries: { ...entries, [label]: { ...entries[label], [field]: value } } });
  }

  return (
    <div className={styles.workspace}>
      <section aria-labelledby="offers-title">
        <div className={styles.toolbar}>
          <h2 className="m-h3" id="offers-title">{sample ? "Example offers" : "Your offers"}</h2>
          <button type="button" className="m-btn m-btn-ghost m-btn-sm"
            onClick={() => setSample(sample ? null : example)}>
            {sample ? "Back to my offers" : "Try an example"}
          </button>
          <button type="button" className={styles.action} onClick={() => update(sample ? example : initial)}>
            <RotateCcw size={15} aria-hidden="true" /> Reset
          </button>
        </div>
        <p className={styles.introText}>
          {sample ? "These are made-up figures. Try changing how long the aid lasts." :
            "Use amounts in US dollars. Leave out loans and work-study. Blank aid fields count as $0."}
        </p>
        <div className={styles.headings}>
          <label className={styles.period}>Compare
            <select value={years} onChange={(e) => update({ ...active, years: Number(e.target.value) })}>
              {[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} years</option>)}
            </select>
          </label>
          <a className={styles.jump} href="#comparison">See net costs ↓</a>
          {offers.map((label) => <span aria-hidden="true" key={label}>{label}</span>)}
        </div>
        {fields.map(({ key, label, hint }) => (
          <div className={styles.row} key={key}>
            <div>
              <p className={styles.fieldTitle}>{label}</p>
              <p className={styles.hint} id={key + "-help"}>{hint}</p>
            </div>
            {offers.map((offer) => {
              const raw = entries[offer][key];
              const amount = key === "fundedYears" ? null : parseDollars(raw);
              const invalid = key !== "fundedYears" && !!raw.trim() && amount === null;
              const id = key + offer.slice(-1);
              return (
                <div className={styles.field} key={offer}>
                  <label className={styles.mobileLabel} htmlFor={id}>{offer}</label>
                  {key === "fundedYears" ? (
                    <select id={id} aria-label={`${offer} ${label}`} aria-describedby={key + "-help"}
                      value={raw} onChange={(e) => edit(offer, key, e.target.value)}>
                      <option value="all">All years</option>
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>{n} {n === 1 ? "year" : "years"}</option>
                      ))}
                    </select>
                  ) : (
                    <div className={styles.dollars}>
                      {!raw.trimStart().startsWith("$") && <span aria-hidden="true">$</span>}
                      <input id={id} aria-label={`${offer} ${label}`} aria-invalid={invalid}
                        aria-describedby={key + "-help" + (invalid ? " " + id + "-error" : "")}
                        type="text" inputMode="decimal" autoComplete="off" spellCheck={false}
                        placeholder={key === "annualCost" ? "Required" : "0"} required={key === "annualCost"}
                        value={raw} onChange={(e) => edit(offer, key, e.target.value)} />
                    </div>
                  )}
                  {invalid && <p id={id + "-error"} className={styles.error}>Enter $0 to $9,999,999.99 with up to two decimal places.</p>}
                  <span className={styles.printValue}>
                    {key === "fundedYears" ? (raw === "all" ? `${years} years` : `${raw} ${raw === "1" ? "year" : "years"}`) :
                      amount !== null ? money(amount) : invalid || key === "annualCost" ? "—" : "$0"}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
        <p className={styles.privacy}>
          <LockKeyhole size={15} aria-hidden="true" />
          Your amounts stay in this tab. Refreshing clears them.
        </p>
      </section>
      <Results {...active} />
    </div>
  );
}
