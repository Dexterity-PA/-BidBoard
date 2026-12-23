import type { Metadata } from "next";
import Link from "next/link";
import { auth, currentUser } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { isAnalyticsAdmin } from "@/lib/analytics/access";
import {
  MIN_CONTRIBUTORS,
  outcomesReport,
  type OutcomesReport,
} from "@/lib/analytics/outcomes";
import { LISTINGS } from "@/lib/merit/catalog";
import { OUTCOME_PATH } from "@/lib/merit/outcomes";
import base from "../analytics/page.module.css";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Student outcomes | Meritously",
  robots: { index: false, follow: false },
};

const number = (n: number) => n.toLocaleString("en-US");
const dollars = (n: number) => "$" + number(n);
const minutes = (seconds: number) => {
  const abs = Math.abs(seconds);
  if (abs > 0 && abs < 6) return "<0.1 min";
  return (
    (abs / 60).toLocaleString("en-US", { maximumFractionDigits: 1 }) + " min"
  );
};
const difference = (seconds: number) =>
  seconds === 0
    ? "No change"
    : minutes(seconds) + (seconds > 0 ? " less" : " more");

const unavailable = "Too few accounts to show this comparison.";
const sources = {
  timer: "Timer only",
  manual: "Manual only",
  mixed: "Timer and manual",
};
const decisions = {
  submitted: "Awaiting a decision",
  won: "Won",
  lost: "Not selected",
};
const listings = new Map(LISTINGS.map((item) => [item.id, item]));

function Comparison({
  kind,
  report,
}: {
  kind: "logged" | "estimate";
  report: OutcomesReport;
}) {
  const comparison = report.comparisons[kind];
  const previous = kind === "logged";
  const net = comparison ? comparison.baselineSeconds - comparison.seconds : 0;
  return (
    <section className={base.panel}>
      <h3>{previous ? "Previous time log" : "Student estimate"}</h3>
      <p>
        {previous
          ? "Compared with time the student recorded for similar work."
          : "Compared with the student’s prediction before starting."}
      </p>
      {comparison ? (
        <>
          <div className={styles.delta} data-over={net < 0}>
            {difference(net)}
          </div>
          <p>
            Across {number(comparison.applications)} applications from{" "}
            {number(comparison.participants)} accounts
          </p>
          <dl className={styles.rows}>
            <div>
              <dt>{previous ? "Prior" : "Estimated"} average</dt>
              <dd>
                {minutes(comparison.baselineSeconds / comparison.applications)}
              </dd>
            </div>
            <div>
              <dt>Logged average</dt>
              <dd>{minutes(comparison.seconds / comparison.applications)}</dd>
            </div>
            <div>
              <dt>Net per application</dt>
              <dd>{difference(net / comparison.applications)}</dd>
            </div>
          </dl>
        </>
      ) : (
        <p className={base.empty}>{unavailable}</p>
      )}
    </section>
  );
}

