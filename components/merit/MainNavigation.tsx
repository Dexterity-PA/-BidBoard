"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { PRIORITY_PATH } from "@/lib/merit/priority-path";
import styles from "./SiteChrome.module.css";

const primary = [
  ["/scholarships", "Scholarships"],
  [PRIORITY_PATH, "Prioritize"],
  ["/scholarships/calendar", "Calendar"],
  ["/blog", "Guides"],
];
const groups = [
  { title: "Discover", items: [
    ["/scholarships?match=1", "Find matches"],
    ["/scholarships/by-state", "Browse by state"],
    ["/scholarships/providers", "Browse by provider"],
    ["/scholarships/updates", "Recently checked"],
    ["/scholarships/directory", "Full directory"],
  ] },
  { title: "Applications", items: [
    ["/scholarships/application-planner", "Application planner"],
    ["/scholarships/application-kit", "Application kit"],
    ["/scholarships/offer-calculator", "Offer calculator"],
    ["/scholarships/outcomes", "Time and results"],
    ["/for-counselors", "For counselors"],
  ] },
];

export default function MainNavigation({ children, mobileAction }: { children: ReactNode; mobileAction: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<"tools" | "menu" | null>(null);
  const root = useRef<HTMLElement>(null);
  const mobile = useRef<HTMLButtonElement>(null);
  const tools = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(null);
        (open === "menu" ? mobile : tools).current?.focus();
      }
    }
    const breakpoint = window.matchMedia?.("(max-width: 900px)");
    const close = () => setOpen(null);
    breakpoint?.addEventListener("change", close);
    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      breakpoint?.removeEventListener("change", close);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [open]);

  return <nav ref={root} className={styles.nav} aria-label="Main" onClick={event => {
    if ((event.target as HTMLElement).closest("a")) setOpen(null);
  }}>
    <button ref={mobile} type="button" className={styles.toggle} aria-label={open === "menu" ? "Close menu" : "Open menu"}
      aria-expanded={open === "menu"} aria-controls="site-links" onClick={() => setOpen(open === "menu" ? null : "menu")}>
      {open === "menu" ? <X size={22} /> : <Menu size={22} />}
    </button>
    <div className={styles.links} id="site-links" data-visible={open === "menu"}>
      {primary.map(([href, label]) =>
        <Link href={href} key={href} prefetch={false} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
      )}
      <button ref={tools} type="button" className={styles.tools} aria-expanded={open === "tools"} aria-controls="site-tools"
        onClick={() => setOpen(open === "tools" ? null : "tools")}>Tools <ChevronDown size={15} aria-hidden /></button>
      <div id="site-tools" className={styles.panel} data-visible={open === "tools"}>
        {groups.map(group => <div key={group.title}>
          <strong>{group.title}</strong>
          {group.items.map(([href, label]) => <Link href={href} key={href} prefetch={false}
            aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}
        </div>)}
      </div>
      {mobileAction}
    </div>
    <div className={styles.account} onFocus={() => setOpen(null)}>{children}</div>
  </nav>;
}
