"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { scholarshipOutcomes as outcomes } from "@/db/schema";
import { ensureUserRow } from "@/lib/ensure-user";
import { LISTINGS } from "@/lib/merit/catalog";
import { parseOutcome, validId, type Outcome } from "@/lib/merit/outcomes";
import { isIndividual } from "@/lib/merit/priority-path";

const individualAwards = new Set(LISTINGS.filter(isIndividual).map((item) => item.id));

async function owner() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

// Driver errors can include query parameters. Never forward them to clients
// or log a student's identity, results or time records.
async function withStorage<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch {
    throw new Error("Shared results are temporarily unavailable.");
  }
}

export async function getSharedOutcomes(): Promise<Outcome[]> {
  const userId = await owner();
  // Return older reports too, so they can be withdrawn after an award retires.
  return withStorage(async () => db.select({
    id: outcomes.awardId,
    baselineMinutes: outcomes.baselineMinutes,
    baselineKind: outcomes.baselineKind,
    seconds: outcomes.seconds,
    method: outcomes.method,
    status: outcomes.status,
    amount: outcomes.amount,
  }).from(outcomes).where(eq(outcomes.userId, userId)).orderBy(outcomes.awardId));
}

export async function shareOutcome(value: Outcome): Promise<void> {
  const userId = await owner();
  const item = parseOutcome(value);
  if (!item || !individualAwards.has(item.id) ||
      (item.status !== "submitted" && item.status !== "won" && item.status !== "lost")) {
    throw new Error("Invalid outcome report");
  }

  // Only allow explicit fields. The client cannot supply the owner, timestamps
  // or private tracker/profile details, even through a direct action call.
  const { baselineMinutes, baselineKind, seconds, method, status, amount } = item;
  const fields = { baselineMinutes, baselineKind, seconds, method, status, amount };
  await withStorage(async () => {
    await ensureUserRow(userId);
    await db.insert(outcomes)
      .values({ userId, awardId: item.id, ...fields })
      .onConflictDoUpdate({
        target: [outcomes.userId, outcomes.awardId],
        set: { ...fields, updatedAt: sql`now()` },
      });
  });
}

export async function removeSharedOutcome(id: string): Promise<void> {
  const userId = await owner();
  if (!validId(id)) throw new Error("Invalid award");
  await withStorage(async () => {
    await db.delete(outcomes).where(and(eq(outcomes.userId, userId), eq(outcomes.awardId, id)));
  });
}
