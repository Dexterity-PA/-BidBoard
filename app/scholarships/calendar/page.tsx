import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/merit/SiteChrome";
import { parseCalendarSelection, publicCalendarAwards } from "@/lib/merit/public-calendar";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import DeadlineCalendar from "./DeadlineCalendar";
import styles from "./calendar.module.css";

const path = "/scholarships/calendar";
const title = "Scholarship deadline calendar";
const description = "Find upcoming deadlines for college merit awards, outside scholarships and student competitions. Pick a month or a day and check how to apply.";
export const metadata = pageMetadata(path, `${title} | Meritously`, description);

const url = `${SITE_URL}${path}`;
const schema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": `${url}#webpage`,
  url, name: title, description, isAccessibleForFree: true,
  isPartOf: { "@id": `${SITE_URL}/#website` },
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Scholarships", item: `${SITE_URL}/scholarships` },
      { "@type": "ListItem", position: 3, name: title, item: url },
    ],
  },
};

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const initial = parseCalendarSelection(await searchParams);
  const todayUTC = new Date().toISOString().slice(0, 10);
  return (
    <div className="m-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      <SiteHeader />
      <main className="m-main m-wrap m-directory">
        <nav className={`m-crumb ${styles.crumb}`} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/scholarships">Scholarships</Link><span aria-hidden="true">/</span>
          <span aria-current="page">Calendar</span>
        </nav>
        <header className={styles.header}>
          <h1 className="m-h2">{title}</h1>
          <p>Pick a date to see which awards are due. Open an award for eligibility and application steps.</p>
          <nav className="m-discovery-links" aria-label="Calendar tools">
            <Link href="/scholarships/application-planner">Plan an application</Link>
            <Link href="/scholarships?days=7&dated=1&need=1">Find the next 7 days</Link>
            <Link href="/scholarships/updates">Follow recently checked awards</Link>
          </nav>
        </header>
        <DeadlineCalendar key={JSON.stringify(initial)} awards={publicCalendarAwards(todayUTC)} initial={initial} todayUTC={todayUTC} />
      </main>
      <SiteFooter />
    </div>
  );
}
