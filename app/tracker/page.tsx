import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getApplications } from "@/app/actions/tracker";
import TrackerView, { type TrackedAward } from "@/components/merit/TrackerView";
import { LISTINGS, coverageHint, datedSteps, getDetailListing, requirements } from "@/lib/merit/catalog";
import { isIndividual } from "@/lib/merit/priority-path";
import { trackerAward, trackerHref } from "@/lib/tracker-format";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const rows = await getApplications();
  const bySlug = new Map(LISTINGS.map((l) => [l.slug, l]));

  const awards: TrackedAward[] = rows.map((a) => {
    const l = a.scholarshipSource === "merit-ledger" ? bySlug.get(a.scholarshipSlug) : undefined;
    const inactive = a.scholarshipIsActive === false || (a.scholarshipSource === "merit-ledger" && !l);
    return {
      id: a.id,
      status: a.status,
      notes: a.notes ?? "",
      checklist: (a.checklist as Record<string, boolean> | null) ?? {},
      name: a.scholarshipName,
      provider: a.scholarshipProvider,
      href: trackerHref(a),
      officialUrl: a.scholarshipApplicationUrl,
      deadline: a.deadline,
      officialDeadline: l?.deadlineDate ?? null,
      catalogTracked: a.scholarshipSource === "merit-ledger",
      catalogId: !inactive && l && isIndividual(l) ? l.id : undefined,
      inactive,
      retiredDetailAvailable: a.scholarshipSource === "merit-ledger" &&
        getDetailListing(a.scholarshipSlug)?.status === "excluded",
      award: l ? coverageHint(l) ?? l.value : trackerAward(a),
      requirements: l ? requirements(l) : [],
      steps: l ? datedSteps(l).map((s) => ({ label: s.label, date: s.date, iso: s.iso })) : [],
    };
  });

  return <TrackerView initial={awards} />;
}
