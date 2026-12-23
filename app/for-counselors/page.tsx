import Link from "next/link";
import CopyText from "@/components/merit/CopyText";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import { COUNSELOR_BLURB, COUNSELOR_DESCRIPTION, COUNSELOR_PATH, COUNSELOR_TITLE, STUDENT_PATHS } from "@/lib/merit/counselor-resources";
import { GUIDES, guidePath } from "@/lib/merit/blog";
import { LISTINGS } from "@/lib/merit/catalog";
import { PRIORITY_PATH, priorityPath } from "@/lib/merit/priority-path";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import { PLANNING_AWARDS, PLANNER_CHECKED_AT, PLANNER_PATH, planningDeadlineStatus } from "@/lib/merit/seasonal-planner";
import plannerStyles from "./SeasonalPlanner.module.css";

export const metadata = pageMetadata(COUNSELOR_PATH, COUNSELOR_TITLE, COUNSELOR_DESCRIPTION);
export const revalidate = 3600;

export default function CounselorResourcesPage() {
  const today = new Date().toISOString().slice(0, 10);
  const schema = {
    "@context": "https://schema.org", "@type": "CollectionPage", url: `${SITE_URL}${COUNSELOR_PATH}`,
    name: COUNSELOR_TITLE, description: COUNSELOR_DESCRIPTION,
    mainEntity: { "@type": "ItemList", itemListElement: STUDENT_PATHS.map((path, index) => ({ "@type": "ListItem", position: index + 1, name: path.title, url: `${SITE_URL}${guidePath(path.slug)}` })) },
  };
  return <div className="m-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
    <SiteHeader />
    <main className="m-main m-wrap m-guide-index">
      <header className="m-guide-index-head">
        <p className="m-eyebrow">For counselors, advisers and college-access organizations</p>
        <h1 className="m-guide-index-title">Scholarship resources you can share.</h1>
        <p className="m-lede">Help students choose which scholarship to start first. Compare the work each application needs with the time students have this week.</p>
        <p className="m-body">Explore {LISTINGS.length} scholarship and competition listings and {GUIDES.length} guides. Browsing, guides and downloads are free and don&apos;t require an account. Students can optionally create a free account to save awards and track application tasks.</p>
        <div className="m-guide-categories">
          <Link href={PRIORITY_PATH} className="m-btn m-btn-primary" prefetch={false}>Prioritize scholarships</Link>
          <Link href="/scholarships/directory" className="m-btn m-btn-ghost">Browse the directory</Link>
          <a href="#share" className="m-btn m-btn-ghost">Get sharing text</a>
          <a href="/resources/scholarship-starter-kit.txt" download className="m-btn m-btn-ghost">Download student checklist</a>
        </div>
      </header>
      <section id="seasonal-planner" className={plannerStyles.section} aria-labelledby="seasonal-planner-title">
        <div className={plannerStyles.intro}>
          <p className="m-eyebrow">Winter planning sheet</p>
          <h2 id="seasonal-planner-title" className="m-h2">January and February 2027 scholarship deadlines</h2>
          <p className="m-body">Choose from {PLANNING_AWARDS.length} examples for a student planning session. Use the <Link href="/blog/january-2027-scholarship-deadlines" className="m-guide-link">January guide</Link> to compare application stages or the <Link href="/blog/february-2027-scholarship-deadlines" className="m-guide-link">February guide</Link> to plan recommendation requests.</p>
          <p className="m-body">Sources checked <time dateTime={PLANNER_CHECKED_AT}>{new Date(PLANNER_CHECKED_AT).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}</time>. Date labels use UTC. Check the exact deadline, local time and full eligibility rules with the provider.</p>
        </div>
        <div className={plannerStyles.actions}>
          <a href="/for-counselors/seasonal-planner.csv" download className="m-guide-link">Download the filled-in planner (CSV)</a>
          <a href="/resources/scholarship-planning-activity.txt" download className="m-guide-link">Download the 20-minute activity</a>
          <CopyText text={`${SITE_URL}${PLANNER_PATH}`} label="Copy planning sheet link" fallback="Copy the page address and add #seasonal-planner." />
        </div>
        <p className="m-body">The CSV includes blank columns for your target date, next step and completion status. Keep completed student copies private. Downloaded copies do not update automatically.</p>
        <div className={plannerStyles.tableWrap} role="region" aria-label="Seasonal scholarship planning table, scroll horizontally on small screens" tabIndex={0}>
          <table className={plannerStyles.table}>
            <caption>Official deadlines and a practical first action</caption>
            <thead><tr><th scope="col">Opportunity</th><th scope="col">Published deadline</th><th scope="col">Who should check it</th><th scope="col">Start here</th></tr></thead>
            <tbody>{PLANNING_AWARDS.map((award) => <tr key={award.name}>
              <th scope="row"><Link href={`/scholarships/${award.listingSlug}`} className="m-guide-link">{award.name}</Link><span className={plannerStyles.note}>{award.cycle} · {award.amount}</span><a href={award.officialUrl} className="m-guide-link" aria-label={`Official rules for ${award.name}`}>Official rules</a></th>
              <td>{award.deadline}<span className={plannerStyles.note}>{planningDeadlineStatus(award.deadlineDate, today)}</span></td>
              <td>{award.audience}</td><td>{award.firstAction}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className="m-body">For a broader search, <Link href="/scholarships" className="m-guide-link">browse and filter the directory</Link>. Once an opportunity fits, use the provider&apos;s application route. These awards are not interchangeable, and meeting initial criteria does not guarantee an award.</p>
      </section>
      <section className="m-guide-category" aria-labelledby="student-paths-title">
        <h2 id="student-paths-title" className="m-h2">Choose a starting point</h2>
        <ul className="m-guide-cards">{STUDENT_PATHS.map((path) => <li key={path.slug} className="m-guide-card"><h3 className="m-guide-card-title"><Link href={guidePath(path.slug)}>{path.title}</Link></h3><p className="m-body">{path.description}</p></li>)}</ul>
      </section>
      <section className="m-counselor-activity" aria-labelledby="activity-title">
        <div>
          <p className="m-eyebrow">A 15-minute classroom activity</p>
          <h2 id="activity-title" className="m-h2">What would you do with one hour?</h2>
          <p className="m-body">Imagine a student has an hour after school. One application needs a teacher’s letter. Another needs an essay the student has already drafted. Which task should come first?</p>
          <p className="m-body">Use a fictional student for group discussions. <Link href={priorityPath([], 60)} className="m-guide-link" prefetch={false}>Start with a 60-minute plan</Link> without an account.</p>
        </div>
        <ol className="m-guide-list m-numbered-list">
          <li><strong>Pick two awards.</strong> Check the provider’s rules, deadline and what the money covers. Set aside any award the student cannot use.</li>
          <li><strong>Compare the work.</strong> Look at the estimated time for each application. Identify what the student has already finished and what depends on someone else.</li>
          <li><strong>Decide what comes first.</strong> A teacher may need several days to write a letter. The student could send the request today, then spend the rest of the hour revising the essay.</li>
          <li><strong>Set a target date.</strong> Write down one task and when to do it. If eligibility is unclear, start with a question for the provider.</li>
        </ol>
      </section>
      <section className="m-guide-tools" aria-labelledby="downloads-title"><div><h2 id="downloads-title" className="m-h2">Free tools for students</h2><p className="m-body">The spreadsheets open in Excel, Google Sheets and other spreadsheet apps. The checklist is a plain text file.</p></div><ul className="m-guide-list"><li><a href="/resources/scholarship-tracker.csv" className="m-guide-link" download>Scholarship deadline tracker</a></li><li><a href="/resources/award-comparison.csv" className="m-guide-link" download>Award comparison worksheet</a></li><li><a href="/resources/scholarship-starter-kit.txt" className="m-guide-link" download>Student search checklist</a></li></ul></section>
      <section id="share" className="m-guide-category m-counselor-share" aria-labelledby="share-title"><h2 id="share-title" className="m-h2">Ready for a newsletter or school resource page</h2><p className="m-body">Use or adapt this text. It describes the resource without implying that your organization endorses it.</p><p className="m-share-blurb">{COUNSELOR_BLURB}</p><CopyText text={COUNSELOR_BLURB} label="Copy sharing text" fallback="Copy isn't available. Select the sharing text above and copy it manually." /><p className="m-body">Page link: <a href={`${SITE_URL}${COUNSELOR_PATH}`} className="m-guide-link">{SITE_URL}{COUNSELOR_PATH}</a></p><CopyText text={`${SITE_URL}${COUNSELOR_PATH}`} label="Copy page link" fallback="Copy isn't available. Select the page link above and copy it manually." /></section>
      <section className="m-guide-category" aria-labelledby="review-title"><h2 id="review-title" className="m-h2">Before recommending an award</h2><ul className="m-guide-list"><li>Confirm current eligibility and deadlines on the provider&apos;s official website. Some catalog dates are unconfirmed or belong to an earlier cycle.</li><li>Check what the money covers and the requirements for renewing it. A large award does not necessarily cover the total cost of attendance.</li><li>Use the catalog as a research starting point. Meritously does not administer the listed awards or guarantee selection.</li><li>Review <Link href="/privacy" className="m-guide-link">the privacy policy</Link> and <Link href="/terms" className="m-guide-link">terms</Link> before introducing optional accounts in a school setting.</li></ul><p className="m-body">Found an error or a student need the guides don&apos;t address? <a href="mailto:hello@meritously.com" className="m-guide-link">Send feedback</a>.</p></section>
    </main><SiteFooter />
  </div>;
}
