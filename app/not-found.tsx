import Link from "next/link";
import AwardFinder from "@/components/merit/AwardFinder";
import { SiteHeader, SiteFooter } from "@/components/merit/SiteChrome";

export default function NotFound() {
  return (
    <div className="m-page">
      <SiteHeader />
      <main className="m-main m-wrap m-recovery">
        <div>
          <p className="m-eyebrow">Error 404</p>
          <h1>We couldn’t find that page.</h1>
          <p className="m-lede">Try searching for a scholarship by name or browse the full catalog.</p>
          <AwardFinder />
          <div className="m-discovery-links">
            <Link href="/scholarships">Browse scholarships</Link>
            <Link href="/tracker">Open my tracker</Link>
            <Link href="/">Go home</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
