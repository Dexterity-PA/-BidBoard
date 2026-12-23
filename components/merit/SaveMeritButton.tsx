"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useAuth } from "@clerk/nextjs";
import { isMeritSaved, saveMerit } from "@/app/actions/merit";

export default function SaveMeritButton({ slug }: { slug: string }) {
  const { userId } = useAuth();
  // Reset immediately on account changes and client-side navigation.
  return userId ? <AccountSaveButton key={userId + ":" + slug} slug={slug} /> : null;
}

function AccountSaveButton({ slug }: { slug: string }) {
  const [saved, setSaved] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let active = true;
    // Server Actions authenticate each POST. No personal data goes into the page cache.
    isMeritSaved(slug).catch(() => false).then(value => {
      if (active) setSaved(value);
    });
    return () => { active = false; };
  }, [slug]);

  if (saved === null) {
    return <button type="button" className="m-btn m-btn-ghost" disabled>Checking tracker…</button>;
  }

  if (saved) {
    return (
      <Link prefetch={false} href="/tracker" className="m-btn m-btn-ghost">
        Saved. Open tracker
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        className="m-btn m-btn-ghost"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            try {
              const res = await saveMerit(slug);
              if (res.ok) setSaved(true);
              else setError(res.error ?? "Could not save. Try again.");
            } catch {
              setError("Could not save this award. Try again.");
            }
          })
        }
      >
        {pending ? "Saving…" : "Save to tracker"}
      </button>
      {error && (
        <p className="m-fine" role="alert" style={{ color: "var(--m-red)" }}>
          {error}
        </p>
      )}
    </>
  );
}
