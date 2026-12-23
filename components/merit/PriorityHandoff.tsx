import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useId } from "react";
import { PRIORITY_LIMIT, priorityPath } from "@/lib/merit/priority-path";
import styles from "./PriorityHandoff.module.css";

/** Callers supply only public IDs resolved against the catalog on the server. */
export default function PriorityHandoff({ ids, source }: {
  ids: readonly string[];
  source: "tracker" | "kit";
}) {
  const description = useId();
  const unique = [...new Set(ids)];
  const count = Math.min(unique.length, PRIORITY_LIMIT);
  if (!count) return null;

  return (
    <div className={`${styles.handoff} ${styles[source]}`}>
      <div id={description} className={styles.copy}>
        {count === 1
          ? "Set a time budget to see how this application fits."
          : "Set a time budget and decide which applications to tackle first."}
        <span>
          {unique.length > count && `Includes the first ${count} of ${unique.length} active catalog awards in save order. `}
          {source === "tracker" ? "Only public award IDs carry over. Your notes stay here." : "Only award IDs carry over. Your checks stay here."}
        </span>
      </div>
      <Link href={priorityPath(unique)} prefetch={false} aria-describedby={description}
        className="m-btn m-btn-ghost m-btn-sm">
        Prioritize {count} {count === 1 ? "award" : "awards"} <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}