function Summary({ report }: { report: OutcomesReport }) {
  const { awarded, statuses, methods, timed, bothTimed } = report;
  return (
    <>
      <dl className={styles.metrics}>
        <div>
          <dt>Participating accounts</dt>
          <dd>{number(report.participants)}</dd>
        </div>
        <div>
          <dt>Application reports</dt>
          <dd>{number(report.applications)}</dd>
        </div>
        <div>
          <dt>Reported wins</dt>
          <dd>{statuses.won ? number(statuses.won.applications) : "—"}</dd>
        </div>
        <div>
          <dt>Disclosed awards in USD</dt>
          <dd>{awarded ? dollars(awarded.dollars) : "—"}</dd>
          {awarded && (
            <small>From {number(awarded.disclosed)} wins with amounts</small>
          )}
        </div>
      </dl>
      <section className={styles.section}>
        <h2>Time spent on applications</h2>
        <p>
          Each comparison pairs the time spent on an application with a
          baseline. Applications that took longer count against time saved.
        </p>
        <div className={base.twoColumns}>
          <Comparison report={report} kind="logged" />
          <Comparison report={report} kind="estimate" />
        </div>
        {timed && (
          <aside className={styles.highlight}>
            <h3>Current application timed</h3>
            <p>
              <strong>
                {difference(timed.baselineSeconds - timed.seconds)}
              </strong>{" "}
              across {number(timed.applications)} applications from{" "}
              {number(timed.participants)} accounts. Students used the timer for
              all current work on these applications. The previous time log
              comparison already includes these results.
            </p>
            {bothTimed && (
              <div className={styles.subset}>
                <h3>Both applications timed</h3>
                <p>
                  Of those applications, {number(bothTimed.applications)} from{" "}
                  {number(bothTimed.participants)} accounts used a previous
                  timer entry. The total difference was{" "}
                  <strong>
                    {difference(bothTimed.baselineSeconds - bothTimed.seconds)}
                  </strong>{" "}
                  (
                  {difference(
                    (bothTimed.baselineSeconds - bothTimed.seconds) /
                      bothTimed.applications,
                  )}{" "}
                  per application).
                </p>
                <p>
                  Students selected a similar application they say they
                  completed without using Meritously’s planner. The earlier
                  timer duration is rounded to whole minutes. These comparisons
                  cannot establish what caused the difference.
                </p>
              </div>
            )}
          </aside>
        )}
      </section>
      <div className={base.twoColumns}>
        <section className={base.panel}>
          <h2>How time was recorded</h2>
          <p>
            Application count and average time for each recording method,
            including logs without a baseline.
          </p>
          <dl className={styles.rows}>
            {(Object.keys(sources) as (keyof typeof sources)[]).map((key) => {
              const value = methods[key];
              return (
                <div key={key}>
                  <dt>{sources[key]}</dt>
                  <dd>
                    {value
                      ? number(value.applications) +
                        " · " +
                        minutes(value.seconds / value.applications)
                      : "—"}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
        <section className={base.panel}>
          <h2>Application outcomes</h2>
          <p>
            Each account can share one current result per scholarship. Multiple
            applications can come from one account.
          </p>
          <dl className={styles.rows}>
            {(Object.keys(decisions) as (keyof typeof decisions)[]).map(
              (key) => {
                const value = statuses[key];
                return (
                  <div key={key}>
                    <dt>{decisions[key]}</dt>
                    <dd>
                      {value
                        ? number(value.applications) +
                          " from " +
                          number(value.participants) +
                          " accounts"
                        : "—"}
                    </dd>
                  </div>
                );
              },
            )}
          </dl>
        </section>
      </div>
      <section className={base.panel}>
        <h2>Scholarships with the most reported wins</h2>
        <p>
          Up to 25 scholarships with at least {MIN_CONTRIBUTORS} distinct
          accounts reporting a win. A popular scholarship may simply have more
          applicants.
        </p>
        {report.awards.length ? (
          <ol className={styles.awards}>
            {report.awards.map(({ id, wins, awarded: confirmed }) => {
              const item = listings.get(id);
              return (
                <li key={id}>
                  <div>
                    {item ? (
                      <>
                        <Link
                          prefetch={false}
                          href={"/scholarships/" + item.slug}
                        >
                          {item.name}
                        </Link>
                        <small>{item.provider}</small>
                      </>
                    ) : (
                      "Former listing " + id
                    )}
                  </div>
                  <div>
                    <strong>{number(wins)} wins</strong>
                    {confirmed && (
                      <small>
                        {dollars(confirmed.dollars)} across{" "}
                        {number(confirmed.disclosed)} disclosed amounts
                      </small>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className={base.empty}>
            No scholarship has enough shared wins to list yet.
          </p>
        )}
      </section>
    </>
  );
}

export default async function OutcomesPage() {
  const { userId } = await auth();
  const ownerEmail = process.env.ANALYTICS_ADMIN_EMAIL;
  if (!userId || !ownerEmail?.trim()) notFound();
  if (!isAnalyticsAdmin(await currentUser(), ownerEmail, userId)) notFound();

  let report;
  try {
    report = await outcomesReport();
  } catch {
    return (
      <main className={base.main}>
        <Link href="/admin/analytics">Audience &amp; growth</Link>
        <h1>Student outcomes</h1>
        <p>Reports are temporarily unavailable. Try again later.</p>
      </main>
    );
  }

  return (
    <main className={base.main}>
      <header className={base.header}>
        <div>
          <Link href="/admin/analytics">← Audience &amp; growth</Link>
          <h1>Student outcomes</h1>
          <p>
            Students choose which results to share. These comparisons cannot
            isolate the effect of Meritously or predict another student’s
            chances of winning.
          </p>
        </div>
        <span className={base.status}>Owner only · All time</span>
      </header>
      {report ? (
        <Summary report={report} />
      ) : (
        <section className={base.panel}>
          <h2>Waiting for enough shared results</h2>
          <p>
            Totals appear when at least {MIN_CONTRIBUTORS} distinct accounts
            have opted in. Private tracking activity stays outside this report.
          </p>
          <p>
            Students can choose an award in the{" "}
            <Link href={OUTCOME_PATH}>time and results log</Link> and use “Share
            this result” after submitting. A later update can record a win, an
            amount or a decision from the provider.
          </p>
        </section>
      )}
      <section className={styles.notes}>
        <h2>Reading these results</h2>
        <p>
          Each group requires at least {MIN_CONTRIBUTORS} distinct accounts. A
          dash means the value is unavailable. To protect small groups, the
          report also withholds some related counts and award amounts.
        </p>
        <p>
          Students report their own outcomes and award amounts. A win without a
          disclosed amount counts as a win. Only amounts students enter count
          toward the dollar total. This report does not verify payments.
        </p>
        <p>
          Time averages weight each application equally. They exclude records
          without logged work. Comparisons also require a baseline. Different
          application requirements, breaks and self-selection can affect the
          results.{" "}
          <Link href={OUTCOME_PATH + "#method"}>
            See the instructions students receive
          </Link>
        </p>
      </section>
    </main>
  );
}
