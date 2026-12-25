"use client";

import Link from "next/link";
import { ACTIVITIES, FIELDS } from "@/lib/merit/interests";
import { SCHOOL_USE, schoolUse, schoolUses, type SchoolUse } from "@/lib/merit/college-use";
import { browseIndex, filterRows, sortResults, PAGE_SIZE as PAGE } from "@/lib/merit/browse-results";
import CalendarDownload from "./CalendarDownload";
import { ChevronDown, Download, Link2, ListOrdered, X } from "lucide-react";
import { downloadResults } from "@/lib/merit/export-results";
import { useMemo, useState } from "react";
import { useProfileSnapshot } from "./useProfileSnapshot";
import { useLocalDate } from "./useLocalDate";
import ProfileForm from "@/components/merit/ProfileForm";
import { AwardComparisonProvider, AwardComparisonTray, AwardWork, CompareAwardButton } from "@/components/merit/AwardComparison";
import comparisonStyles from "./AwardComparison.module.css";
import styles from "./CatalogBrowser.module.css";
import { PRIORITY_LIMIT, priorityPath } from "@/lib/merit/priority-path";
import {
  EMPTY_PROFILE, STATES,
  clearProfile,
  hasProfile,
  matchListing,
  saveProfile,
  type MatchResult,
  type Profile,
} from "@/lib/merit/match";
import {
  STATUS_LABEL,
  TYPE_LABEL,
  daysUntil,
  hasUpcomingListedDate,
  monthDay,
  stateTags,
} from "@/lib/merit/listing";
import { MATERIAL_OPTIONS, ELIG_OPTIONS, HOW_OPTIONS, SIZE_OPTIONS, TYPE_ORDER, DEADLINE_WINDOWS, searchPath, type TypeFilter, type Sort, type TopicOption, type BrowserInitial, type BrowseListing as MeritListing } from "@/lib/merit/search";
import { SITE_URL } from "@/lib/merit/site";

const TYPE_TAB: Record<TypeFilter, string> = {
  all: "Everything",
  "college-program": "College programs",
  scholarship: "Outside awards",
  competition: "Competitions",
};

