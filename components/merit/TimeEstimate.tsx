import { outcomePath } from "@/lib/merit/outcomes";
import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import type { listedDeadlineState } from "@/lib/merit/deadline-status";
import { EFFORT_NOTE, estimateEffort } from "@/lib/merit/effort";
import type { MeritListing } from "@/lib/merit/listing";
import { effortRange, isIndividual, priorityPath } from "@/lib/merit/priority-path";
import styles from "./TimeEstimate.module.css";

const timingNotes = {
  listed: null,
  past: "The listed deadline has passed. Check for a new cycle before starting.",
  "later-stage": "An earlier deadline has passed. Check whether you can still enter at this stage.",
  unconfirmed: "Confirm the deadline with the provider before setting time aside.",
};

type Props = {
  listing: MeritListing;
  deadlineState: ReturnType<typeof listedDeadlineState>;
};

export default function TimeEstimate({ listing, deadlineState }: Props) {
  if (!isIndividual(listing)) return null;

  const effort = estimateEffort(listing);
  const [longest] = [...effort.tasks].sort((a, b) => b.high - a.high || b.low - a.low);
  const [firstDependency, ...otherDependencies] = effort.dependencies;
  const [firstWarning, ...otherWarnings] = effort.warnings;
  const timing = timingNotes[deadlineState];

  return (
    <section className={styles.estimate} aria-labelledby="effort-heading">
      <h2 className={styles.heading} id="effort-heading">
        <Clock3 size={17} aria-hidden /> Worth your time?
      </h2>
      {timing && <p className={styles.caution}>{timing}</p>}
      <dl className={styles.summary}>
        <div>
          <dt>{effort.automatic ? "Estimated extra work" : "Estimated active work"}</dt>
          <dd className={styles.total}>{effortRange(effort)}</dd>
        </div>
        {longest && (
          <div>
            <dt>Longest task</dt>
            <dd>{longest.label} <span className={styles.duration}>({effortRange(longest)})</span></dd>
          </div>
        )}
      </dl>
      <div className={styles.guidance}>
        {firstWarning && <p>{firstWarning}</p>}
        {firstDependency && <p className={styles.dependency}>{firstDependency}</p>}
        {!firstWarning && !firstDependency && <p>{EFFORT_NOTE}</p>}
      </div>
      <div className={styles.actions}>
        <details className={styles.breakdown}>
          <summary>Task breakdown</summary>
          <dl className={styles.tasks}>
            {effort.tasks.map((task) => (
              <div key={task.label}>
                <dt>{task.label}</dt>
                <dd>{effortRange(task)}</dd>
              </div>
            ))}
          </dl>
          {[...otherDependencies, ...otherWarnings].map((note) => <p key={note}>{note}</p>)}
          {(firstWarning || firstDependency) && <p>{EFFORT_NOTE}</p>}
        </details>
        <Link className={styles.compare} prefetch={false} href={priorityPath([listing.id])}>
          Compare application time <ArrowRight size={15} aria-hidden />
        </Link>
        <Link className={styles.compare} prefetch={false} href={outcomePath(listing.id)}>Log time or result</Link>
      </div>
    </section>
  );
}
