"use client";

import { reportPageError } from "@/lib/health/client";
import { useEffect } from "react";
import Link from "next/link";

import { SiteFooter, SiteHeader } from "@/components/merit/SiteChrome";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportPageError("app");
    console.error("[Meritously] Runtime error:", error);
  }, [error]);

  return (
    <div className="m-page">
      <SiteHeader />
      <main className="m-main m-wrap m-recovery">
        <div>
          <h1>We couldn’t load this page.</h1>
          <p className="m-lede">Try loading it again, or go back to the homepage.</p>
          {error.digest && <p className="m-fine">Reference {error.digest}</p>}
          <div className="m-hero-actions">
            <button onClick={reset} className="m-btn m-btn-primary">Try again</button>
            <Link href="/" className="m-btn m-btn-ghost">Go home</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
