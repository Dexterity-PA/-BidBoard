import Link from "next/link";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import MeritouslyMark from "@/components/merit/LogoMark";
import { PRIORITY_PATH } from "@/lib/merit/priority-path";
import styles from "@/app/home-priority.module.css";

export function LogoMark({ className = "m-brand-mark" }: { className?: string }) {
  return <MeritouslyMark className={className} />;
}

export function SiteHeader() {
  return (
    <header className="m-header">
      <div className="m-wrap m-header-row">
        <Link href="/" className="m-brand" aria-label="Meritously home">
          <LogoMark />
          Meritously
        </Link>
        <nav className={`m-nav ${styles.navigation}`} aria-label="Main">
          <Link href="/scholarships" className="m-nav-link">
            Browse
          </Link>
          <Link href={PRIORITY_PATH} prefetch={false} className={`m-nav-link ${styles.prioritize}`}>Prioritize</Link>
          <Link href="/scholarships/by-state" className="m-nav-link m-wide-nav">By state</Link>
          <Link href="/scholarships/calendar" className={`m-nav-link ${styles.calendar}`}>Calendar</Link>
          <Link href="/scholarships/offer-calculator" className={`m-nav-link m-wide-nav ${styles.calculator}`}>Offer calculator</Link>
          <Link href="/blog" className={`m-nav-link ${styles.guides}`}>Guides</Link>
          <SignedOut>
            <Link href="/sign-in" className="m-nav-link">
              Sign in
            </Link>
            <Link href="/sign-up" className="m-btn m-btn-primary m-btn-sm">
              <span className="m-hide-sm-text">Get started</span>
              <span className="m-only-sm">Sign up</span>
            </Link>
          </SignedOut>
          <SignedIn>
            <Link href="/tracker" className="m-nav-link">
              My tracker
            </Link>
            <UserButton />
          </SignedIn>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="m-footer">
      <div className="m-wrap m-footer-row">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <LogoMark className="m-brand-mark" />
          Meritously
        </span>
        <nav className="m-footer-links" aria-label="Footer">
          <Link href="/scholarships">Browse</Link>
          <Link href="/scholarships/directory" prefetch={false}>Full directory</Link>
          <Link href="/scholarships/providers" prefetch={false}>Providers A–Z</Link>
          <Link href="/scholarships/updates" prefetch={false}>Recently checked</Link>
          <Link href={PRIORITY_PATH} prefetch={false}>Prioritize scholarships</Link>
          <Link href="/scholarships/outcomes" prefetch={false}>My time and results</Link>
          <Link href="/scholarships/application-kit" prefetch={false}>Application kit</Link>
          <Link href="/scholarships/application-planner" prefetch={false}>Application planner</Link>
          <Link href="/scholarships/by-state">Scholarships by state</Link>
          <Link href="/scholarships/calendar">Deadline calendar</Link>
          <Link href="/scholarships/offer-calculator">Offer calculator</Link>
          <Link href="/blog">Scholarship guides</Link>
          <Link href="/for-counselors">For counselors</Link>
          <Link href="/#about">About</Link>
          <Link href="/#updates">Email updates</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/security">Security</Link>
          <a href="mailto:hello@meritously.com">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
