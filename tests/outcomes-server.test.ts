import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { OUTCOMES_MIGRATION } from "@/scripts/migrate-outcomes.mjs";
import type { Outcome } from "@/lib/merit/outcomes";
import { LISTINGS } from "@/lib/merit/catalog";
import { isIndividual } from "@/lib/merit/priority-path";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), ensure: vi.fn() }));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }));
vi.mock("@/lib/ensure-user", () => ({ ensureUserRow: mocks.ensure }));
vi.mock("@/db", async () => {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  return { db: drizzle(new PGlite()) };
});

import { db } from "@/db";
import { getSharedOutcomes, removeSharedOutcome, shareOutcome } from "@/app/actions/outcomes";

const database = db.$client as unknown as PGlite;
const entry: Outcome = {
  id: "O1412", baselineMinutes: 120, baselineKind: "logged", seconds: 4800,
  method: "timer", status: "submitted", amount: null,
};
function signIn(userId: string | null) {
  mocks.auth.mockResolvedValue({ userId });
}

beforeAll(async () => {
  await database.exec("CREATE TABLE users (id text PRIMARY KEY)");
  await database.exec(OUTCOMES_MIGRATION);
}, 30_000);
beforeEach(async () => {
  await database.exec("TRUNCATE users CASCADE; INSERT INTO users VALUES ('a'), ('b')");
  signIn("a");
  mocks.ensure.mockResolvedValue(undefined);
});
afterAll(() => database.close());

describe("Opt-in scholarship reporting", () => {
  it("requires a signed-in owner to read, contribute or withdraw", async () => {
    await shareOutcome(entry);
    signIn(null);
    await expect(getSharedOutcomes()).rejects.toThrow("Unauthorized");
    await expect(shareOutcome(entry)).rejects.toThrow("Unauthorized");
    await expect(removeSharedOutcome(entry.id)).rejects.toThrow("Unauthorized");
    expect(mocks.ensure).toHaveBeenCalledExactlyOnceWith("a");
    signIn("a");
    expect(await getSharedOutcomes()).toEqual([entry]);
  });

  it("does not seed any results, then upserts only one report per owner and award", async () => {
    expect(await getSharedOutcomes()).toEqual([]);
    await shareOutcome(entry);
    await shareOutcome(entry);
    const win: Outcome = { ...entry, status: "won", amount: 4100 };
    await shareOutcome(win);
    signIn("b");
    expect(await getSharedOutcomes()).toEqual([]);
    await shareOutcome({ ...entry, status: "lost" });
    expect(await getSharedOutcomes()).toEqual([{ ...entry, status: "lost" }]);
    signIn("a");
    expect(await getSharedOutcomes()).toEqual([win]);
    await shareOutcome(entry);
    expect(await getSharedOutcomes()).toEqual([entry]);
    await removeSharedOutcome(entry.id);
    await removeSharedOutcome(entry.id);
    expect(await getSharedOutcomes()).toEqual([]);
    signIn("b");
    expect(await getSharedOutcomes()).toEqual([{ ...entry, status: "lost" }]);
  });

  it("can record a win without claiming an amount or time", async () => {
    const win: Outcome = { ...entry, status: "won", seconds: 0, baselineMinutes: null };
    await shareOutcome(win);
    expect(await getSharedOutcomes()).toEqual([win]);
  });

  it("preserves a previous stopwatch baseline separately from a manually logged comparison", async () => {
    const timed: Outcome = { ...entry, baselineKind: "timed" };
    await shareOutcome(timed);
    expect(await getSharedOutcomes()).toEqual([timed]);
    await shareOutcome(entry);
    expect(await getSharedOutcomes()).toEqual([entry]);
  });

  it("ignores any identity, tracking data or timestamps supplied by the caller", async () => {
    await shareOutcome({
      ...entry, userId: "b", awardId: "O1411", notes: "Private", createdAt: "2010-01-01",
    } as Outcome);
    expect(await getSharedOutcomes()).toEqual([entry]);
    expect(mocks.ensure).toHaveBeenCalledExactlyOnceWith("a");
    signIn("b");
    expect(await getSharedOutcomes()).toEqual([]);
  });

  it("rejects invalid, non-individual or unfinished reports before creating an account row", async () => {
    const directory = LISTINGS.find((row) => !isIndividual(row))!;
    for (const raw of [
      null, { ...entry, id: "O99999999" }, { ...entry, id: directory.id },
      { ...entry, status: "in_progress" }, { ...entry, status: "skipped" },
      { ...entry, seconds: -1 }, { ...entry, seconds: 0 }, { ...entry, seconds: 60.5 },
      { ...entry, method: "guess" }, { ...entry, baselineMinutes: 6001 },
      { ...entry, amount: 25 }, { ...entry, status: "won", amount: 1000001 },
    ]) {
      await expect(shareOutcome(raw as Outcome)).rejects.toThrow("Invalid outcome");
    }
    expect(mocks.ensure).not.toHaveBeenCalled();
    expect(await getSharedOutcomes()).toEqual([]);
  });

  it("supports withdrawal of retired awards without allowing new reports for them", async () => {
    const removed = "O99999999";
    await database.query(`INSERT INTO scholarship_outcomes
      (user_id, award_id, baseline_kind, seconds, method, status)
      VALUES ('a', $1, 'estimate', 0, 'manual', 'submitted')`, [removed]);
    expect((await getSharedOutcomes()).map((row) => row.id)).toEqual([removed]);
    await expect(removeSharedOutcome("")).rejects.toThrow("Invalid award");
    await removeSharedOutcome(removed);
    expect(await getSharedOutcomes()).toEqual([]);
  });

  it("redacts database or account failures and never logs the student record", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.ensure.mockRejectedValueOnce(new Error("private account details"));
    await expect(shareOutcome(entry)).rejects.toThrow(/^Shared results are temporarily unavailable\.$/);
    expect(log).not.toHaveBeenCalled();
    expect(await getSharedOutcomes()).toEqual([]);
  });

  it("survives a migration rerun and is deleted with its account only", async () => {
    await shareOutcome(entry);
    signIn("b");
    await shareOutcome(entry);
    await database.exec(OUTCOMES_MIGRATION);
    await database.exec("DELETE FROM users WHERE id = 'a'");
    expect(await getSharedOutcomes()).toEqual([entry]);
    signIn("a");
    expect(await getSharedOutcomes()).toEqual([]);
  });

  it("enforces status, time, baseline, award amount and owner constraints in PostgreSQL", async () => {
    await shareOutcome(entry);
    for (const clause of [
      "status = 'skipped'", "amount = 10", "seconds = 360001", "seconds = 0",
      "method = 'auto'", "baseline_minutes = 0", "baseline_kind = 'guess'",
      "award_id = ''", "user_id = 'unknown'",
    ]) {
      await expect(database.exec("UPDATE scholarship_outcomes SET " + clause)).rejects.toThrow();
    }
    expect(await getSharedOutcomes()).toEqual([entry]);
  });

  it("will not accept an older table missing account deletion safeguards", async () => {
    await expect(database.transaction(async (tx) => {
      await tx.exec("ALTER TABLE scholarship_outcomes DROP CONSTRAINT scholarship_outcomes_user_id_fkey");
      await tx.exec(OUTCOMES_MIGRATION);
    })).rejects.toThrow("Outcome ownership mismatch");
  });
});
