import AwardFinder from "@/components/merit/AwardFinder";
import Link from "next/link";
import { Folders, ArrowRight, ChevronRight, Clock3, GraduationCap, BadgeCheck, ArrowLeftRight, Globe2, Atom, Palette, MapPinned, CalendarDays, Calculator, Landmark, ListChecks } from "lucide-react";
import styles from "./home-priority.module.css";
import Campus from "@/components/merit/Campus";
import { featuredDeadlineGuide } from "@/lib/merit/blog-discovery";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import DeadlineBoard, { type BoardRow } from "@/components/merit/DeadlineBoard";
import NewsletterForm from "@/components/merit/NewsletterForm";
import ScholarshipTopics from "@/components/merit/ScholarshipTopics";
import { TOPIC_BY_TYPE, topicPath } from "@/lib/merit/topics";
import { priorityPath } from "@/lib/merit/priority-path";
import { serializeJsonLd, siteStructuredData } from "@/lib/merit/seo";
import { GUIDES, guidePath } from "@/lib/merit/blog";
import { LISTINGS, awardTier, coverageHint, maxDollars, type MeritListing } from "@/lib/merit/catalog";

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
  { type: "scholarship", label: "Scholarships" },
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
        <section className="lp-hero">
          <div className="m-wrap lp-hero-grid">
            <div className={`lp-hero-copy ${styles.intro}`}>
              <h1 className="lp-title">Scholarships <em>worth your time.</em></h1>
              <p className={`lp-sub ${styles.summary}`}>
                See what to apply for first based on eligibility, deadlines and estimated application time.
              </p>
              <section className={styles.budget} aria-labelledby="time-budget">
                <h2 id="time-budget"><Clock3 aria-hidden="true" size={20} />How much time do you have today?</h2>
                <div className={styles.durations}>
                  {[30, 60, 120].map((minutes) => (
                    <Link
                      key={minutes}
                      href={priorityPath([], minutes)}
                      prefetch={false}
                      aria-label={`Prioritize scholarships for ${minutes} minutes`}
                    >
                      <span>{minutes} min</span>
                      <ArrowRight size={17} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
                <p className="lp-caption">Free to use on this device. No sign-in required.</p>
              </section>
              <div className={styles.search}>
                <AwardFinder />
                <div className={`lp-actions ${styles.actions}`}>
                  <Link href="/scholarships?match=1" className="lp-match">Find my matches <ArrowRight aria-hidden="true" size={17} /></Link>
                  <Link href="/scholarships" className="lp-inline-link">Browse all {total.toLocaleString("en-US")} awards</Link>
                </div>
              </div>
            </div>
            <section className="lp-preview" aria-labelledby="lp-preview-title">
              <Campus />
              <div className="lp-feature">
                <h2 id="lp-preview-title">Featured awards</h2>
                <ul className="lp-preview-list">
                  {preview.map((listing) => (
                    <li key={listing.id}>
                      <Link href={`/scholarships/${listing.slug}`} className="lp-preview-award">
                        <span>
                          <span className="lp-preview-name">{listing.name}</span>
                          <span className="lp-preview-provider">{listing.provider}</span>
                        </span>
                        <span className="lp-preview-value">{valueLabel(listing) ?? "View details"}</span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </section>

        <nav className="m-wrap lp-quick" aria-label="Popular collections">
          {([
            ["Full tuition", "full-tuition-scholarships", GraduationCap],
            ["Automatic merit", "automatic-merit-scholarships", BadgeCheck],
            ["Transfer", "transfer-scholarships", ArrowLeftRight],
            ["International", "international-student-scholarships", Globe2],
            ["STEM", "stem-scholarships", Atom],
            ["Arts", "arts-scholarships", Palette],
          ] as const).map(([label, slug, Icon]) => (
            <Link key={slug} href={topicPath(slug)} prefetch={false}><Icon aria-hidden="true" size={18} />{label}</Link>
          ))}
        </nav>

        <nav className="m-wrap lp-toolbelt" aria-label="Scholarship planning tools">
          {([
            ["/scholarships/by-state", "Find local scholarships", "Explore all 50 states and D.C.", MapPinned],
            ["/scholarships/calendar", "Deadline calendar", "See which awards are due each day.", CalendarDays],
            ["/scholarships/application-planner", "Application planner", "Schedule each step and print a checklist.", ListChecks],
            ["/scholarships/providers", "Providers A–Z", "Find awards by college or sponsor.", Landmark],
            ["/scholarships/application-kit", "Application kit", "Group materials for up to eight awards.", Folders],
            ["/scholarships/offer-calculator", "Compare college offers", "Calculate costs after scholarships.", Calculator],
          ] as const).map(([href, heading, caption, Icon]) => (
            <Link key={href} href={href} prefetch={false}>
              <Icon aria-hidden="true" size={23} strokeWidth={1.7} />
              <span><strong>{heading}</strong><small>{caption}</small></span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <section className="lp-section" aria-labelledby="lp-next">
          <div className="m-wrap">
            <div className="lp-head">
              <div>
                <h2 id="lp-next" className="lp-section-title">Upcoming deadlines</h2>
              </div>
              <Link href="/scholarships/updates" prefetch={false} className="lp-head-link">Recent checks and RSS</Link>
              <Link href="/scholarships/calendar" className="lp-head-link">
                Open calendar
              </Link>
            </div>
            <DeadlineBoard rows={rows} show={5} initialToday={now.toISOString().slice(0, 10)} />
          </div>
        </section>

        <section className="lp-section" aria-labelledby="lp-browse">
          <div className="m-wrap lp-browse">
            <h2 id="lp-browse" className="lp-label">
              Browse
            </h2>
            <ul className="lp-links">
              {KINDS.map((k) => (
                <li key={k.type}>
                  <Link href={topicPath(TOPIC_BY_TYPE[k.type])}>
                    {k.label}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="lp-links">
              {months.map((m) => (
                <li key={m.key}>
                  <Link href={`/scholarships?month=${m.key}`}>
                    Due in {m.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-section" aria-labelledby="lp-topics-title">
          <div className="m-wrap">
            <div className="lp-head">
              <h2 id="lp-topics-title" className="lp-section-title">Explore all collections</h2>
              <Link href="/scholarships/directory" className="lp-head-link">Full directory</Link>
            </div>
            <ScholarshipTopics />
          </div>
        </section>

        <section className="lp-section" aria-labelledby="lp-guides-title">
          <div className="m-wrap">
            <div className="lp-head"><h2 id="lp-guides-title" className="lp-section-title">Make your next application easier</h2><Link href="/blog" className="lp-head-link">All scholarship guides</Link></div>
            <p className="m-body">Sharing with students or families? <Link href="/for-counselors" className="lp-inline-link">Use our free counselor resource kit</Link>.</p>
            <ul className="m-guide-cards">{[featuredDeadlineGuide(), "automatic-merit-scholarships", "compare-scholarship-offers"].map((slug) => {
              const guide = GUIDES.find((entry) => entry.slug === slug)!;
              return <li key={slug} className="m-guide-card"><p className="m-eyebrow">{guide.category}</p><h3 className="m-guide-card-title"><Link href={guidePath(slug)}>{guide.title}</Link></h3><p className="m-body">{guide.description}</p></li>;
            })}</ul>
          </div>
        </section>

        <section id="about" className="lp-section lp-about" aria-labelledby="lp-about-title">
          <div className="m-wrap lp-about-grid">
            <div>
              <h2 id="lp-about-title" className="lp-section-title">About Meritously</h2>
              <p>Compare college merit awards, outside scholarships and competitions. Use the time you have to decide what to tackle next.</p>
              <ol className="lp-how-steps">
                <li><h3>Find a few that fit</h3><p>Browse by award, deadline or interest. Answer four optional questions for a more focused list.</p></li>
                <li><h3>Choose where to start</h3><p>Use time estimates to plan your work. Check each provider’s official terms for eligibility, deadlines and required materials.</p></li>
                <li><h3>Keep track</h3><p>Save awards to your tracker, add notes and check off tasks as you go.</p></li>
              </ol>
              <p>
                Spot a mistake or have a question?{" "}
                <a href="mailto:hello@meritously.com" className="lp-inline-link">Get in touch.</a>
              </p>
            </div>
            <div>
              <h2 className="lp-section-title">Do I need a separate application?</h2>
              <p>It depends on the award. Look for how to apply in each listing.</p>
              <ul className="lp-how-steps lp-application-types">
                <li><h3>Automatic consideration</h3><p>The college considers you when you apply for admission. Check whether there&apos;s an earlier scholarship deadline.</p></li>
                <li><h3>Separate application</h3><p>You&apos;ll need to submit a scholarship application too. Leave time for any essays or recommendations it asks for.</p></li>
                <li><h3>School nomination</h3><p>Your school may need to nominate you before you can apply. Ask your counselor about the school&apos;s deadline.</p></li>
              </ul>
              <p><Link href="/scholarships" className="lp-inline-link">Browse awards by how you apply</Link></p>
            </div>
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
