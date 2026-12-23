import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PGlite } from "@electric-sql/pglite";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  execute: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: { execute: mocks.execute } }));
vi.mock("@clerk/nextjs/server", () => ({
  auth: mocks.auth,
  currentUser: mocks.currentUser,
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

import { OUTCOMES_MIGRATION } from "@/scripts/migrate-outcomes.mjs";
import { outcomesReport } from "@/lib/analytics/outcomes";
import OutcomesPage, { metadata } from "@/app/admin/outcomes/page";

const db = new PGlite();
const owner = {
  id: "verified",
  emailAddresses: [
    { emailAddress: "site@example.test", verification: { status: "verified" } },
  ],
};

beforeAll(async () => {
  await db.exec("CREATE TABLE users (id text PRIMARY KEY)");
  await db.exec(OUTCOMES_MIGRATION);
  await db.exec(
    "INSERT INTO users SELECT 'private_' || generate_series(1, 20)",
  );
}, 30_000);
afterAll(() => db.close());
beforeEach(async () => {
  await db.exec("TRUNCATE scholarship_outcomes");
  vi.stubEnv("ANALYTICS_ADMIN_EMAIL", "site@example.test");
  mocks.auth.mockResolvedValue({ userId: owner.id });
  mocks.currentUser.mockResolvedValue(owner);
  mocks.execute.mockImplementation(async (query: SQL) => {
    const built = new PgDialect().sqlToQuery(query);
    return db.query(built.sql, built.params);
  });
});
afterEach(() => vi.unstubAllEnvs());

type Group = {
  status?: "submitted" | "won" | "lost";
  amount?: number;
  seconds?: number;
  baseline?: number;
  kind?: "estimate" | "logged" | "timed";
  method?: "timer" | "mixed" | "manual";
  start?: number;
};

async function insert(
  id: string,
  count: number,
  {
    status = "submitted",
    amount,
    seconds = 0,
    baseline,
    kind = "estimate",
    method = "manual",
    start = 1,
  }: Group = {},
) {
  await db.query(
    "INSERT INTO scholarship_outcomes (user_id,award_id,status,amount,seconds,baseline_minutes,baseline_kind,method) SELECT 'private_' || n, $1,$2,$3,$4,$5,$6,$7 FROM generate_series($8::int,$9::int) n",
    [
      id,
      status,
      amount ?? null,
      seconds,
      baseline ?? null,
      kind,
      method,
      start,
      start + count - 1,
    ],
  );
}

describe("student outcome reporting", () => {
  it("withholds the entire report until five independent accounts have opted in", async () => {
    expect(await outcomesReport()).toBeNull();
    await insert("O1412", 4, { status: "won", amount: 700 });
    await insert("O1411", 4, { status: "won", amount: 900 });
    expect(await outcomesReport()).toBeNull();
    const html = renderToStaticMarkup(await OutcomesPage());
    expect(html).toContain("Waiting for enough shared results");
    expect(html).not.toMatch(/Zimmerman|Schoo|private_|700|900/);
  });
  it("isolates paired baseline methods, retaining overruns and excluding untimed outcomes", async () => {
    await insert("O1411", 5, {
      kind: "logged",
      baseline: 45,
      seconds: 1800,
      method: "timer",
    });
    await insert("O1412", 1, {
      kind: "logged",
      baseline: 20,
      seconds: 3600,
      method: "timer",
    });
    await insert("O1405", 5, {
      kind: "estimate",
      baseline: 45,
      seconds: 3000,
      method: "mixed",
      status: "won",
    });
    await insert("C011", 5, { seconds: 600, method: "manual", status: "lost" });
    await insert("C012", 5);
    const report = await outcomesReport();
    expect(report).toEqual({
      participants: 5,
      applications: 21,
      statuses: {
        submitted: { applications: 11, participants: 5 },
        won: { applications: 5, participants: 5 },
        lost: { applications: 5, participants: 5 },
      },
      methods: {
        timer: { applications: 6, participants: 5, seconds: 12600 },
        mixed: { applications: 5, participants: 5, seconds: 15000 },
        manual: { applications: 5, participants: 5, seconds: 3000 },
      },
      comparisons: {
        logged: {
          applications: 6,
          participants: 5,
          seconds: 12600,
          baselineSeconds: 14700,
        },
        estimate: {
          applications: 5,
          participants: 5,
          seconds: 15000,
          baselineSeconds: 13500,
        },
      },
      timed: {
        applications: 6,
        participants: 5,
        seconds: 12600,
        baselineSeconds: 14700,
      },
      bothTimed: null,
      awarded: null,
      awards: [{ id: "O1405", wins: 5, awarded: null }],
    });
    const html = renderToStaticMarkup(await OutcomesPage());
    expect(html).toContain("35 min less");
    expect(html).toContain("25 min more");
    expect(html).toContain("5.8 min less");
    expect(html).not.toContain("private_");
  });
  it("keeps a paired timer comparison separate and protects small remainders", async () => {
    const pair = { kind: "logged" as const, baseline: 40, seconds: 60 * 35 };
    await insert("O1411", 5, { ...pair, method: "timer" });
    const timed = (await outcomesReport())?.timed;
    expect(timed).toMatchObject({
      applications: 5,
      participants: 5,
      seconds: 10500,
      baselineSeconds: 12000,
    });
    await insert("O1412", 4, { ...pair, method: "manual" });
    expect((await outcomesReport())?.timed).toBeNull();
    await insert("O1412", 1, { ...pair, method: "manual", start: 5 });
    expect((await outcomesReport())?.timed).toEqual(timed);
    await insert("C011", 1, { method: "timer", seconds: 30 });
    expect((await outcomesReport())?.timed).toBeNull();
  });

  it("groups timer baselines with prior logs once and isolates the subset timed on both sides", async () => {
    await insert("O1411", 5, {
      method: "timer",
      kind: "timed",
      seconds: 3661,
      baseline: 60,
    });
    await insert("O1412", 5, {
      method: "manual",
      kind: "timed",
      seconds: 1200,
      baseline: 20,
    });
    await insert("C010", 5, {
      method: "timer",
      kind: "logged",
      seconds: 1800,
      baseline: 30,
    });
    await insert("C011", 5, {
      method: "timer",
      kind: "estimate",
      seconds: 1200,
      baseline: 45,
    });
    const report = await outcomesReport();
    expect(report?.comparisons).toEqual({
      logged: {
        applications: 15,
        participants: 5,
        seconds: 33305,
        baselineSeconds: 33000,
      },
      estimate: {
        applications: 5,
        participants: 5,
        seconds: 6000,
        baselineSeconds: 13500,
      },
    });
    expect(report?.timed).toEqual({
      applications: 10,
      participants: 5,
      seconds: 27305,
      baselineSeconds: 27000,
    });
    expect(report?.bothTimed).toEqual({
      applications: 5,
      participants: 5,
      seconds: 18305,
      baselineSeconds: 18000,
    });
    const html = renderToStaticMarkup(await OutcomesPage());
    expect(html).toContain("Both applications timed");
    expect(html).toContain("5.1 min more");
    expect(html).toContain("rounded to whole minutes");
    expect(html).toContain("without using Meritously’s planner");
    expect(html).toContain("cannot establish what caused");
  });

  it("withholds dual timers for sparse contributors or sparse parent groups", async () => {
    const timed = {
      method: "timer" as const,
      kind: "timed" as const,
      seconds: 500,
      baseline: 20,
    };
    await insert("C010", 5, { ...timed, kind: "logged" });
    await insert("C011", 4, timed);
    await insert("C012", 4, timed);
    expect((await outcomesReport())?.timed?.applications).toBe(13);
    expect((await outcomesReport())?.bothTimed).toBeNull();
    await insert("C011", 1, { ...timed, start: 5 });
    expect((await outcomesReport())?.bothTimed?.applications).toBe(9);
    await insert("C013", 1, { ...timed, method: "mixed" });
    expect(await outcomesReport()).toMatchObject({
      timed: null,
      bothTimed: null,
    });
    expect(renderToStaticMarkup(await OutcomesPage())).not.toContain(
      "Both applications timed",
    );
  });

  it("shows the dual timer group only when subtraction cannot isolate a small remainder", async () => {
    const timed = {
      method: "timer" as const,
      kind: "timed" as const,
      seconds: 500,
      baseline: 20,
    };
    await insert("O1411", 5, timed);
    const report = await outcomesReport();
    expect(report?.bothTimed?.participants).toBe(5);
    expect(report?.bothTimed).toEqual(report?.timed);
    await insert("O1412", 4, { ...timed, kind: "logged" });
    expect((await outcomesReport())?.bothTimed).toBeNull();
    await insert("O1412", 1, { ...timed, kind: "logged", start: 5 });
    expect((await outcomesReport())?.bothTimed).toEqual(report?.bothTimed);
  });

  it("ranks qualifying scholarships by actual reports, with links, and never infers a payout", async () => {
    await insert("O1411", 5, { status: "won", amount: 500 });
    await insert("O1412", 6, { status: "won", amount: 300 });
    await insert("O1412", 1, { status: "won", start: 7 });
    const report = await outcomesReport();
    expect(report?.awarded).toEqual({ disclosed: 11, dollars: 4300 });
    expect(report?.awards).toEqual([
      { id: "O1412", wins: 7, awarded: { disclosed: 6, dollars: 1800 } },
      { id: "O1411", wins: 5, awarded: { disclosed: 5, dollars: 2500 } },
    ]);
    const html = renderToStaticMarkup(await OutcomesPage());
    expect(html).toContain('href="/scholarships/o1412-');
    expect(html).toContain("Richard G. Zimmerman");
    expect(html).toContain("$4,300");
    expect(html).not.toContain("$5,000");
    await db.exec(
      "UPDATE scholarship_outcomes SET status='lost', amount=NULL WHERE award_id='O1412' AND user_id IN ('private_1','private_2','private_3')",
    );
    const refreshed = await outcomesReport();
    expect(refreshed?.awards).toEqual([
      { id: "O1411", wins: 5, awarded: null },
    ]);
    expect(refreshed?.awarded).toEqual({ disclosed: 8, dollars: 3400 });
    expect(JSON.stringify(refreshed)).not.toContain("O1412");
    expect(renderToStaticMarkup(await OutcomesPage())).not.toContain(
      "Zimmerman",
    );
  });
  it("suppresses sparse statuses, methods, comparisons and amounts even when other rows qualify", async () => {
    await insert("O1411", 5, { status: "won" });
    await insert("C011", 5);
    await insert("C012", 1, { status: "lost" });
    await insert("O1412", 4, {
      status: "won",
      amount: 2302,
      kind: "logged",
      method: "timer",
      baseline: 45,
      seconds: 333,
    });
    await insert("O1413", 4, {
      status: "won",
      amount: 2001,
      kind: "logged",
      method: "timer",
      baseline: 45,
      seconds: 777,
    });
    const report = await outcomesReport();
    expect(report?.participants).toBe(5);
    expect(report?.awards).toEqual([{ id: "O1411", wins: 5, awarded: null }]);
    expect(report?.awarded).toBeNull();
    expect(report?.methods).toEqual({});
    expect(report?.comparisons).toEqual({});
    expect(report?.statuses).toEqual({
      won: { applications: 13, participants: 5 },
    });
    expect(JSON.stringify(report)).not.toMatch(
      /private_|O1412|O1413|2302|2001|333|777/,
    );
  });
  it("applies the distinct winner threshold independently to each award and amount group", async () => {
    await insert("O1412", 4, { status: "won", amount: 500 });
    await insert("O1412", 5, { status: "lost", start: 5 });
    await insert("O1411", 5, { status: "won" });
    expect((await outcomesReport())?.awards).toEqual([
      { id: "O1411", wins: 5, awarded: null },
    ]);
    await db.exec(
      "UPDATE scholarship_outcomes SET status='won' WHERE award_id='O1412' AND user_id='private_5'",
    );
    expect((await outcomesReport())?.awards).toEqual([
      { id: "O1411", wins: 5, awarded: null },
      { id: "O1412", wins: 5, awarded: null },
    ]);
    await db.exec("DELETE FROM scholarship_outcomes WHERE user_id='private_1'");
    expect((await outcomesReport())?.awards).toEqual([]);
  });
});

describe("owner access", () => {
  it("blocks anonymous and unconfigured users before querying data", async () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
    mocks.auth.mockResolvedValueOnce({ userId: null });
    await expect(OutcomesPage()).rejects.toThrow("NOT_FOUND");
    vi.stubEnv("ANALYTICS_ADMIN_EMAIL", " ");
    await expect(OutcomesPage()).rejects.toThrow("NOT_FOUND");
    expect(mocks.currentUser).not.toHaveBeenCalled();
    expect(mocks.execute).not.toHaveBeenCalled();
  });
  it.each([
    null,
    { ...owner, id: "wrong-id" },
    {
      ...owner,
      emailAddresses: [
        {
          emailAddress: "unrelated@example.test",
          verification: { status: "verified" },
        },
      ],
    },
    {
      ...owner,
      emailAddresses: [
        {
          emailAddress: "site@example.test",
          verification: { status: "unverified" },
        },
      ],
    },
  ])("denies other and unverified accounts", async (profile) => {
    mocks.currentUser.mockResolvedValue(profile);
    await expect(OutcomesPage()).rejects.toThrow("NOT_FOUND");
    expect(mocks.execute).not.toHaveBeenCalled();
  });
  it("keeps database exceptions private and separate from an empty report", async () => {
    mocks.execute.mockRejectedValueOnce(new Error("private database error"));
    const html = renderToStaticMarkup(await OutcomesPage());
    expect(html).toContain("temporarily unavailable");
    expect(html).not.toMatch(/private database error|Waiting for enough/);
  });
});
