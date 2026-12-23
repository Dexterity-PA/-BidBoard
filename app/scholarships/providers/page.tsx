import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/merit/SiteChrome";
import { LISTINGS } from "@/lib/merit/catalog";
import { collectionStructuredData, pageMetadata, serializeJsonLd } from "@/lib/merit/seo";
import { groupProviders } from "./provider-groups";
import ProviderDirectory from "./ProviderDirectory";
import styles from "./providers.module.css";

const path = "/scholarships/providers";
const title = "Scholarship providers A–Z";
const description = "Find scholarships by college, foundation or sponsor. Browse each provider’s merit awards and competitions, then check eligibility, deadlines and official sources.";
export const metadata = pageMetadata(path, `${title} | Meritously`, description);

export default function ProvidersPage() {
  const groups = groupProviders(LISTINGS);
  const schema = collectionStructuredData(path, title, description, groups.flatMap(group => group.listings));
  // Browser search only needs provider names and the fields rendered by each link.
  const providers = groups.map(({ name, initial, listings }) => ({
    name, initial, listings: listings.map(({ name, slug, type }) => ({ name, slug, type })),
  }));

  return (
    <div className="m-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      <SiteHeader />
      <main className="m-main m-wrap m-directory">
        <nav className={`m-crumb ${styles.crumb}`} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/scholarships">Scholarships</Link><span aria-hidden="true">/</span>
          <span aria-current="page">Providers</span>
        </nav>
        <header className={styles.header}>
          <h1 className="m-h2">{title}</h1>
          <p>Find a college, foundation or sponsor. Open a listing for eligibility, deadlines and official sources.</p>
        </header>
        <ProviderDirectory providers={providers} />
      </main>
      <SiteFooter />
    </div>
  );
}
