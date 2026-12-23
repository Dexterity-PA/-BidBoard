import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/merit/seo";
import OfferCalculator from "./OfferCalculator";
import styles from "./calculator.module.css";

const path = "/scholarships/offer-calculator";
const title = "College financial aid offer calculator";
const description = "Compare two college financial aid offers. See your first-year net cost and total cost over two to six years with renewable and one-time scholarships.";
const url = SITE_URL + path;

export const metadata = pageMetadata(path, title + " | Meritously", description);

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage", "@id": url + "#webpage", url, name: title, description,
      isPartOf: { "@id": SITE_URL + "/#website" },
      publisher: { "@id": SITE_URL + "/#organization" },
      isAccessibleForFree: true, inLanguage: "en-US",
      breadcrumb: { "@id": url + "#breadcrumb" },
    },
    {
      "@type": "BreadcrumbList", "@id": url + "#breadcrumb",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Scholarships", item: SITE_URL + "/scholarships" },
        { "@type": "ListItem", position: 3, name: "Offer calculator", item: url },
      ],
    },
  ],
};

export default function OfferCalculatorPage() {
  return (
    <div className={`m-page ${styles.page}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      <SiteHeader />
      <main className="m-main">
        <div className="m-wrap">
          <nav className={`m-crumb ${styles.breadcrumb}`} aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <Link href="/scholarships">Scholarships</Link><span aria-hidden="true">/</span>
            <span aria-current="page">Offer calculator</span>
          </nav>
          <header className={styles.intro}>
            <h1 className="m-h2">{title}</h1>
            <p className="m-lede">
              Compare what two colleges would cost after grants and scholarships.
              See how the difference changes when an award ends.
            </p>
          </header>
          <OfferCalculator />
          <section className={styles.method} aria-labelledby="method-title">
            <h2 className="m-h3" id="method-title">How the calculator works</h2>
            <p>
              Each year starts with the same cost of attendance. We subtract the annual aid for the
              years you select and the one-time aid only in year one. We add the yearly net costs
              to get the total. Each year stops at $0, so extra aid never carries over.
            </p>
            <p>
              This estimate assumes the aid you enter can be combined and that you meet the renewal
              terms for the years selected. It excludes loans, work-study earnings and future price changes.
            </p>
            <div className={styles.links}>
              <Link href="/blog/compare-scholarship-offers">How to compare award letters</Link>
              <Link href="/blog/can-you-combine-scholarships">Can you combine scholarships?</Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
