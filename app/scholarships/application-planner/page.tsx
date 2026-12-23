import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/merit/SiteChrome";
import { LISTINGS, getVerification, verificationState } from "@/lib/merit/catalog";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import { PLAN_OPTIONS } from "@/lib/merit/application-plan";
import Plan from "./Plan";
import styles from "./plan.module.css";

const path = "/scholarships/application-planner";
const title = "Scholarship application planner";
const description = "Build a free, printable scholarship checklist from a deadline. Schedule recommendations, transcripts, essays and portfolio work, then download your calendar.";
export const metadata = pageMetadata(path, title + " and checklist | Meritously", description);

export default async function ApplicationPlanner({ searchParams }: {
  searchParams: Promise<{award?: string | string[]}>;
}) {
  const { award } = await searchParams;
  const item = typeof award === "string" && award.length <= 12 ? LISTINGS.find(l => l.id === award) : undefined;
  const review = item && getVerification(item);
  const today = new Date().toISOString().slice(0, 10);
  const date = item?.deadlineDate && review?.sourceUrls.length && !item.tags.includes("needs-split") &&
    verificationState(review.checkedAt, today) === "current" && ["corrected", "supported"].includes(review.checks?.deadline ?? "")
    ? item.deadlineDate : "";
  const schema = {
    "@context": "https://schema.org", "@type": "WebApplication", name: title, description,
    url: SITE_URL + path, applicationCategory: "EducationalApplication", operatingSystem: "Web",
    isAccessibleForFree: true, publisher: { "@id": SITE_URL + "/#organization" },
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
  };
  return <div className={"m-page " + styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
    <SiteHeader />
    <main className="m-main m-wrap m-directory">
      <nav className="m-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <Link href="/scholarships">Scholarships</Link> / <span aria-current="page">Planner</span>
      </nav>
      <header className={styles.heading}>
        <h1 className="m-h2">{title}</h1>
        <p className="m-lede">Choose a date and the materials you need. Get a checklist you can print or add to your calendar.</p>
      </header>
      {award && !item && <p role="status">We couldn’t find that award. You can still enter your own deadline.</p>}
      <Plan key={item?.id ?? "custom"} todayUTC={today} source={item && {
        id: item.id, label: item.name, provider: item.provider, path: "/scholarships/" + item.slug, official: item.sources[0],
        deadline: item.deadline, date, materials: PLAN_OPTIONS.filter(([, , tags]) => tags.some(tag => item.tags.includes(tag))).map(([id]) => id),
      }} />
      <section className={styles.help}>
        <h2 className="m-h3">Which deadline should I use?</h2>
        <p>Use the earliest cutoff that applies to you. If your school needs a nomination by January 15 and the sponsor accepts applications until February 1, plan for January 15 first. Create another plan for the final submission.</p>
        <p>These targets use calendar days, including weekends. If a school office will be closed, move its tasks earlier. Leave time to submit before the official cutoff.</p>
        <nav className="m-discovery-links" aria-label="Application resources">
          <Link href={"/scholarships/application-kit"+(item ? "?awards="+item.id : "")} prefetch={false}>Combine applications in a kit</Link>
          <Link href="/scholarships/calendar">Browse upcoming deadlines</Link>
          <Link href="/blog/scholarship-application-checklist">Application checklist</Link>
          <Link href="/blog/how-to-write-a-scholarship-essay">Essay guide</Link>
        </nav>
      </section>
    </main>
    <SiteFooter />
  </div>;
}
