import AwardFinder from "@/components/merit/AwardFinder";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock3, GraduationCap, Landmark, Palette, ListChecks, Calculator, Folders, Timer } from "lucide-react";
import { estimateEffort } from "@/lib/merit/effort";
import { effortRange, isIndividual, priorityPath } from "@/lib/merit/priority-path";
import styles from "./home-priority.module.css";
import { featuredDeadlineGuide } from "@/lib/merit/blog-discovery";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import DeadlineBoard, { type BoardRow } from "@/components/merit/DeadlineBoard";
import NewsletterForm from "@/components/merit/NewsletterForm";
import ScholarshipTopics from "@/components/merit/ScholarshipTopics";
import { TOPIC_BY_TYPE, topicPath } from "@/lib/merit/topics";
import { serializeJsonLd, siteStructuredData } from "@/lib/merit/seo";
import { GUIDES, guidePath } from "@/lib/merit/blog";
import { LISTINGS, awardTier, coverageHint, maxDollars, type MeritListing } from "@/lib/merit/catalog";

export const revalidate = 3600;

export const metadata = { alternates: { canonical: "/", types: { "application/rss+xml": [{url:"/blog/feed.xml",title:"Meritously guides"},{url:"/scholarships/feed.xml",title:"Meritously scholarships"}] } } };

function valueLabel(l: MeritListing): string | null {
  const hint = coverageHint(l);
  if (hint) return hint;
  const d = maxDollars(l);
  return d > 0 ? `Up to $${d.toLocaleString("en-US")}` : null;
}

/** Substantial awards with an upcoming date in the catalog, soonest first. */
function nextDeadlines(now: Date): BoardRow[] {
  // Start a day back so the client's own "today" decides what is past.
  const from = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
  return LISTINGS.filter(
    (l) =>
      l.deadlineDate &&
      l.deadlineDate >= from &&
      l.status === "live" &&
      !l.tags.includes("needs-split") &&
      (l.type === "college-program" || l.tags.includes("national") || awardTier(l) >= 3),
  )
    .sort((a, b) => a.deadlineDate!.localeCompare(b.deadlineDate!))
    .slice(0, 16)
    .map((l) => ({
      slug: l.slug,
      name: l.name,
      provider: l.provider,
      date: l.deadlineDate!,
      value: valueLabel(l),
    }));
}

/** This month and the next two. Counts depend on each student's filters and local date. */
function upcomingMonths(now: Date) {
  const out: { key: string; label: string }[] = [];
  for (let i = 0; i < 3; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    const key = d.toISOString().slice(0, 7);
    out.push({
      key,
      label: d.toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
    });
  }
  return out;
}

const KINDS = [
  { type: "college-program", label: "College merit programs" },
  { type: "scholarship", label: "Outside scholarships" },
  { type: "competition", label: "Competitions" },
] as const;

/** Real examples, with a live alternative when a featured award's date has passed. */
function cataloguePreview(now: Date) {
  const today = now.toISOString().slice(0, 10);
  return ["P447", "C600", "O743"].flatMap((id) => {
    const preferred = LISTINGS.find((listing) => listing.id === id);
    const available = (listing: MeritListing) => (listing.status === "live" || listing.status === "mixed-need") &&
      !listing.tags.includes("needs-split") && (!listing.deadlineDate || listing.deadlineDate >= today);
    const listing = preferred && available(preferred) ? preferred : LISTINGS
      .filter((candidate) => candidate.type === preferred?.type && available(candidate))
      .sort((a,b) => (a.deadlineDate ?? "9999").localeCompare(b.deadlineDate ?? "9999"))[0];
    return listing ? [listing] : [];
  });
}

