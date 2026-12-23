"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocalDate } from "@/components/merit/useLocalDate";
import { daysUntil, formatISODate, TYPE_LABEL } from "@/lib/merit/listing";
import { verificationState, VERIFICATION_STALE_DAYS } from "@/lib/merit/verification.mjs";
import type { CalendarAward, CalendarSelection } from "@/lib/merit/public-calendar";
import styles from "./calendar.module.css";

const filters = [
  ["all", "All awards"], ["college-program", "College merit"],
  ["scholarship", "Scholarships"], ["competition", "Competitions"],
] as const;
const week = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const calendarMonth = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", timeZone: "UTC" });
const calendarDay = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const monthLabel = (month: string) => calendarMonth.format(Date.parse(`${month}-01`));
const dayLabel = (day: string) => calendarDay.format(Date.parse(day));
const awardCount = (n: number) => `${n} award${n === 1 ? "" : "s"}`;

/** ISO dates are calendar days. Never shift them into the viewer's time zone. */
function calendarWeeks(month: string) {
  const first = new Date(`${month}-01T00:00:00Z`);
  const offset = first.getUTCDay();
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((offset + length) / 7) }, (_, row) => week.map((_, column) => {
    const number = row * 7 + column - offset + 1;
    return number > 0 && number <= length ? `${month}-${String(number).padStart(2, "0")}` : "";
  }));
}

