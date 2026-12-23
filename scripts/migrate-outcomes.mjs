import { pathToFileURL } from "node:url";
import postgres from "postgres";

// Shared by the production build and the in-memory PostgreSQL tests.
// Never populate this table from private application or tracker records.
export const OUTCOMES_MIGRATION = `
CREATE TABLE IF NOT EXISTS public.scholarship_outcomes (
  user_id text NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  award_id text NOT NULL,
  baseline_minutes integer,
  baseline_kind text NOT NULL,
  seconds integer NOT NULL,
  method text NOT NULL,
  status text NOT NULL,
  amount integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, award_id),
  CONSTRAINT outcome_award CHECK (award_id ~ '^[A-Z][0-9]{1,9}[A-Z]?$'),
  CONSTRAINT outcome_seconds CHECK (seconds BETWEEN 0 AND 360000),
  CONSTRAINT outcome_baseline CHECK (baseline_minutes IS NULL OR (seconds > 0 AND baseline_minutes BETWEEN 1 AND 6000)),
  CONSTRAINT outcome_kind CHECK (baseline_kind IN ('estimate', 'logged', 'timed')),
  CONSTRAINT outcome_method CHECK (method IN ('timer', 'manual', 'mixed')),
  CONSTRAINT outcome_status CHECK (status IN ('submitted', 'won', 'lost')),
  CONSTRAINT outcome_amount CHECK (amount IS NULL OR (status = 'won' AND amount BETWEEN 1 AND 1000000))
);

-- Fail closed on a preexisting incompatible table, especially if it would
-- leave behind reports when the owner deletes their account.
DO $verify$
DECLARE
  outcomes regclass := 'public.scholarship_outcomes'::regclass;
  owner_key smallint := (SELECT attnum FROM pg_attribute WHERE attrelid = outcomes AND attname = 'user_id');
  award_key smallint := (SELECT attnum FROM pg_attribute WHERE attrelid = outcomes AND attname = 'award_id');
BEGIN
  IF EXISTS (
    SELECT * FROM (VALUES
      ('user_id', 'text', 'NO'), ('award_id', 'text', 'NO'), ('baseline_minutes', 'integer', 'YES'),
      ('baseline_kind', 'text', 'NO'), ('seconds', 'integer', 'NO'), ('method', 'text', 'NO'),
      ('status', 'text', 'NO'), ('amount', 'integer', 'YES'),
      ('created_at', 'timestamp with time zone', 'NO'), ('updated_at', 'timestamp with time zone', 'NO')
    ) AS expected
    EXCEPT SELECT column_name::text, data_type::text, is_nullable::text FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'scholarship_outcomes'
  ) THEN RAISE EXCEPTION 'Outcome columns mismatch'; END IF;
  IF NOT EXISTS (
    SELECT FROM pg_constraint WHERE conrelid = outcomes AND contype = 'p' AND convalidated AND NOT condeferrable
      AND conkey = ARRAY[owner_key, award_key]
  ) THEN RAISE EXCEPTION 'Outcome key mismatch'; END IF;
  IF NOT EXISTS (
    SELECT FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.confrelid AND a.attname = 'id'
    WHERE c.conrelid = outcomes AND c.contype = 'f' AND c.convalidated AND c.confdeltype = 'c'
      AND c.confrelid = 'public.users'::regclass AND c.conkey = ARRAY[owner_key] AND c.confkey = ARRAY[a.attnum]
  ) THEN RAISE EXCEPTION 'Outcome ownership mismatch'; END IF;
  IF (SELECT count(*) FROM pg_constraint WHERE conrelid = outcomes AND contype = 'c' AND convalidated
       AND conname IN ('outcome_award', 'outcome_seconds', 'outcome_baseline', 'outcome_kind',
                       'outcome_method', 'outcome_status', 'outcome_amount')) <> 7
  THEN RAISE EXCEPTION 'Outcome constraints mismatch'; END IF;
END $verify$;
`;

async function main() {
  if (process.env.VERCEL_ENV !== "production") {
    console.log("[outcomes migration] Skipped outside Vercel production.");
    return;
  }
  let connection;
  try {
    if (!process.env.DATABASE_URL) throw new Error("Missing database configuration");
    connection = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 20, idle_timeout: 5, onnotice: () => {} });
    await connection.begin(async (tx) => {
      await tx`SET LOCAL search_path TO public`;
      await tx`SET LOCAL lock_timeout = '30s'`;
      await tx`SET LOCAL statement_timeout = '90s'`;
      await tx`SELECT pg_advisory_xact_lock(hashtext('meritously'), hashtext('outcomes-2026-12-23'))`;
      await tx.unsafe(OUTCOMES_MIGRATION);
    });
    console.log("[outcomes migration] Production schema applied and verified.");
  } catch {
    console.error("[outcomes migration] Failed. Check database configuration and schema compatibility.");
    process.exitCode = 1;
  } finally {
    if (connection) await connection.end({ timeout: 5 }).catch(() => { process.exitCode = 1; });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
