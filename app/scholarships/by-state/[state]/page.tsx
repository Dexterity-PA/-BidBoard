import { SCHOOL_USE, schoolUse } from "@/lib/merit/college-use";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import { formatISODate, getVerification, stateTags, TYPE_LABEL } from "@/lib/merit/catalog";
import { deadlineLabel, expiredBeforeDate } from "@/lib/merit/deadline-status";
import { STATE_GUIDES, stateGuide, orderLocal } from "@/lib/merit/local-guides";
import { searchPath } from "@/lib/merit/search";
import { collectionStructuredData, pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import styles from "./local.module.css";

const reading: Record<string,[string,string]> = {
  WA:["washington-state-fair-scholarships-2027","Washington State Fair application guide"],
  NC:["western-north-carolina-scholarship-deadlines-2027","Western North Carolina deadlines"],
  VT:["vsac-scholarships-vermont-2027","How to apply through VSAC"],
};

type Props = { params: Promise<{ state: string }> };
export const revalidate = 3600;

export function generateStaticParams() {
  return STATE_GUIDES.map(({slug}) => ({state:slug}));
}
export async function generateMetadata({params}: Props) {
  const g = stateGuide((await params).state);
  if (!g) notFound();
  return pageMetadata(g.path, g.title + " by deadline and eligibility | Meritously", g.description);
}

export default async function LocalAwards({params}: Props) {
  const g = stateGuide((await params).state);
  if (!g) notFound();
  const today = expiredBeforeDate();
  const rows = orderLocal(g.awards,today);
  const { programs } = g;
  const government = new Set(programs.public);
  const independent = new Set(programs.independent);
  const statewide = rows.filter(l => government.has(l.id));
  const sponsors = rows.filter(l => independent.has(l.id));
  const others = rows.filter(l => !government.has(l.id) && !independent.has(l.id));
  const local = others.filter(l => stateTags(l).length === 1);
  const regional = others.filter(l => stateTags(l).length > 1);
  const sections = [
    ["government", g.code === "DC" ? "District programs" : "State programs", statewide],
    ["independent", g.code === "DC" ? "Independent D.C. scholarships" : "Independent statewide scholarships", sponsors],
    ["local", "College and local awards", local],
    ["regional", "Multi-state and regional awards", regional],
  ] as const;
  const schema = collectionStructuredData(g.path,g.title,g.description,sections.flatMap(([, , awards]) => awards));
  schema["@graph"][1].itemListElement!.splice(2,1,
    { "@type":"ListItem",position:3,name:"Scholarships by state",item:SITE_URL + "/scholarships/by-state" },
    { "@type":"ListItem",position:4,name:g.title,item:SITE_URL + g.path });
  const first = rows.find(l => l.deadlineDate && l.deadlineDate >= today && ["corrected","supported"].includes(getVerification(l)?.checks?.deadline ?? ""));
  return <div className="m-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(schema)}} />
    <SiteHeader />
    <main className="m-main m-wrap m-directory">
      <nav aria-label="Breadcrumb" className="m-crumb"><Link href="/">Home</Link> / <Link href="/scholarships">Scholarships</Link> / <Link href="/scholarships/by-state">By state</Link> / <span aria-current="page">{g.name}</span></nav>
      <header className={styles.hero}>
        <div>
          <div className={styles.kicker}><MapPin size={16} aria-hidden="true" />{rows.length} scholarship listings</div>
          <h1 className="m-h2">{g.title}</h1>
          <p>Compare residency requirements, school districts and deadlines. Some awards also consider financial need.</p>
          <nav className={styles.actions} aria-label="Local scholarship tools">
            <Link prefetch={false} className="m-btn m-btn-primary m-btn-sm" href={searchPath({ state:g.code,includeNeed:true,hideClosed:false })}>Filter and compare</Link>
            {reading[g.code] && <Link prefetch={false} className="lp-inline-link" href={"/blog/"+reading[g.code][0]}>{reading[g.code][1]}</Link>}
            <Link prefetch={false} className="lp-inline-link" href={searchPath({state:g.code,includeNeed:true,dated:true})}>Confirmed upcoming dates</Link>
          </nav>
        </div>
        <aside>
          <h2>{g.heading}</h2>
          <p>{g.intro}</p>
          {g.examples.map(l=><a href={"#" + l.id} key={l.id}>{l.name} ↓</a>)}
        </aside>
      </header>
      <nav className={styles.jump} aria-label="Jump to awards">
        <a href="#statewide">{g.code === "DC" ? "District-wide" : "Statewide"} ({statewide.length + sponsors.length})</a>
        {local.length > 0 && <a href="#local">College and local ({local.length})</a>}
        {regional.length > 0 && <a href="#regional">Multi-state ({regional.length})</a>}
        {first?.deadlineDate && <a href={"#" + first.id}>Next listed date · {formatISODate(first.deadlineDate)}</a>}
      </nav>
      <section className={styles.agency} id="statewide" aria-label="Official student aid">
        <div>
          <h2>{g.code === "DC" ? "District student aid" : "State student aid"}</h2>
          <p>{programs.tip}</p>
          <a className="lp-inline-link" target="_blank" rel="noopener noreferrer" href={programs.url}>
            {programs.agency} <ArrowUpRight size={14} aria-hidden />
          </a>
        </div>
        {(statewide.length + sponsors.length) > 0 &&
          <Link prefetch={false} className="m-btn m-btn-ghost m-btn-sm"
            href={searchPath({state:g.code,topic:"statewide-scholarships",includeNeed:true,hideClosed:false})}>
            Compare {g.code === "DC" ? "D.C." : "statewide"} awards
          </Link>}
      </section>
      {sections.map(([id,title,entries]) =>
        entries.length > 0 && <section key={id} id={id} className={styles.block}>
          <h2 className="m-h3">{title}</h2>
          <ul>{entries.map(l=>{
            const review = getVerification(l);
            return <li id={l.id} key={l.id}>
              <div className={styles.date}>
                {l.deadlineDate ? <><small>{deadlineLabel(l,today)}</small><time dateTime={l.deadlineDate}>{formatISODate(l.deadlineDate)}</time></> : "Check timing"}
              </div>
              <div>
                <small>{l.provider} · {(l.type === "competition" && schoolUse(l) === "unknown") || l.status === "directory" ? TYPE_LABEL[l.type] : SCHOOL_USE[schoolUse(l)].badge}{l.status==="mixed-need" && " · Merit + need"}</small>
                <h3><Link href={"/scholarships/"+l.slug} prefetch={false}>{l.name}</Link></h3>
                <p>{l.value}</p>
                <details>
                  <summary>Who qualifies and when to apply</summary>
                  <p>{l.eligibility}</p>
                  <p>{l.deadline}</p>
                  <small>{review && (review.outcome==="unavailable" ? "Review attempted " : "Last checked ") + formatISODate(review.checkedAt)}</small>
                  {review?.unresolved?.map(note=><p key={note}>{note}</p>)}
                </details>
              </div>
              <div className={styles.links}>
                <Link href={"/scholarships/"+l.slug} prefetch={false}>View award →</Link>
                {l.sources[0] && <a href={l.sources[0]} target="_blank" rel="noopener noreferrer">Official source <ArrowUpRight size={14} aria-hidden="true" /></a>}
              </div>
            </li>;
          })}</ul>
        </section>)}
      <nav className="m-discovery-links" aria-label="Keep exploring">
        <Link href={"/scholarships/by-state#" + g.code}>See the full state map</Link>
        <Link href="/blog/how-to-find-local-scholarships">How to find local scholarships</Link>
        <Link href="/scholarships/topics/national-scholarships">National scholarships</Link>
      </nav>
    </main>
    <SiteFooter />
  </div>;
}
