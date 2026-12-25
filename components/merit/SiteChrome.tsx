import Link from "next/link";
import { SignedIn, SignedOut, UserButton } from "./PublicAccount";
import MeritouslyMark from "@/components/merit/LogoMark";
import { PRIORITY_PATH } from "@/lib/merit/priority-path";
import MainNavigation from "./MainNavigation";
import styles from "./SiteChrome.module.css";

export function LogoMark({ className = "m-brand-mark" }: { className?: string }) {
  return <MeritouslyMark className={className} />;
}

function Wordmark() {
  return <Link href="/" className={styles.wordmark} aria-label="Meritously home">
    <LogoMark className={styles.mark} /><span>Meritously</span>
  </Link>;
}

export function SiteHeader() {
  return (
    <>
      <a href="#after-site-menu" className={styles.skip}>Skip navigation</a>
      <header className={`m-header ${styles.header}`}>
        <div className={`m-wrap ${styles.bar}`}>
          <Wordmark />
          <MainNavigation mobileAction={<SignedOut><Link prefetch={false} href="/sign-up" className={styles.mobileJoin}>Create a free account</Link></SignedOut>}>
            <SignedOut>
              <Link prefetch={false} href="/sign-in" className={styles.signin}>Sign in</Link>
              <Link prefetch={false} href="/sign-up" className={styles.join}>Get started</Link>
            </SignedOut>
            <SignedIn>
              <Link prefetch={false} href="/tracker" className={styles.tracker}>My tracker</Link>
              <UserButton />
            </SignedIn>
          </MainNavigation>
        </div>
      </header>
      <span id="after-site-menu" tabIndex={-1} className={styles.target} />
    </>
  );
}

const links = {
  Scholarships: [
    ["/scholarships", "Browse all awards"],
    ["/scholarships/by-state", "By state"],
    ["/scholarships/providers", "Providers A–Z"],
    ["/scholarships/shared-applications", "Shared applications"],
    ["/scholarships/updates", "Recently checked"],
    ["/scholarships/directory", "Full directory"],
  ],
  Planning: [
    [PRIORITY_PATH, "Prioritize scholarships"],
    ["/scholarships/calendar", "Deadline calendar"],
    ["/scholarships/application-planner", "Application planner"],
    ["/scholarships/application-kit", "Application kit"],
    ["/scholarships/outcomes", "My time and results"],
  ],
  Resources: [
    ["/blog", "Scholarship guides"],
    ["/scholarships/offer-calculator", "Offer calculator"],
    ["/for-counselors", "For counselors"],
    ["/#updates", "Email updates"],
  ],
  Meritously: [
    ["/#about", "About"],
    ["mailto:hello@meritously.com", "Contact"],
    ["/privacy", "Privacy"],
    ["/terms", "Terms"],
    ["/security", "Security"],
  ],
};

export function SiteFooter() {
  return (
    <footer className={`m-footer ${styles.footer}`}>
      <div className={`m-wrap ${styles.bottom}`}>
        <div><Wordmark /></div>
        <nav className={styles.directory} aria-label="Footer">
          {Object.entries(links).map(([group, items]) => (
            <div key={group}>
              <strong>{group}</strong>
              {items.map(([href, label]) => <Link key={href} href={href} prefetch={false}>{label}</Link>)}
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
