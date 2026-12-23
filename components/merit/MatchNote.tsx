"use client";

import Link from "next/link";
import { UserRoundCheck } from "lucide-react";
import { useProfileSnapshot } from "./useProfileSnapshot";
import type { MeritRecord } from "@/lib/merit/catalog";
import { matchListing } from "@/lib/merit/match";

/** "Does this fit you?" for a listing, from the profile saved on the browse page. */
export default function MatchNote({ record }: { record: MeritRecord }) {
  const saved = useProfileSnapshot();
  if (saved === null) return null;
  if (!saved) {
    return (
      <Link href="/scholarships?match=1" className="m-arrow-link">
        <UserRoundCheck aria-hidden size={17} /> See if this could fit
      </Link>
    );
  }
  const result = matchListing(record, JSON.parse(saved));
  const cls =
    result.verdict === "match" ? "m-notice-fit" : result.verdict === "check" ? "m-notice-watch" : "m-notice-dir";
  return (
    <div className={`m-notice ${cls}`} style={{ margin: 0 }}>
      {result.verdict === "match" && "This could be a fit based on your answers. Check the full requirements on the official page."}
      {result.verdict === "check" && <>A few things to check: {result.reasons.join("; ")}. See the official page for the full requirements.</>}
      {result.verdict === "no" && <>This may not fit your answers: {result.reasons.join("; ")}.</>}
    </div>
  );
}
