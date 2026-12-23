"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarPlus, Printer, RotateCcw } from "lucide-react";
import { useLocalDate } from "@/components/merit/useLocalDate";
import { downloadCalendar } from "@/lib/merit/calendar";
import { formatISODate, daysUntil, localToday } from "@/lib/merit/listing";
import { PLAN_OPTIONS, planCalendar, planTasks, shiftDay, type Material } from "@/lib/merit/application-plan";
import styles from "./plan.module.css";

type Source = {
  id: string; label: string; provider: string; path: string; official?: string;
  deadline: string; date: string; materials: Material[];
};

export default function Plan({ todayUTC, source }: { todayUTC: string; source?: Source }) {
  const today = useLocalDate(todayUTC);
  const defaultTarget = source ? (source.date >= today ? source.date : "") : shiftDay(today, 28);
  const [input, setInput] = useState<string | null>(null);
  const [label, setLabel] = useState(source?.label ?? "");
  const [materials, setMaterials] = useState<Material[]>(source?.materials ?? ["letter","writing"]);
  const [done, setDone] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const target = input ?? defaultTarget;
  const tasks = planTasks(today, target, materials);
  const completed = tasks.filter(t => done.includes(t.id)).length;
  const remaining = tasks.length ? daysUntil(target, today) : -1;

  function save() {
    try {
      const current = planTasks(localToday(), target, materials);
      if (!current.length) { setMessage("Choose a current target date before downloading."); return; }
      const title = label.trim() || source?.label || "Scholarship application";
      const content = planCalendar(current, title, target, source?.id ?? title);
      downloadCalendar(content, "meritously-plan-" + target + ".ics");
      setMessage("Open the file to add all tasks to your calendar. These dates won’t update automatically.");
    } catch { setMessage("We couldn’t create the calendar. Print your checklist instead."); }
  }
  return <div className={styles.grid}>
    <section className={styles.form} aria-labelledby="setup">
      <h2 id="setup" className="m-h3">Your application</h2>
      {source && <div className={styles.context}>
        <Link href={source.path}>{source.label} · {source.provider}</Link>
        <p>{source.deadline}</p>
        {source.official && <a href={source.official} target="_blank" rel="noopener noreferrer">Check the official rules ↗</a>}
        <p>{defaultTarget ? "Confirm the selected milestone and adjust the materials below." : "Enter your own date after checking the current cycle."}</p>
      </div>}
      <label className="m-filter-label" htmlFor="award-name">Plan name</label>
      <input id="award-name" className="m-input" placeholder="Scholarship application" maxLength={150} value={label} onChange={e=>{setLabel(e.target.value);setMessage("");}} />
      <label className="m-filter-label" htmlFor="award-day">Target date</label>
      <input id="award-day" className="m-input" type="date" min={today} max="9998-12-31" value={target}
        onChange={e=>{setInput(e.target.value);setMessage("");}} />
      {!source && input === null && <p className="m-fine">Example date, four weeks from today. Enter your own cutoff.</p>}
      <fieldset>
        <legend className="m-filter-label">Materials to prepare</legend>
        {PLAN_OPTIONS.map(([id, name]) => <label key={id}>
          <input type="checkbox" checked={materials.includes(id)} onChange={e => {
            setMaterials(e.target.checked ? [...materials, id] : materials.filter(m => m !== id));
            setMessage("");
          }} />{name}
        </label>)}
      </fieldset>
      <p className="m-fine">Your edits and checkmarks stay on this page. Print your progress before you leave.</p>
    </section>
    <section className={styles.results} aria-labelledby="checklist">
      <div className={styles.head}>
        <div>
          <h2 id="checklist" className="m-h3">{label.trim() || source?.label || "Application checklist"}</h2>
          <p aria-live="polite">{remaining === -1 ? "Choose today or a future date to plan." :
            (remaining === 0 ? "Due today" : remaining === 1 ? "1 day left" : remaining + " days left") + " · " + completed + " of " + tasks.length + " complete"}</p>
        </div>
        {completed > 0 && <button className="m-clear" onClick={()=>setDone([])}><RotateCcw size={14} aria-hidden="true" /> Reset checks</button>}
      </div>
      {tasks.length > 0 && <>
        <progress aria-label="Checklist progress" value={completed} max={tasks.length} />
        {remaining < 21 && <p className={styles.warning}>Short timeline. Start anything due today immediately and check whether outside documents can still arrive on time.</p>}
        <ol>
          {tasks.map(task => <li key={task.id}>
            <label>
              <input type="checkbox" checked={done.includes(task.id)} onChange={e=>setDone(e.target.checked ? [...done,task.id] : done.filter(id=>id!==task.id))} />
              <span>
                <strong>{task.title}</strong>
                <time dateTime={task.day}>{task.day===today?"Today · ":""}{formatISODate(task.day)}</time>
                <small>{task.detail}</small>
              </span>
            </label>
          </li>)}
        </ol>
        <div className={styles.actions}>
          <button className="m-btn m-btn-primary" onClick={save}><CalendarPlus size={17} aria-hidden="true" />Download plan (.ics)</button>
          <button className="m-btn m-btn-ghost" onClick={()=>window.print()}><Printer size={17} aria-hidden="true" />Print checklist</button>
        </div>
        <p className="m-fine" role="status">{message}</p>
      </>}
    </section>
  </div>;
}