export default function HomePage() {
  const now = new Date();
  const rows = nextDeadlines(now);
  const months = upcomingMonths(now);
  const preview = cataloguePreview(now);
  const total = LISTINGS.length;

  return (
    <div className="m-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteStructuredData) }} />
      <SiteHeader />
      <main className="m-main">
        <section className={styles.hero}>
          <div className={styles.art}>
            {/* Princeton University by Lumin Osity, https://unsplash.com/photos/aCP1Lex3UeI (Unsplash License) */}
            <Image
              src="/princeton-archway.webp"
              alt=""
              fill
              preload
              sizes="(max-width: 720px) 100vw, (max-width: 1280px) 640px, 50vw"
            />
          </div>
          <div className="m-wrap">
            <div className={styles.intro}>
              <h1 className={`lp-title ${styles.title}`}>Scholarships <em>worth your time.</em></h1>
              <p className={styles.summary}>
                Explore {total.toLocaleString("en-US")} listings. Prioritize scholarships by eligibility, deadline and estimated application time.
              </p>
              <AwardFinder />
              <nav className={styles.schoolLinks} aria-label="Browse by college choice">
                <Link prefetch={false} href="/scholarships?use=general&need=1">General scholarships</Link>
                <Link prefetch={false} href="/scholarships?use=specific&need=1">College-specific awards</Link>
              </nav>
              <section className={styles.budget} aria-label="How much time do you have today?">
                <h2><Clock3 aria-hidden size={17} />Plan by time</h2>
                <div className={styles.durations}>
                  {([ [30, "30 min"], [60, "1 hour"], [120, "2 hours"] ] as const).map(([minutes, label]) => (
                    <Link key={minutes} href={priorityPath([], minutes)} prefetch={false}
                      aria-label={`Prioritize scholarships for ${minutes} minutes`}>{label}</Link>
                  ))}
                </div>
                <span className="lp-sr">Free to use. No sign-in required.</span>
              </section>
            </div>
          </div>
        </section>

        <div className={`m-wrap ${styles.feature}`}>
          <div className={styles.sectionHead}>
            <h2 id="lp-preview-title">Featured awards</h2>
            <Link href="/scholarships">Browse all {total.toLocaleString("en-US")} listings <ArrowRight size={17} aria-hidden /></Link>
          </div>
          <section aria-labelledby="lp-preview-title">
            <div className={styles.columns} aria-hidden>
              <span>Opportunity</span><span>Award</span><span>Deadline</span><span>Estimated work</span>
            </div>
            <ul>
              {preview.map(listing => {
                const Icon = listing.type === "college-program" ? Landmark : listing.type === "competition" ? Palette : GraduationCap;
                const time = isIndividual(listing) ? estimateEffort(listing) : null;
                return <li key={listing.id}>
                  <Link href={`/scholarships/${listing.slug}`} className={styles.award}>
                    <span className={styles.identity}>
                      <span className={styles.seal}><Icon size={23} strokeWidth={1.6} aria-hidden /></span>
                      <span><strong>{listing.name}</strong><small>{listing.provider}</small></span>
                    </span>
                    <span className={styles.amount}>{valueLabel(listing) ?? "View details"}</span>
                    <span className={styles.date}>{listing.deadlineDate
                      ? <time dateTime={listing.deadlineDate}>{new Date(listing.deadlineDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</time>
                      : "Check date"}</span>
                    <span className={styles.work}><Clock3 size={15} aria-hidden />{time ? effortRange(time) : "Check steps"}</span>
                    <ArrowRight className={styles.arrow} size={18} aria-hidden />
                  </Link>
                </li>;
              })}
            </ul>
          </section>
          <div className={styles.matches}>
            <span>Want a list based on your eligibility?</span>
            <Link href="/scholarships?match=1">Find my matches <ArrowRight size={16} aria-hidden /></Link>
          </div>
        </div>

        <section className={styles.tools} aria-labelledby="planning-title">
          <div className="m-wrap">
            <div><h2 id="planning-title">Plan your applications</h2>
              <p>Start with the time you have. No sign-in required.</p>
              <Link href={priorityPath()}>Prioritize scholarships <ArrowRight size={17} aria-hidden /></Link>
            </div>
            <nav aria-label="Scholarship planning tools">
              {([
                ["/scholarships/application-planner", "Application planner", "Work back from a deadline.", ListChecks],
                ["/scholarships/application-kit", "Application kit", "Group materials across awards.", Folders],
                ["/scholarships/outcomes", "Time and results", "Log your work and record wins.", Timer],
                ["/scholarships/offer-calculator", "Offer calculator", "Compare costs after scholarships.", Calculator],
              ] as const).map(([href, label, caption, Icon]) => (
                <Link key={href} href={href} prefetch={false}>
                  <Icon size={22} strokeWidth={1.65} aria-hidden />
                  <span><strong>{label}</strong><small>{caption}</small></span>
                </Link>
              ))}
            </nav>
          </div>
        </section>

        <section className="lp-section" aria-labelledby="lp-next">
          <div className="m-wrap">
            <div className="lp-head">
              <div>
                <h2 id="lp-next" className="lp-section-title">Upcoming deadlines</h2>
              </div>
              <Link href="/scholarships/calendar" className="lp-head-link">
                Open calendar
              </Link>
            </div>
            <DeadlineBoard rows={rows} show={5} initialToday={now.toISOString().slice(0, 10)} />
          </div>
        </section>

        <section className={styles.directory} aria-labelledby="lp-topics-title">
          <div className="m-wrap">
            <div className={styles.sectionHead}>
              <h2 id="lp-topics-title">Explore scholarships</h2>
              <Link href="/scholarships/directory">Full directory <ArrowRight size={17} aria-hidden /></Link>
            </div>
            <div className={styles.index}>
              <div><h3>By type</h3>
                <Link href={topicPath("general-scholarships")}>General scholarships</Link>
                {KINDS.map(k => <Link key={k.type} href={topicPath(TOPIC_BY_TYPE[k.type])}>{k.label}</Link>)}
              </div>
              <div><h3>By deadline</h3>
                {months.map(m => <Link key={m.key} href={`/scholarships?month=${m.key}`}>Due in {m.label}</Link>)}
              </div>
              <div><h3>By focus</h3>
                <Link href={topicPath("full-tuition-scholarships")}>Full tuition</Link>
                <Link href={topicPath("automatic-merit-scholarships")}>Automatic merit</Link>
                <Link href={topicPath("transfer-scholarships")}>Transfer students</Link>
              </div>
              <div><h3>More ways to browse</h3>
                <Link href="/scholarships/by-state">By state</Link>
                <Link href="/scholarships/providers">By provider</Link>
                <Link href="/scholarships/updates">Recent checks and RSS</Link>
              </div>
            </div>
            <details><summary>All scholarship collections</summary><ScholarshipTopics /></details>
          </div>
        </section>

        <section className="lp-section" aria-labelledby="lp-guides-title">
          <div className="m-wrap">
            <div className="lp-head"><h2 id="lp-guides-title" className="lp-section-title">Scholarship guides</h2><Link href="/blog" className="lp-head-link">All scholarship guides</Link></div>
            <ul className="m-guide-cards">{[featuredDeadlineGuide(), "automatic-merit-scholarships", "compare-scholarship-offers"].map((slug) => {
              const guide = GUIDES.find((entry) => entry.slug === slug)!;
              return <li key={slug} className="m-guide-card"><p className="m-eyebrow">{guide.category}</p><h3 className="m-guide-card-title"><Link href={guidePath(slug)}>{guide.title}</Link></h3><p className="m-body">{guide.description}</p></li>;
            })}</ul>
          </div>
        </section>

        <section id="about" className={`m-wrap ${styles.about}`} aria-labelledby="lp-about-title">
          <h2 id="lp-about-title">About Meritously</h2>
          <div>
            <p>Meritously is a free scholarship search and planning tool. Compare awards, estimate how long each application will take and keep track of your results.</p>
            <p>Some colleges consider you when you apply for admission. Other awards require a separate form or a nomination. Check the provider’s official terms before starting.</p>
            <div><Link href="/for-counselors">Resources for counselors</Link><a href="mailto:hello@meritously.com">Contact us</a></div>
          </div>
        </section>
        <section id="updates" className="lp-section lp-updates" aria-labelledby="lp-updates-title">
          <div className="m-wrap">
            <div className="lp-updates-panel">
              <div>
                <h2 id="lp-updates-title" className="lp-section-title">Deadlines, delivered weekly.</h2>
                <p className="m-body">Get a short list of awards and approaching deadlines in your inbox.</p>
                <p className="m-fine">Already saving awards? <Link href="/settings/notifications" className="lp-inline-link">Set up deadline reminders.</Link></p>
              </div>
              <div><NewsletterForm /></div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
