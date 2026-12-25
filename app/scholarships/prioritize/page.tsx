import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import { browseListings, revision } from "@/lib/merit/browse-data";
import { PRIORITY_PATH, priorityPath } from "@/lib/merit/priority-path";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import Planner from "./Planner";
import styles from "./plan.module.css";

const title = "Which scholarships are worth your time?";
const description = "Prioritize scholarships by eligibility, deadlines, award terms and estimated effort. Get a plan for the time you have, with no account required.";
export const metadata = pageMetadata(PRIORITY_PATH, "Scholarship Priority Planner by Time and Eligibility | Meritously", description);
const url = SITE_URL + PRIORITY_PATH;
const schema = { "@context":"https://schema.org", "@graph":[
  { "@type":"WebApplication", name:"Meritously scholarship priority planner", description, url,
    isAccessibleForFree:true, applicationCategory:"EducationalApplication", operatingSystem:"Web",
    offers:{"@type":"Offer",price:0,priceCurrency:"USD"}, publisher:{"@id":SITE_URL+"/#organization"} },
  { "@type":"BreadcrumbList",itemListElement:[
    {"@type":"ListItem",position:1,name:"Home",item:SITE_URL},
    {"@type":"ListItem",position:2,name:"Scholarships",item:SITE_URL+"/scholarships"},
    {"@type":"ListItem",position:3,name:"Prioritize",item:url},
  ]},
]};

export default function PriorityPage(){
  return <div className={"m-page " + styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(schema)}} />
    <SiteHeader />
    <main className="m-main m-wrap m-directory">
      <nav className="m-crumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/scholarships">Scholarships</Link> / <span aria-current="page">Prioritize</span></nav>
      <header className={styles.heading}>
        <h1>{title}</h1>
        <p>Set your time budget and check eligibility to decide which applications to start.</p>
      </header>
      <Planner revision={revision} total={browseListings.length} />
      <noscript>Enable JavaScript to make a private plan, or <Link href="/scholarships/directory">browse the directory</Link>.</noscript>
      <section className={styles.method} id="method">
        <h2>How we choose what comes first</h2>
        <div>
          <section><h3>Check eligibility before writing</h3>
            <p>We set aside apparent conflicts, directories and awards past their first listed date. Missing details and dates without a source check in the last 90 days go into a separate group. Check exceptions, earlier school deadlines and submission times with the sponsor.</p></section>
          <section><h3>Count the work you have left</h3>
            <p>We use the application instructions and catalogue tags to estimate a range of active minutes. The plan reserves the high end or your own estimate. Prepared materials still need adapting. Allow extra time for admission, original projects, other people and later rounds.</p></section>
          <section><h3>Compare the benefit</h3>
            <p>We use one stated payment or the low end of a range. The bands start below $5,000, at $5,000, at $20,000 and at full tuition. Caps, shared pools and possible renewals add no credit. We never estimate your odds of winning.</p></section>
        </div>
        <details><summary>What changes the order?</summary><p>Applications you confirm come first. When exploring the catalogue we favor broadly accessible options, local matches and your field before specialized programs. On your own shortlist, we skip that preference. In balanced mode a time fit adds five points. Each award band adds two more. Shorter tasks, nearer dates, matching profile details, local options, materials you have ready and higher award bands raise the order. Open questions, regional mismatches, extra creative work, entry fees and dependencies lower it. Choosing another goal sorts by that factor before breaking ties with the balanced order. A school or county name adds four points when the eligibility text mentions it and the location is consistent with your profile. A mention can be an exception or a preference. Check the rule yourself.</p>
          <p>Finish more finds up to three confirmed applications that fit together. If equally many fit, we prefer the highest ranked set. Competition entries with uncounted project work receive no fit bonus until you mark the portfolio ready or set your own time. Your estimate must include all remaining work.</p>
          <p>Use my time log sets aside finished and skipped entries on this device. If you submitted a single form for another award, we’ll ask you to check whether it covered this one too. If at least two finished applications of the same type have matching task lists and five minutes or more logged, you can choose to use their median time. Shared applications are excluded from this estimate. It never changes the order without your choice.</p>
          <p>We suggest up to three steps. We reserve up to ten minutes per first check and avoid repeating the same provider while screening. A shared application appears once per session. Review each fund’s requirements and any extra forms separately.</p></details>
        <nav className="m-discovery-links" aria-label="Planning examples">
          <Link href="/blog/which-scholarships-are-worth-your-time">Read a two-hour example</Link>
          <a href={priorityPath(["O1405","O1411","O1412"],120)}>Try three journalism awards</a>
          <Link href="/scholarships/shared-applications">Find awards that share a form</Link>
          <Link href="/scholarships/application-planner">Work back from a deadline</Link>
          <Link href="/scholarships/offer-calculator">Compare actual offers</Link>
        </nav>
      </section>
    </main>
    <SiteFooter />
  </div>;
}
