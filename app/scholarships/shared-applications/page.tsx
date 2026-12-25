import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/merit/SiteChrome";
import { collectionStructuredData, pageMetadata, serializeJsonLd } from "@/lib/merit/seo";
import { FORMS_PATH } from "@/lib/merit/shared-forms";
import { directory } from "./data";
import { FormFinder } from "./Finder";
import styles from "./forms.module.css";

const title = "Scholarships with a shared application";
const total = directory.reduce((sum, row) => sum + row.count, 0);
const description = "Compare " + total.toLocaleString("en-US") + " scholarships across " + directory.length +
  " applications. Find programs by state and deadline, check extra requirements and plan which awards to pursue together.";
export const metadata = pageMetadata(FORMS_PATH, title + " | Meritously", description);

export default function FormsPage() {
  const schema = collectionStructuredData(FORMS_PATH, title, description,
    directory.map(row => ({name: row.provider, path: row.path})));
  return <div className="m-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: serializeJsonLd(schema)}} />
    <SiteHeader />
    <main className={"m-main m-wrap m-directory " + styles.wrap}>
      <nav className="m-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <Link href="/scholarships">Scholarships</Link> / <span aria-current="page">Shared applications</span>
      </nav>
      <header className={styles.head}>
        <h1>{title}</h1>
        <p>Start with one form. See which awards it covers, who can apply and where you’ll need a separate essay or submission.</p>
      </header>
      <FormFinder rows={directory} />
    </main>
    <SiteFooter />
  </div>;
}
