"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, Scale } from "lucide-react";
import type { Decision, Preferences } from "@/lib/merit/priorities";
import { officialComparisonSource } from "@/lib/merit/comparison";
import { formatISODate } from "@/lib/merit/listing";
import { effortRange, formatMinutes, PRIORITY_LIMIT } from "@/lib/merit/priority-path";
import { tradeoff } from "@/lib/merit/tradeoffs";
import styles from "./Tradeoffs.module.css";

type Props = {
  ranked: Decision[];
  minutes: number;
  goal: Preferences["goal"];
  finishMore?: boolean;
};

function Selector({ slot, listing, options, pick }: {
  slot: "A" | "B"; listing: Decision["row"]; options: Decision[]; pick: (id: string) => void;
}) {
  return <div className={styles.selector}>
    <label>
      Option {slot}
      <select value={listing.id} onChange={e => pick(e.target.value)}>
        {options.map((d, i) =>
          <option value={d.row.id} key={d.row.id}>{i + 1}. {d.row.name} · {d.row.provider}</option>)}
      </select>
    </label>
    <Link className={styles.title} href={"/scholarships/" + listing.slug} prefetch={false}>{listing.name}</Link>
  </div>;
}

function Choice({ decision, minutes, scale, task }: {
  decision: Decision; minutes: number; scale: number; task?: string;
}) {
  const { effort, override, cost, reward, row: listing, confirmed, questions } = decision;
  const source = officialComparisonSource(listing.sources);
  const balance = minutes - cost;
  const featured = effort.tasks.find(t => t.label === task)
    ?? effort.tasks.reduce((max, t) => t.high > max.high ? t : max);
  const check = confirmed ? effort.dependencies[0] : questions[0] || effort.dependencies[0];
  return <div className={styles.choice}>
    <div>
      <span>{override ? "Your estimate" : decision.extraWork ? "Form and materials" : effort.automatic ? "Extra work" : "Estimated work"}</span>
      <strong>{override ? formatMinutes(cost) : effortRange(effort)}</strong>
      <div className={styles.bar} aria-hidden>
        <i style={{ width: (cost / scale * 100) + "%" }} />
        <b style={{ left: (minutes / scale * 100) + "%" }} />
      </div>
      <small>{decision.extraWork ? "Original work excluded" : balance === 0 ? "Uses full budget" : formatMinutes(Math.abs(balance)) + (balance < 0 ? " over budget" : " to spare")}</small>
    </div>
    <div>
      <span>Award</span>
      <strong>{reward.label}</strong>
      {listing.tags.includes("fee") && <em>Check the fee</em>}
      <small>{listing.deadlineDate ? "Listed " + formatISODate(listing.deadlineDate) : "Check date"}</small>
    </div>
    <div>
      <span>{override ? "Time remaining" : task ? "Where the time differs" : "Largest task"}</span>
      {override ? "Your estimate replaces the task breakdown." : <>
        {featured.label}{featured.prepared && " · prepared"}
        <small>{effortRange(featured)}</small>
      </>}
    </div>
    <div>
      <span>{confirmed ? "Rules confirmed" : "Check first"}</span>
      {check ?? (confirmed ? "Review the final requirements." : "Confirm eligibility and timing.")}
      {effort.warnings[0] && <small>{effort.warnings[0]}</small>}
    </div>
    {source && <a href={source} target="_blank" rel="noopener noreferrer" aria-label={"Official rules for " + listing.name}>
      Official rules <ArrowUpRight size={14} aria-hidden />
    </a>}
  </div>;
}

export default function Tradeoffs({ ranked, minutes, goal, finishMore }: Props) {
  const [picks, setPicks] = useState<[string, string] | null>(null);
  const options: Decision[] = [];
  const seen = new Set<string>();
  for (const d of ranked) {
    if (d.lane !== "start" || seen.has(d.row.id)) continue;
    seen.add(d.row.id);
    options.push(d);
    if (options.length === PRIORITY_LIMIT) break;
  }
  if (options.length < 2) return null;
  const selected = picks && picks.every(id => seen.has(id)) ? picks : null;
  const a = options.find(d => d.row.id === selected?.[0]) ?? options[0];
  const b = options.find(d => d.row.id === selected?.[1]) ?? options[1];
  const aFirst = options.indexOf(a) < options.indexOf(b);
  const { headline, reason, time, dates, common, task } = tradeoff(a, b, minutes, goal, aFirst, finishMore);
  const scale = Math.max(minutes, a.cost, b.cost);
  return <details className={styles.compare}>
    <summary>
      <Scale size={17} aria-hidden />
      <strong>Compare tradeoffs</strong>
      <span>{headline}</span>
      <ChevronDown size={16} aria-hidden />
    </summary>
    <div className={styles.body}>
      {(selected || ranked.length > options.length) && <div className={styles.controls}>
        {ranked.length > options.length && <span>Choose from the first {options.length} priorities</span>}
        {selected && <button type="button" onClick={() => setPicks(null)}>Follow top two</button>}
      </div>}
      <div className={styles.pair}>
        <Selector slot="A" options={options} listing={a.row}
          pick={id => setPicks([id, id === b.row.id ? a.row.id : b.row.id])} />
        <Selector slot="B" options={options} listing={b.row}
          pick={id => setPicks([id === a.row.id ? b.row.id : a.row.id, id])} />
      </div>
      <div className={styles.note} aria-live="polite" aria-atomic="true">
        <p>{reason} {dates}</p>
        <p>{time}</p>
        {common && <a href={common.source} target="_blank" rel="noopener noreferrer">Shared application instructions ↗</a>}
      </div>
      <div className={styles.pair}>
        <Choice decision={a} minutes={minutes} scale={scale} task={task} />
        <Choice decision={b} minutes={minutes} scale={scale} task={task} />
      </div>
      <small>The marker shows your {formatMinutes(minutes)} budget. Bars use the high estimate or your own time.
        Check eligibility before committing.</small>
    </div>
  </details>;
}
