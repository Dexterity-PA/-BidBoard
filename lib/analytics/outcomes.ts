import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export const MIN_CONTRIBUTORS = 5;

type ReportGroup = {
  applications: number;
  participants: number;
};

type Timing = ReportGroup & { seconds: number };
type Comparison = Timing & { baselineSeconds: number };

type Dollars = {
  disclosed: number;
  dollars: number;
};

export type OutcomesReport = ReportGroup & {
  statuses: Partial<Record<"submitted" | "lost" | "won", ReportGroup>>;
  methods: Partial<Record<"timer" | "manual" | "mixed", Timing>>;
  comparisons: Partial<Record<"logged" | "estimate", Comparison>>;
  timed: Comparison | null;
  bothTimed: Comparison | null;
  awarded: Dollars | null;
  awards: { id: string; wins: number; awarded: Dollars | null }[];
};

// Fixed, all-time snapshot. Suppress inside PostgreSQL, before any student-level
// fields could leave the database. The table has one row per account and award.
// No date, profile or award filters that could isolate a particular student.
export function outcomesReportQuery() {
  return sql`
    WITH policy AS (SELECT ${MIN_CONTRIBUTORS}::int AS minimum),
    reports AS (
      SELECT user_id, award_id, status, amount, seconds, method, baseline_kind, baseline_minutes
      FROM scholarship_outcomes
      WHERE status IN ('submitted', 'won', 'lost')
    ),
    counts AS (
      SELECT count(*) AS applications, count(DISTINCT user_id) AS participants
      FROM reports
      HAVING count(DISTINCT user_id) >= (SELECT minimum FROM policy)
    ),
    status_counts AS (
      SELECT status, count(*) AS applications, count(DISTINCT user_id) AS participants
      FROM reports GROUP BY status
    ),
    visible_statuses AS (
      SELECT status, applications, participants
      FROM status_counts WHERE participants >= (SELECT minimum FROM policy)
      ORDER BY CASE status WHEN 'won' THEN 1 WHEN 'submitted' THEN 2 ELSE 3 END
      -- Withhold a second cell when a single small group could be recovered
      -- by subtracting the other two counts from the overall report count.
      LIMIT CASE WHEN (SELECT count(*) FROM status_counts) = 3
        AND (SELECT count(*) FROM status_counts WHERE participants < (SELECT minimum FROM policy)) = 1
        THEN 1 ELSE 3 END
    ),
    methods AS (
      SELECT method, count(*) AS applications, count(DISTINCT user_id) AS participants, sum(seconds) AS seconds
      FROM reports WHERE seconds > 0
      GROUP BY method HAVING count(DISTINCT user_id) >= (SELECT minimum FROM policy)
    ),
    pairs AS (
      SELECT user_id, method, seconds, baseline_kind, baseline_minutes::bigint * 60 AS prior_seconds,
        CASE WHEN baseline_kind = 'timed' THEN 'logged' ELSE baseline_kind END AS category
      FROM reports WHERE seconds > 0 AND baseline_minutes > 0
    ),
    comparisons AS (
      SELECT category, count(*) AS applications, count(DISTINCT user_id) AS participants,
        sum(seconds) AS seconds, sum(prior_seconds) AS "baselineSeconds"
      FROM pairs GROUP BY category HAVING count(DISTINCT user_id) >= (SELECT minimum FROM policy)
    ),
    timer_pairs AS (
      SELECT * FROM pairs WHERE category = 'logged' AND method = 'timer'
    ),
    -- This subset is already included in previous-log comparisons. Suppress
    -- it when subtracting it would isolate a small remainder in either group.
    timed AS (
      SELECT count(*) AS applications, count(DISTINCT user_id) AS participants,
        sum(seconds) AS seconds, sum(prior_seconds) AS "baselineSeconds"
      FROM timer_pairs
      HAVING count(DISTINCT user_id) >= (SELECT minimum FROM policy)
        AND (SELECT count(DISTINCT user_id) FROM pairs WHERE category = 'logged' AND method <> 'timer')
          NOT BETWEEN 1 AND (SELECT minimum - 1 FROM policy)
        AND (SELECT count(DISTINCT user_id) FROM reports WHERE seconds > 0 AND method = 'timer'
          AND (baseline_minutes IS NULL OR baseline_kind = 'estimate'))
          NOT BETWEEN 1 AND (SELECT minimum - 1 FROM policy)
    ),
    -- Only the selected earlier timer log + the current timer qualify here.
    -- Require the parent group to be safe, and protect the remaining pairs.
    both_timed AS (
      SELECT count(*) AS applications, count(DISTINCT user_id) AS participants,
        sum(seconds) AS seconds, sum(prior_seconds) AS "baselineSeconds"
      FROM timer_pairs WHERE baseline_kind = 'timed'
      HAVING EXISTS (SELECT 1 FROM timed)
        AND count(DISTINCT user_id) >= (SELECT minimum FROM policy)
        AND (SELECT count(DISTINCT user_id) FROM timer_pairs WHERE baseline_kind = 'logged')
          NOT BETWEEN 1 AND (SELECT minimum - 1 FROM policy)
    ),
    wins AS (
      SELECT award_id, count(DISTINCT user_id) AS winners,
        count(DISTINCT user_id) FILTER (WHERE amount > 0) AS contributors,
        sum(amount) FILTER (WHERE amount > 0) AS dollars
      FROM reports WHERE status = 'won'
      GROUP BY award_id
    ),
    disclosed AS (
      SELECT count(*) AS disclosed, sum(amount) AS dollars
      FROM reports WHERE status = 'won' AND amount > 0
      HAVING count(DISTINCT user_id) >= (SELECT minimum FROM policy)
    ),
    award_rows AS (
      SELECT award_id AS id, winners AS wins,
        CASE WHEN contributors >= minimum
          -- Never allow subtraction from the portfolio total to expose a
          -- sparse amount. If any award is sparse, keep only the overall sum.
          AND NOT EXISTS (SELECT 1 FROM wins w WHERE w.contributors BETWEEN 1 AND minimum - 1)
          THEN json_build_object('disclosed', contributors, 'dollars', dollars) END AS awarded
      FROM wins CROSS JOIN policy
      WHERE winners >= minimum
      ORDER BY winners DESC, award_id LIMIT 25
    )
    SELECT json_build_object(
      'applications', applications, 'participants', participants,
      'statuses', coalesce((SELECT json_object_agg(status, to_jsonb(s) - 'status') FROM visible_statuses s), '{}'::json),
      'methods', coalesce((SELECT json_object_agg(method, to_jsonb(m) - 'method') FROM methods m), '{}'::json),
      'comparisons', coalesce((SELECT json_object_agg(category, to_jsonb(c) - 'category') FROM comparisons c), '{}'::json),
      'timed', (SELECT row_to_json(t) FROM timed t),
      'bothTimed', (SELECT row_to_json(t) FROM both_timed t),
      'awarded', (SELECT row_to_json(d) FROM disclosed d),
      'awards', coalesce((SELECT json_agg(a ORDER BY wins DESC, id) FROM award_rows a), '[]'::json)
    ) AS report FROM counts
  `;
}

export async function outcomesReport(): Promise<OutcomesReport | null> {
  const result = await db.execute(outcomesReportQuery());
  return (result.rows[0]?.report as OutcomesReport | undefined) ?? null;
}
