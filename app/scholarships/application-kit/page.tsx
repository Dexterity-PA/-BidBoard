import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import { LISTINGS, getVerification } from "@/lib/merit/catalog";
import { KIT_LIMIT, KIT_PATH, kitSelection } from "@/lib/merit/kit";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import Kit from "./Kit";
import styles from "./kit.module.css";

const title = "Scholarship application kit";
const description = "Build one printable checklist for up to eight scholarships. Group essays, references and transcripts, see deadlines and share your award list for free.";
export const metadata = pageMetadata(KIT_PATH, title + " and materials checklist | Meritously", description);

export default async function KitPage({searchParams}: {searchParams: Promise<{awards?: string | string[]}>}) {
  const {awards} = await searchParams;
  const chosen = kitSelection(awards,LISTINGS).map(l=>{
    const review = getVerification(l);
    const checked = review?.sourceUrls.includes(l.sources[0]) && ["corrected","supported"].includes(review.checks?.deadline ?? "");
    return {...l, sources:l.sources.slice(0,1), notes:"", dateChecked:checked ? review?.checkedAt : undefined};
  });
  const schema = {
    "@context": "https://schema.org", "@type": "WebApplication", name:title, description,
    url:SITE_URL+KIT_PATH, applicationCategory:"EducationalApplication", operatingSystem:"Web",
    isAccessibleForFree:true, publisher:{"@id":SITE_URL+"/#organization"},
    offers:{"@type":"Offer",price:0,priceCurrency:"USD"},
  };
  return <div className={"m-page " + styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(schema)}} />
    <SiteHeader />
    <main className="m-main m-wrap m-directory">
      <nav className="m-crumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/scholarships">Scholarships</Link> / <span aria-current="page">Application kit</span></nav>
      <header className={styles.title}>
        <h1 className="m-h2">{title}</h1>
        <p className="m-lede">Choose up to {KIT_LIMIT} awards. See where the work overlaps and check off each submission separately.</p>
      </header>
      {awards && (typeof awards !== "string" || chosen.length !== awards.split(",").length) &&
        <p role="status">Some selections were duplicates, unavailable or over the limit.</p>}
      <Kit rows={chosen} todayUTC={new Date().toISOString().slice(0,10)} />
      <section className={styles.guide}>
        <h2 className="m-h3">What can I prepare once?</h2>
        <p>Gather an updated résumé, an activity list and accurate course dates. For recommendations, give each writer one list of deadlines with a separate delivery link for every award. Check whether an official transcript must come from your school.</p>
        <p>Read every prompt and originality rule before adapting an essay. A sponsor may require new work, limit outside editing or forbid AI assistance. The checklist uses the materials tagged in our catalogue. Each application may ask for more.</p>
        <nav className="m-discovery-links" aria-label="Application resources">
          <Link href="/scholarships/application-planner">Plan one application</Link>
          <Link href="/blog/scholarship-application-checklist">Application checklist guide</Link>
          <Link href="/blog/vsac-scholarships-vermont-2027">One application for several VSAC awards</Link>
          <Link href="/scholarships?dated=1">Browse upcoming deadlines</Link>
        </nav>
      </section>
    </main>
    <SiteFooter />
  </div>;
}
