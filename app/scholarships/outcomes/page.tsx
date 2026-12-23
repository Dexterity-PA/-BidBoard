import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/merit/SiteChrome";
import { browseListings, revision } from "@/lib/merit/browse-data";
import { OUTCOME_PATH } from "@/lib/merit/outcomes";
import { PRIORITY_PATH } from "@/lib/merit/priority-path";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import Log from "./Log";
import styles from "./outcomes.module.css";

const title="Scholarship Time Tracker and Award Results | Meritously";
const description="Time your scholarship applications, compare effort with past work and track which scholarships you won. Keep a personal log or contribute results by choice.";
export const metadata=pageMetadata(OUTCOME_PATH,title,description);
const url=SITE_URL+OUTCOME_PATH;
const schema={"@context":"https://schema.org","@graph":[
  {"@type":"WebApplication",name:"Meritously scholarship time and results log",url,description,
    isAccessibleForFree:true,applicationCategory:"EducationalApplication",operatingSystem:"Web",publisher:{"@id":SITE_URL+"/#organization"}},
  {"@type":"BreadcrumbList",itemListElement:[
    {"@type":"ListItem",position:1,name:"Home",item:SITE_URL},
    {"@type":"ListItem",position:2,name:"Scholarships",item:SITE_URL+"/scholarships"},
    {"@type":"ListItem",position:3,name:"Time and results",item:url},
  ]},
]};

export default function OutcomesPage(){
  return <div className={"m-page "+styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(schema)}}/>
    <SiteHeader/>
    <main className="m-main m-wrap m-directory">
      <nav className="m-crumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/scholarships">Scholarships</Link> / <span aria-current="page">Time and results</span></nav>
      <header className={styles.intro}>
        <h1>My time and results</h1>
        <p>Track the work you put in, see where you saved time and keep a record of the awards you won.</p>
      </header>
      <Log revision={revision} total={browseListings.length}/>
      <noscript>Enable JavaScript to use the stopwatch and save your private log.</noscript>
      <section id="method" className={styles.method}>
        <h2>How to measure time saved</h2>
        <p>Before you start, choose an application of similar length and difficulty that you timed without Meritously. If you have no timed example, estimate how long you would usually spend. You can also select a previous stopwatch entry from your log. We round the earlier time to the nearest minute. Include the same steps in both, from checking rules to reviewing files.</p>
        <p>Keep one current result per scholarship. Count active work only. For shared applications, log the common form once and any extra questions separately. A 75-minute comparison and 55 minutes of work means 20 minutes less. A 90-minute application means 15 minutes longer. Both count toward the net difference.</p>
        <p>We compare submitted applications and decisions with recorded time and a baseline. We show comparisons with past work separately from estimates. Differences can reflect the application itself, experience or other factors. They cannot establish how much Meritously alone saved you.</p>
        <div className={styles.links}><Link href={PRIORITY_PATH}>Plan my next session →</Link><Link href="/blog/track-scholarship-application-time-and-results">Read the worked example →</Link></div>
      </section>
    </main>
    <SiteFooter/>
  </div>;
}
