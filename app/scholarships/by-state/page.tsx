import { STATE_GUIDES } from "@/lib/merit/local-guides";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import { formatISODate, LISTINGS, stateTags } from "@/lib/merit/catalog";
import { deadlineLabel, deadlineOrder, expiredBeforeDate } from "@/lib/merit/deadline-status";
import { STATES } from "@/lib/merit/match";
import { searchPath } from "@/lib/merit/search";
import { collectionStructuredData, pageMetadata, serializeJsonLd } from "@/lib/merit/seo";
import StateFinder from "./StateFinder";
import styles from "./states.module.css";

const path = "/scholarships/by-state";
const title = "Scholarships by state";
const description = "Explore local and regional scholarships in all 50 states and Washington, D.C. Check location requirements, deadlines and official application links.";
export const revalidate = 3600;

export const metadata = pageMetadata(path, title + " and Washington, D.C. | Meritously", description);
const localAwards = LISTINGS.filter(listing => stateTags(listing).length > 0);

export default function StateDirectory() {
  const today = expiredBeforeDate();
  const groups = STATES.filter(([code]) => code !== "XX").map(([code, name]) => ({
    code, name,
    listings: localAwards.filter(l => stateTags(l).includes(code))
      .sort((a,b) => deadlineOrder(a,today) - deadlineOrder(b,today) ||
        (a.deadlineDate ?? "9999").localeCompare(b.deadlineDate ?? "9999") || a.name.localeCompare(b.name, "en")),
  }));
  const counts = Object.fromEntries(groups.map(g => [g.code, g.listings.length]));
  const distinct = Array.from(new Set(groups.flatMap(group => group.listings)));

  return <div className="m-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(
      collectionStructuredData(path, title, description, distinct),
    ) }} />
    <SiteHeader />
    <main className="m-main">
      <div className="m-wrap m-directory">
        <nav className={`m-crumb ${styles.crumb}`} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/scholarships">Scholarships</Link><span aria-hidden="true">/</span>
          <span aria-current="page">By state</span>
        </nav>
        <div id="locations" className={styles.target}><StateFinder counts={counts} /></div>
        <div className={styles.heading}>
          <h2 className="m-h3">{distinct.length} local and regional opportunities</h2>
          <a href="#locations" className="lp-inline-link">Back to map ↑</a>
        </div>
        <p className="m-body">An award can appear in several states. Counts include past and unconfirmed dates. You can also search <Link href="/scholarships/topics/national-scholarships" className="lp-inline-link">national awards</Link> or <Link href="/blog/how-to-find-local-scholarships" className="lp-inline-link">find local sponsors</Link>.</p>
        <details className={styles.focus}><summary>Local scholarship guides by state</summary>
          <nav aria-label="Local award guides">{STATE_GUIDES.map(g => <Link prefetch={false} key={g.code} href={g.path}>{g.name} ({g.awards.length})</Link>)}</nav>
        </details>
        <div className={styles.groups}>
          {groups.map(({code,name,listings}) => <details key={code} id={code} className={styles.state}>
            <summary><span>{name}</span><small>{listings.length} {listings.length === 1 ? "listing" : "listings"}</small></summary>
            <div className={styles.content}>
              {STATE_GUIDES.filter(g=>g.code===code).map(g=><Link key={code} prefetch={false} href={g.path} className="lp-inline-link">{g.name} scholarship deadlines and eligibility →</Link>)}
              <ul>{listings.map(listing => <li key={listing.id}>
                <Link href={"/scholarships/" + listing.slug} prefetch={false} className={styles.award}>
                  <span>{listing.provider}</span>
                  <strong>{listing.name}</strong>
                  <span>{listing.deadlineDate ? deadlineLabel(listing, today) + " · " + formatISODate(listing.deadlineDate) : "Check dates with provider"}</span>
                </Link>
              </li>)}</ul>
              <div className={styles.actions}>
                <Link prefetch={false} href={searchPath({state:code,includeNeed:true,hideClosed:false})} className="m-btn m-btn-primary m-btn-sm">Filter and compare</Link>
                <a href="#locations" className="lp-inline-link">Choose another state</a>
              </div>
            </div>
          </details>)}
        </div>
      </div>
    </main>
    <SiteFooter />
  </div>;
}
