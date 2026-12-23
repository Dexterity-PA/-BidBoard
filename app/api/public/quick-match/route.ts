import { PRIORITY_PATH } from "@/lib/merit/priority-path";

// The former preview assigned example payouts based on GPA alone. Ignore any
// stale clients' request bodies and point them at the evidence-based tool.
export function POST() {
  return Response.json({ error: "Quick match has moved. Compare applications in the priority planner.", path: PRIORITY_PATH }, { status: 410 });
}
