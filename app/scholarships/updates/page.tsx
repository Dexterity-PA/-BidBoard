import Link from "next/link";
import { Rss, CalendarDays } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/merit/SiteChrome";
import { latestAwards, UPDATE_PATH, UPDATE_TITLE, UPDATE_DESCRIPTION, FEED_PATH } from "@/lib/merit/award-updates";
import { formatISODate, TYPE_LABEL } from "@/lib/merit/listing";
import { collectionStructuredData, pageMetadata, serializeJsonLd } from "@/lib/merit/seo";
import styles from "./updates.module.css";

export const revalidate = 3600;

export const metadata = {
  ...pageMetadata(UPDATE_PATH, UPDATE_TITLE + " | Meritously", UPDATE_DESCRIPTION),
  alternates: { canonical: UPDATE_PATH, types: { "application/rss+xml": FEED_PATH } },
};

export default function LatestPage() {
  const recent = latestAwards(new Date().toISOString().slice(0, 10));
  const schema = collectionStructuredData(UPDATE_PATH, UPDATE_TITLE, UPDATE_DESCRIPTION, recent.map(r=>r.listing));
  return <div className="m-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
    <SiteHeader />
    <main className="m-main m-wrap m-directory">
      <nav className="m-crumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/scholarships">Scholarships</Link> / <span aria-current="page">Recent checks</span></nav>
      <header className={styles.head}>
        <div>
          <h1 className="m-h2">{UPDATE_TITLE}</h1>
          <p>See up to 60 upcoming awards, ordered by the most recent source check and then by deadline. Some awards also consider financial need.</p>
        </div>
        <div className={styles.actions}>
          <a className="m-btn m-btn-primary m-btn-sm" href={FEED_PATH}><Rss size={16} aria-hidden="true" />Scholarship RSS feed</a>
          <Link className="m-btn m-btn-ghost m-btn-sm" href="/scholarships?dated=1&need=1"><CalendarDays size={16} aria-hidden="true" />Filter by deadline</Link>
        </div>
      </header>
      <details className={styles.explain}>
        <summary>How we check these awards</summary>
        <p>We check the program name, award terms, deadline, application steps and eligibility against provider materials. This list includes awards with all five checks complete in the last 90 days and a dated milestone today or later, using UTC.</p>
        <p>A priority deadline may come before the final cutoff. Review the linked source for earlier nominations, time zones and renewal rules. If you find a change, use the correction link on the award page.</p>
        <p>To follow this list, copy the scholarship RSS feed link into your reader. You can also browse the <Link href="/scholarships/directory" prefetch={false}>full directory</Link>, which includes listings with missing details.</p>
      </details>
      {!recent.length && <p>There are no qualifying dates right now. <Link className="lp-inline-link" href="/scholarships/calendar">Check the full calendar</Link> for other published deadlines.</p>}
      <ol className={styles.list}>
        {recent.map(({listing,day,checked}) => <li key={listing.id}>
          <Link href={"/scholarships/" + listing.slug} prefetch={false}>
            <div className={styles.date}><span>Listed date</span><time dateTime={day}>{formatISODate(day)}</time></div>
            <div>
              <span>{listing.provider} · {TYPE_LABEL[listing.type]}{listing.status === "mixed-need" && " · Merit + need"}</span>
              <h2>{listing.name}</h2>
              <p>{listing.value}</p>
            </div>
            <span>Checked <time dateTime={checked}>{formatISODate(checked)}</time></span>
          </Link>
        </li>)}
      </ol>
    </main>
    <SiteFooter />
  </div>;
}