export default function CatalogBrowser({
  listings,
  initial, topics = [], todayUTC, pendingCount,
}: {
  pendingCount?: number;
  topics?: TopicOption[];
  todayUTC?: string;
  listings: MeritListing[];
  initial: BrowserInitial;
}) {
  const [q, setQ] = useState(initial.q ?? "");
  const [field, setField] = useState(initial.field);
  const [activity, setActivity] = useState(initial.activity);
  const [use, setUse] = useState<SchoolUse | undefined>(initial.use);
  const [type, setType] = useState<TypeFilter>(initial.type ?? "all");
  const [month, setMonth] = useState(initial.month ?? "");
  const [days, setDays] = useState(initial.days ?? 0);
  const [material, setMaterial] = useState(initial.material ?? "");
  const [renewable, setRenewable] = useState(initial.renewable ?? false);
  const [dated, setDated] = useState(initial.dated ?? false);
  const [how, setHow] = useState(initial.how ?? "");
  const [size, setSize] = useState(initial.size ?? 0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [elig, setElig] = useState(initial.elig ?? "");
  const [state, setState] = useState(initial.state ?? "");
  const [includeNeed, setIncludeNeed] = useState(initial.includeNeed ?? false);
  const [hideClosed, setHideClosed] = useState(initial.hideClosed ?? true);
  const [sort, setSort] = useState<Sort>(initial.sort ?? "deadline");
  const [topic, setTopic] = useState(initial.topic ?? "");
  const [copy, setCopy] = useState<{ url: string; ok: boolean } | null>(null);
  const sharedUrl = SITE_URL + searchPath({ renewable, dated, material, days, q, type, use, field, activity, size, month, elig, how, state, topic, includeNeed, hideClosed, sort });
  async function copySearch() {
    try {
      await navigator.clipboard.writeText(sharedUrl);
      setCopy({ url: sharedUrl, ok: true });
    } catch {
      setCopy({ url: sharedUrl, ok: false });
    }
  }
  const [expanded, setExpanded] = useState<{ rows: MeritListing[]; limit: number } | null>(null);
  const local = useLocalDate(todayUTC ?? "");
  const pending = pendingCount !== undefined;
  const today = pending ? todayUTC ?? local : local;
  const saved = useProfileSnapshot();
  const storedProfile = useMemo<Profile | null>(() => saved ? JSON.parse(saved) : null, [saved]);
  // Keep edits in memory when browser storage is unavailable.
  const [editedProfile, setProfile] = useState<Profile | null>();
  const profile = pending ? null : editedProfile === undefined ? storedProfile : editedProfile;
  const [editingOverride, setEditing] = useState<boolean>();
  const editing = !pending && (editingOverride ?? Boolean(initial.match && saved !== null && !profile));
  const [onlyMatches, setOnlyMatches] = useState(true);

  const verdicts = useMemo(() => {
    const m = new Map<string, MatchResult>();
    if (profile) for (const l of listings) m.set(l.id, matchListing(l, profile));
    return m;
  }, [listings, profile]);

  const states = useMemo(
    () => Array.from(new Set(listings.flatMap(stateTags))).sort(),
    [listings],
  );

  const months = useMemo(() => {
    const keys = new Set(listings.flatMap((l) => l.deadlineDate && (!hideClosed || !today || l.deadlineDate >= today) ? [l.deadlineDate.slice(0, 7)] : []));
    if (month) keys.add(month);
    return Array.from(keys).sort();
  }, [listings, hideClosed, today, month]);
  const index = useMemo(() => browseIndex(listings), [listings]);
  const wanted = MATERIAL_OPTIONS.find(option=>option.value===material);
  const filteredListings = useMemo(() => filterRows(listings, index, {
    q, type, use, field, activity, size, elig, how, state, month, days, topic, material, hideClosed, includeNeed, dated, renewable,
  }, today), [listings, index, q, type, use, field, activity, size, elig, how, state, month, days, topic, material, hideClosed, includeNeed, dated, renewable, today]);

  const results = useMemo(() => sortResults(filteredListings.filter(l =>
    !(profile && onlyMatches && verdicts.get(l.id)?.verdict === "no")
  ), today, sort), [filteredListings, sort, profile, onlyMatches, verdicts, today]);
  const count = pendingCount ?? results.length;
  const priorityRows = results.slice(0, PRIORITY_LIMIT);

  // Start from the first page whenever the result set changes.
  const limit = expanded?.rows === results ? expanded.limit : PAGE;

  const hiddenByProfile = useMemo(
    () => (profile ? filteredListings.filter((l) => verdicts.get(l.id)?.verdict === "no").length : 0),
    [filteredListings, profile, verdicts],
  );

  function clearAll() {
    setQ("");
    setTopic("");
    setField(undefined);
    setActivity(undefined);
    setSort("deadline");
    setType("all");
    setUse(undefined);
    setMonth("");
    setDays(0);
    setDated(false);
    setRenewable(false);
    setMaterial("");
    setHow("");
    setSize(0);
    setElig("");
    setState("");
    setIncludeNeed(false);
    setHideClosed(true);
    setOnlyMatches(false);
  }

  const activeFilters = [
    { label: field && FIELDS[field], clear: () => setField(undefined) },
    { label: activity && ACTIVITIES[activity], clear: () => setActivity(undefined) },
    { label: use && SCHOOL_USE[use].badge, clear: () => setUse(undefined) },
    { label: type === "all" ? "" : TYPE_TAB[type], clear: () => setType("all") },
    { label: topics.find(t => t.slug === topic)?.title, clear: () => setTopic("") },
    { label: month && monthLabel(month), clear: () => setMonth("") },
    { label: size ? SIZE_OPTIONS.find(o => o.value === size)?.label : "", clear: () => setSize(0) },
    { label: how && HOW_OPTIONS.find(o => o.value === how)?.label, clear: () => setHow("") },
    { label: elig && ELIG_OPTIONS.find(o => o.value === elig)?.label, clear: () => setElig("") },
    { label: state && STATES.find(([code]) => state === code)?.[1], clear: () => setState("") },
    { label: renewable && "Renewable awards", clear: () => setRenewable(false) },
    { label: dated && "Confirmed upcoming dates", clear: () => setDated(false) },
    { label: wanted?.value && wanted.label, clear: () => setMaterial("") },
    { label: includeNeed && "Including merit + need", clear: () => setIncludeNeed(false) },
    { label: !hideClosed && !days && !dated && "Including past dates", clear: () => setHideClosed(true) },
  ].filter(item => item.label);

  return (
    <AwardComparisonProvider listings={listings} pending={pending}>
    <div className="m-browse">
      <aside className="m-filters" aria-label="Filters">
        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="q">
            Search
          </label>
          <div className="m-filter-search">
            <svg className="m-filter-search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
              <circle cx="8.75" cy="8.75" r="5.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="m12.5 12.5 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              id="q"
              maxLength={100}
              className="m-input"
              type="search"
              placeholder="Award, college or topic"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>

        <fieldset className="m-filter-group m-school-use" aria-describedby="use-help">
          <legend className="m-filter-label">Where you can use it</legend>
          <button type="button" className="m-clear" aria-label="All college choices"
            aria-pressed={!use} onClick={() => setUse(undefined)}>All</button>
          <div className="m-seg">
            {schoolUses.map(key => (
              <button type="button" key={key} className="m-seg-btn"
                aria-pressed={use === key} onClick={() => setUse(use === key ? undefined : key)}>
                {SCHOOL_USE[key].label}
              </button>
            ))}
          </div>
          <p id="use-help" aria-live="polite">{use ? SCHOOL_USE[use].detail :
            "General scholarships let you choose among eligible colleges."}</p>
        </fieldset>

        <div className="m-compact-tools">
        <button
          type="button"
          className="m-btn m-btn-ghost m-filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls="filter-body"
          onClick={() => setFiltersOpen((o) => !o)}
        >
          <svg className="m-filters-toggle-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
            <path d="M3 5h14M3 15h14M7 2v6m6 4v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span>{filtersOpen ? "Hide filters" : "Show filters"}</span>
          <svg className="m-filters-toggle-chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
            <path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
          {!profile && !editing && <button className="m-btn m-btn-primary" type="button" onClick={() => setEditing(true)}>Find matches</button>}
        </div>
        <div id="filter-body" className={`m-filters-body${filtersOpen ? " m-filters-body-open" : ""}`}>
        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="field">Major or career</label>
          <select id="field" className="m-select" value={field ?? ""} onChange={e => setField((e.target.value || undefined) as BrowserInitial["field"])}>
            <option value="">All fields</option>
            {Object.entries(FIELDS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="activity">Extracurricular activity</label>
          <select id="activity" className="m-select" value={activity ?? ""} onChange={e => setActivity((e.target.value || undefined) as BrowserInitial["activity"])}>
            <option value="">All activities</option>
            {Object.entries(ACTIVITIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          {(field || activity) && <p className="m-muted">Includes sponsor preferences. Check which criteria are required.</p>}
        </div>
        {topics.length > 0 && <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="topic">Collection</label>
          <select id="topic" className="m-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">All collections</option>
            {topics.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
          </select>
        </div>}
        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="month">Deadline month</label>
          <select id="month" className="m-select" value={month} onChange={(e) => { setMonth(e.target.value); setDays(0); }}>
            <option value="">Any month</option>
            {months.map((key) => <option key={key} value={key}>{monthLabel(key)}</option>)}
          </select>
        </div>
        <fieldset className="m-filter-group">
          <legend className="m-filter-label">Type</legend>
          <div className="m-seg">
            {TYPE_ORDER.map((t) => (
              <button
                key={t}
                type="button"
                className="m-seg-btn"
                aria-pressed={type === t}
                onClick={() => setType(t)}
              >
                {TYPE_TAB[t]}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="size">
            Award size
          </label>
          <select
            id="size"
            className="m-select"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          >
            {SIZE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="how">
            How you apply
          </label>
          <select id="how" className="m-select" value={how} onChange={(e) => setHow(e.target.value)}>
            {HOW_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="elig">
            Who can apply
          </label>
          <select id="elig" className="m-select" value={elig} onChange={(e) => setElig(e.target.value)}>
            {ELIG_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="state">
            State-specific awards
          </label>
          <select id="state" className="m-select" value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">All, including national</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {STATES.find(([code]) => code === s)?.[1] ?? s}
              </option>
            ))}
          </select>
        </div>

        <div className="m-filter-group">
          <label className="m-filter-label" htmlFor="material">Application materials</label>
          <select id="material" className="m-select" value={material} onChange={e => setMaterial(e.target.value)}>
            {MATERIAL_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <fieldset className="m-filter-group m-filter-options">
          <legend className="m-filter-label">Show</legend>
          <label className="m-toggle">
            <input type="checkbox" checked={dated} onChange={e => setDated(e.target.checked)} />
            <span>Confirmed upcoming dates only<small>Source checked within 90 days</small></span>
          </label>
          <label className="m-toggle">
            <input type="checkbox" checked={renewable} onChange={e=>setRenewable(e.target.checked)} />
            <span>Renewable awards<small>Review the renewal terms with the provider</small></span>
          </label>
          <label className="m-toggle">
            <input type="checkbox" disabled={dated || !!days} checked={dated || !!days || hideClosed} onChange={(e) => setHideClosed(e.target.checked)} />
            <span>Hide awards whose listed dates have passed</span>
          </label>
          <label className="m-toggle">
            <input type="checkbox" checked={includeNeed} onChange={(e) => setIncludeNeed(e.target.checked)} />
            <span>
              Merit + need awards
              <small>Also consider financial need</small>
            </span>
          </label>
        </fieldset>

        <button type="button" className="m-clear" onClick={clearAll}>
          Clear all filters
        </button>
        </div>
      </aside>

      <section aria-label="Scholarship results">
        {editing ? (
          <ProfileForm
            initial={profile ?? EMPTY_PROFILE}
            onCancel={() => setEditing(false)}
            onSave={(p) => {
              saveProfile(p);
              setProfile(hasProfile(p) ? p : null);
              setOnlyMatches(true);
              setEditing(false);
            }}
          />
        ) : profile ? (
          <div className="m-matchbar">
            <span>
              {onlyMatches
                ? `Based on your answers, we’ve hidden ${hiddenByProfile} ${hiddenByProfile === 1 ? "award" : "awards"} that may not fit. Check each award’s full requirements.`
                : "Showing all awards, including ones that may not fit your answers."}
            </span>
            <span className="m-matchbar-actions">
              <button type="button" className="m-clear" onClick={() => setOnlyMatches((v) => !v)}>
                {onlyMatches ? "Show all" : "Only my matches"}
              </button>
              <button type="button" className="m-clear" onClick={() => setEditing(true)}>
                Edit profile
              </button>
              <button
                type="button"
                className="m-clear"
                onClick={() => {
                  clearProfile();
                  setProfile(null);
                }}
              >
                Clear
              </button>
            </span>
          </div>
        ) : null}
        <div className={styles.quick}>
          <div className="m-deadline-options" role="group" aria-label="Upcoming primary deadlines">
            {DEADLINE_WINDOWS.map(windowDays => <button key={windowDays} type="button" aria-pressed={days === windowDays}
              onClick={() => { setDays(days === windowDays ? 0 : windowDays); setMonth(""); }}>
              Next {windowDays} days
            </button>)}
          </div>
          {!profile && !editing && <button type="button" className="m-btn m-btn-primary m-matchbar-empty" onClick={() => setEditing(true)}>
            Get my matches
          </button>}
        </div>
        {days > 0 && <p className="m-fine m-date-caption">Only primary dates in the next {days} days, including today. Check the exact cutoff with the provider.{" "}
          <button className="m-clear" type="button" onClick={() => setDays(0)}>Remove date range</button>
        </p>}
        {activeFilters.length > 0 && <div className="m-active-filters" role="group" aria-label="Active filters">
          {activeFilters.map(({label, clear}, i) => <button key={i} type="button" onClick={clear} aria-label={`Remove filter ${label}`}>
            {label} <X size={14} aria-hidden="true" />
          </button>)}
        </div>}
        <div className={styles.resultTools}>
          <div className="m-results-bar">
            <span role="status" aria-atomic="true">
              {count === 1 ? "1 listing" : `${count.toLocaleString("en-US")} listings`}
              {month && (
                <>
                  {" "}
                  with primary dates in {monthLabel(month)}.{" "}
                  <button type="button" className="m-clear" onClick={() => setMonth("")}>
                    Show all months
                  </button>
                </>
              )}
            </span>
            <label>
              <span className="m-filter-label" style={{ marginRight: 8 }}>
                Sort
              </span>
              <select className="m-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="deadline">Soonest due</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>
          </div>

          <div className={styles.tools}>
            {pending ? (
              <button type="button" className={styles.prioritize} disabled>
                <ListOrdered size={16} aria-hidden="true" />Prioritize results
              </button>
            ) : priorityRows.length > 0 && (
              <Link className={styles.prioritize} href={priorityPath(priorityRows.map(row => row.id))} prefetch={false}>
                <ListOrdered size={16} aria-hidden="true" />
                Prioritize {results.length > PRIORITY_LIMIT && "first "}{priorityRows.length} {priorityRows.length === 1 ? "result" : "results"}
              </Link>
            )}
            <details className={styles.share}>
              <summary>Share or export <ChevronDown size={14} aria-hidden /></summary>
              <div className="m-share-search">
                <button type="button" className="m-clear" onClick={copySearch}><Link2 size={15} aria-hidden="true" />Copy search link</button>
                {results.length > 0 && <button type="button" className="m-clear" onClick={() => downloadResults(results, today)}
                  title="Download all filtered listings with their dates and official links"><Download size={15} aria-hidden="true" />Download CSV</button>}
                <span className="m-fine" aria-live="polite">
                  {copy?.url === sharedUrl ? (copy.ok ? "Link copied" : "Select the link below to copy it") : "Links exclude profile answers"}
                </span>
                {copy?.url === sharedUrl && !copy.ok && <input className="m-input" readOnly aria-label="Search link" value={sharedUrl} onFocus={(e) => e.target.select()} />}
              </div>
              {!pending && results.length > 0 && <CalendarDownload rows={results} today={today} />}
            </details>
          </div>
        </div>
        {pending && <p className="m-fine">Loading all awards and filters…</p>}
        <AwardComparisonTray />

        {results.length === 0 ? (
          <div className="m-empty">
            <p className="m-body">No awards match these filters. Try clearing one to see more.</p>
            {(hideClosed || !includeNeed || (profile && onlyMatches)) && q.trim() && (
              <button type="button" className="m-btn m-btn-primary m-btn-sm" onClick={() => {
                clearAll();
                setQ(q);
                setHideClosed(false);
                setIncludeNeed(true);
              }}>
                Search the full directory
              </button>
            )}
            <button type="button" className="m-btn m-btn-ghost m-btn-sm" onClick={clearAll}>
              Clear all filters
            </button>
          </div>
        ) : (
          <ul className="m-rows">
            {results.slice(0, limit).map((l) => (
              <li key={l.id} className={comparisonStyles.catalogRow}>
                <Row l={l} today={today} verdict={verdicts.get(l.id)} />
                <div className={comparisonStyles.catalogRowAction}>
                  <CompareAwardButton listing={l} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {results.length > limit && (
          <div style={{ display: "flex", justifyContent: "center", paddingTop: 20 }}>
            <button type="button" className="m-btn m-btn-ghost" onClick={() => setExpanded({ rows: results, limit: limit + PAGE })}>
              Show {Math.min(PAGE, results.length - limit)} more of {results.length - limit}
            </button>
          </div>
        )}
      </section>
    </div>
    </AwardComparisonProvider>
  );
}

function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function DateBlock({ iso, today, emptyLabel = "No confirmed date", pastLabel = "Date passed" }: { iso: string | null; today: string | null; emptyLabel?: string; pastLabel?: string }) {
  if (!iso) return <div className="m-date m-date-none">{emptyLabel}</div>;
  const { month, day } = monthDay(iso);
  const left = today ? daysUntil(iso, today) : null;
  const past = left !== null && left < 0;
  return (
    <div className={`m-date${past ? " m-date-past" : ""}`}>
      <div className="m-date-month">{month}</div>
      <div className="m-date-day">{day}</div>
      {left !== null && (
        <div className={`m-date-left${left >= 0 && left <= 14 ? " m-date-soon" : ""}`}>
          {left < 0 ? pastLabel : left === 0 ? "Today" : left === 1 ? "1 day" : `${left} days`}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ l }: { l: MeritListing }) {
  if (l.status !== "mixed-need" && l.status !== "directory") return null;
  const cls = l.status === "mixed-need" ? "m-badge-need" : "m-badge-dir";
  return <span className={`m-badge ${cls}`}>{STATUS_LABEL[l.status]}</span>;
}

function Row({
  l,
  today,
  verdict,
}: {
  l: MeritListing;
  today: string | null;
  verdict?: MatchResult;
}) {
  const hint = l.hint;
  return (
    <Link prefetch={false} href={`/scholarships/${l.slug}`} className={`m-row ${comparisonStyles.listingLink}`}>
      <DateBlock iso={l.deadlineDate} today={today} pastLabel={today && hasUpcomingListedDate(l, today) ? "Earlier date" : "Date passed"} />
      <div className="m-row-main">
        <span className="m-row-provider">{l.provider}</span>
        <span className="m-row-name">{l.name}</span>
        <span className="m-row-value">{l.value}</span>
        <AwardWork listing={l} />
        {today && l.deadlineDate && l.deadlineDate < today && hasUpcomingListedDate(l, today) && <span className="m-fine">Earlier milestone shown. Check later rounds and any prior-application requirement.</span>}
      </div>
      <div className="m-row-side">
        <StatusBadge l={l} />
        <span className="m-badge">{(l.type === "competition" && schoolUse(l) === "unknown") || l.status === "directory"
          ? TYPE_LABEL[l.type] : SCHOOL_USE[schoolUse(l)].badge}</span>
        {hint && <span className="m-badge m-badge-gold">{hint}</span>}
        {verdict?.verdict === "check" && (
          <span className="m-badge m-badge-watch" title={`Confirm: ${verdict.reasons.join("; ")}`}>
            Check eligibility
          </span>
        )}
        {verdict?.verdict === "no" && (
          <span className="m-badge" title={verdict.reasons.join("; ")}>
            {verdict.reasons[0]}
          </span>
        )}
      </div>
    </Link>
  );
}