export default function DeadlineCalendar({ awards, initial, todayUTC }: {
  awards: CalendarAward[];
  initial: CalendarSelection;
  todayUTC: string;
}) {
  const today = useLocalDate(todayUTC);
  const [selection, setSelection] = useState(initial);
  const [limit, setLimit] = useState(20);
  const agenda = useRef<HTMLHeadingElement>(null);
  const upcoming = awards.filter((award) => award.day >= today);
  const eligible = upcoming.filter((award) => selection.type === "all" || selection.type === award.type);
  const thisMonth = today.slice(0, 7);
  const months = Array.from(new Set([thisMonth, ...upcoming.map((award) => award.day.slice(0, 7))]));
  const month = months.includes(selection.month) ? selection.month : eligible[0]?.day.slice(0, 7) ?? thisMonth;
  const index = months.indexOf(month);
  const byDay = new Map<string, CalendarAward[]>();
  const totals = new Map<string, number>();
  for (const award of eligible) {
    const key = award.day.slice(0, 7);
    totals.set(key, (totals.get(key) ?? 0) + 1);
    if (month !== key) continue;
    if (!byDay.has(award.day)) byDay.set(award.day, []);
    byDay.get(award.day)!.push(award);
  }
  const selected = byDay.has(selection.day) ? selection.day : "";
  const count = selected ? byDay.get(selected)!.length : totals.get(month) ?? 0;
  const visible = selected ? byDay.get(selected)! : [...byDay.values()].flat();
  const next = months.slice(index + 1).find((key) => totals.has(key));
  const alternative = next ?? eligible[0]?.day.slice(0, 7);

  function change(patch: Partial<CalendarSelection>) {
    const value = { type: selection.type, month, day: "", ...patch };
    const params = new URLSearchParams({ month: value.month });
    if (value.type !== "all") params.set("type", value.type);
    if (value.day) params.set("day", value.day);
    window.history.replaceState(null, "", `?${params}`);
    setSelection(value);
    setLimit(20);
  }

  function chooseDay(day: string) {
    change({ day: selected === day ? "" : day });
    if (window.matchMedia?.("(max-width: 800px)").matches) {
      agenda.current?.focus({ preventScroll: true });
      agenda.current?.scrollIntoView({ block: "start" });
    }
  }

  return (
    <>
      <div className={styles.filters} role="group" aria-label="Filter by award type">
        {filters.map(([type, label]) => (
          <button key={type} type="button" aria-pressed={selection.type === type}
            onClick={() => change({ type })}>{label}</button>
        ))}
      </div>
      <div className={styles.columns}>
        <section className={styles.sidebar} aria-label="Choose a deadline">
          <div className={styles.panel} id="calendar-grid">
            <div className={styles.monthBar}>
              <label className={styles.jump}>
                <span aria-hidden="true">{monthLabel(month)} <ChevronDown size={18} /></span>
                <select aria-label="Choose month" value={month} onChange={(e) => change({ month: e.target.value })}>
                  {months.map((key) => <option key={key} value={key}>{monthLabel(key)} · {awardCount(totals.get(key) ?? 0)}</option>)}
                </select>
              </label>
              <button type="button" aria-label="Previous month" disabled={!index}
                onClick={() => change({ month: months[index - 1] })}><ChevronLeft size={19} /></button>
              <button type="button" aria-label="Next month" disabled={index === months.length - 1}
                onClick={() => change({ month: months[index + 1] })}><ChevronRight size={19} /></button>
            </div>
            <table className={styles.dates} aria-label={`Deadlines for ${monthLabel(month)}`}>
              <thead><tr>{week.map((weekday) => <th scope="col" key={weekday}>{weekday}</th>)}</tr></thead>
              <tbody>
                {calendarWeeks(month).map((dates, row) => (
                  <tr key={row}>
                    {dates.map((day, column) => {
                      const size = byDay.get(day)?.length;
                      const date = Number(day.slice(-2));
                      return (
                        <td key={column} data-past={day < today} data-today={day === today}>
                          {day && (size ? (
                            <button type="button" aria-pressed={selected === day} aria-controls="award-agenda"
                              aria-label={`${dayLabel(day)}, ${awardCount(size)}`} aria-current={day === today ? "date" : undefined}
                              onClick={() => chooseDay(day)}>
                              {date}<span>{size}</span>
                            </button>
                          ) : <span aria-current={day === today ? "date" : undefined}>{date}</span>)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={styles.key}>
              <span><i aria-hidden="true" />Award count</span>
              {month === thisMonth ? <span><i className={styles.ring} aria-hidden="true" />Today</span> :
                <button type="button" onClick={() => change({ month: thisMonth })}>This month</button>}
            </div>
            {next && <button type="button" className={styles.next} onClick={() => change({ month: next })}>
              {monthLabel(next)} <span>{awardCount(totals.get(next)!)}</span><ArrowRight size={17} aria-hidden="true" />
            </button>}
          </div>
          <p className={styles.note}>
            Each award appears once, on its main listed deadline or priority date.
            We flag dates last checked against an official source {VERIFICATION_STALE_DAYS} or more days ago.
            Confirm the exact time, time zone and any earlier steps with the provider.
          </p>
        </section>
        <section id="award-agenda" aria-labelledby="agenda-heading" className={styles.agenda}>
          <div className={styles.summary}>
            <h2 id="agenda-heading" tabIndex={-1} ref={agenda} aria-live="polite" aria-atomic="true">
              {selected ? dayLabel(selected) : monthLabel(month)}
              <span>{awardCount(count)}</span>
            </h2>
            {selected && <button type="button" onClick={() => change({})}>All dates</button>}
          </div>
          {!count && <div className={styles.empty}>
            <h3>No upcoming deadlines here</h3>
            <p>There are no confirmed dates for this selection. Awards without a confirmed date are still in the directory.</p>
            {alternative && <button type="button" className="m-btn m-btn-primary" onClick={() => change({ month: alternative })}>
              See {monthLabel(alternative)}
            </button>}
            <Link className="m-btn m-btn-ghost" href="/scholarships/directory">Browse the directory</Link>
          </div>}
          <ol className={styles.list}>
            {visible.slice(0, limit).map((award, i) => {
              const days = daysUntil(award.day, today);
              return (
                <li key={award.slug}>
                  {visible[i - 1]?.day !== award.day && <div className={styles.dateLine}>
                    <time dateTime={award.day}>{selected ? "Listed deadline" : dayLabel(award.day)}</time>
                    <span>{days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`}</span>
                  </div>}
                  <Link href={`/scholarships/${award.slug}`} className={styles.award} prefetch={false}>
                    <div>
                      <p>{TYPE_LABEL[award.type]}{award.note && <span> · {award.note}</span>}</p>
                      <h3>{award.name}</h3>
                      <span>{award.provider}</span>
                      {verificationState(award.checkedAt, today) === "stale" &&
                        <small className={styles.recheck}>Recheck date · Last checked {formatISODate(award.checkedAt)}</small>}
                    </div>
                    <ChevronRight size={20} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ol>
          {visible.length > limit && <button type="button" className={`m-btn m-btn-ghost ${styles.more}`}
            onClick={() => setLimit(limit + 20)}>Show {Math.min(20, visible.length - limit)} more awards</button>}
          <a className={styles.back} href="#calendar-grid">Back to the calendar</a>
        </section>
      </div>
    </>
  );
}
