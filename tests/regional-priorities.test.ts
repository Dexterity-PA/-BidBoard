import { expect, it } from "vitest";
import { browseListings } from "@/lib/merit/browse-data";
import { DEFAULTS, evaluate, priorities, sessionPlan } from "@/lib/merit/priorities";
import { restorePlan } from "@/lib/merit/priority-session";
import { priorityPath } from "@/lib/merit/priority-path";
import { emptyOutcome } from "@/lib/merit/outcomes";
import { formByAward } from "@/lib/merit/shared-forms";
import { mentionsPlace } from "@/lib/merit/local-interest";
import { estimateEffort } from "@/lib/merit/effort";
import { rewardSignal } from "@/lib/merit/priority-value";
import { maxDollarsFromValue } from "@/lib/merit/award-value.mjs";

const today = "2026-12-25";
const rows = new Map(browseListings.map(row => [row.id, row]));
const award = (id: string) => rows.get(id)!;

it("uses a locally stored phrase for discovery without inferring eligibility", () => {
  const place = "Greenfield Central";
  const p = { ...DEFAULTS, place };
  const local = award("O3300");
  const elsewhere = { ...local, id: "T1", eligibility: "Graduating Yorktown students." };
  expect(mentionsPlace(elsewhere.eligibility, "York")).toBe(false);
  expect(mentionsPlace("D’Arcy High School", "d'arcy")).toBe(true);
  expect(mentionsPlace("Any high school", "High School")).toBe(false);
  const ranked = priorities([elsewhere,local], p, today);
  expect(ranked.start[0]).toMatchObject({ namedPlace:true, row:{id:local.id},confirmed:false });
  expect(sessionPlan(ranked, 60).blocks[0].kind).toBe("review");
  const outOfState = evaluate({ ...local, tags:["state:IN"] }, { ...p,profile:{...p.profile,state:"AZ"} }, today);
  expect(outOfState).toMatchObject({lane:"later",namedPlace:false});
  const restored = restorePlan(JSON.stringify({p}), "", new Set([local.id]), today, "test");
  expect(restored.p.place).toBe(place);
  expect(priorityPath([local.id])).not.toContain("Greenfield");
});

it("checks a previously submitted single application without treating the other award as submitted", () => {
  const p = { ...DEFAULTS, useHistory:true };
  const log = { O2600:{...emptyOutcome("O2600"), status:"submitted" as const} };
  const row = award("O2601");
  expect(evaluate(row, DEFAULTS, today, log).lane).toBe("start");
  expect(evaluate(row, p, today, log)).toMatchObject({lane:"check", checkSubmission:true});
  expect(evaluate(row, {...p,confirmed:[row.id]}, today, log).confirmed).toBe(true);
  expect(evaluate({...row,deadlineDate:null}, {...p,confirmed:[row.id]}, today, log).lane).toBe("check");
  expect(evaluate(row, p, today, {O2600:emptyOutcome("O2600")}).lane).toBe("start");
  expect(evaluate(award("O2651"),p,today,{O2650:{...emptyOutcome("O2650"),status:"won"}}).lane).toBe("start");
  expect(formByAward.get("O4650")).not.toBe(formByAward.get("O4714"));
  expect(formByAward.get("O3900")).not.toBe(formByAward.get("O3946"));
});

it("keeps standing policies, example amounts and conditional tasks out of estimates", () => {
  expect(evaluate(award("O2900"), DEFAULTS, today).lane).toBe("check");
  expect(rewardSignal(award("O3450"),true).band).toBe(0);
  expect(maxDollarsFromValue(award("O3450").value)).toBe(0);
  expect(maxDollarsFromValue(award("O4800").value)).toBe(0);
  expect(rewardSignal(award("O4800"),true).label).toBe("From $1,000");
  const labels = (id:string) => estimateEffort(award(id)).tasks.map(t=>t.label).join(" ");
  expect(labels("O3767")).not.toMatch(/upload transcripts/i);
  expect(labels("O4350")).not.toMatch(/upload transcripts|coordinate recommendations/i);
  expect(estimateEffort(award("O4350")).warnings.join(" ")).toMatch(/conditional/);
  expect(labels("O3300")).toMatch(/application response/i);
});
