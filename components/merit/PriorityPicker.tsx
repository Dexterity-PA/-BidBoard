"use client";

import { ChevronDown, Minus, Plus, Search, X } from "lucide-react";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { formatISODate, localToday } from "@/lib/merit/listing";
import { isIndividual, PRIORITY_LIMIT } from "@/lib/merit/priority-path";
import { buildQuickIndex, findAwards } from "@/lib/merit/quick-find";
import { normalizeSearch, type BrowseListing } from "@/lib/merit/search";
import styles from "./PriorityPicker.module.css";

export default function PriorityPicker({ rows, ids, onChange }: {
  rows: BrowseListing[];
  ids: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLUListElement>(null);
  const selections = useRef<HTMLUListElement>(null);
  const id = useId();
  const byId = useMemo(() => new Map(rows.map(row => [row.id, row])), [rows]);
  const index = useMemo(() => buildQuickIndex(rows.filter(isIndividual)), [rows]);
  const searching = normalizeSearch(query).length >= 2;
  const matches = searching ? findAwards(index, query, localToday()) : [];
  const full = ids.length >= PRIORITY_LIMIT;

  function toggle(awardId: string) {
    if (ids.includes(awardId)) {
      if (ids.length === 1) setExpanded(false);
      onChange(ids.filter(item => item !== awardId));
    } else if (!full) {
      onChange([...ids, awardId]);
    }
  }

  function resetSearch() {
    setQuery("");
    input.current?.focus();
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && query) {
      event.preventDefault();
      resetSearch();
      return;
    }
    const enter = event.key === "Enter" && event.target === input.current;
    if (!enter && event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = Array.from(results.current?.querySelectorAll<HTMLButtonElement>("button:enabled") ?? []);
    if (enter) {
      if (matches.length === 1) buttons[0]?.click();
      else buttons[0]?.focus();
      return;
    }
    const current = buttons.indexOf(event.target as HTMLButtonElement);
    const next = event.key === "ArrowDown" ? current + 1 : current === -1 ? buttons.length - 1 : current - 1;
    (buttons[next] ?? input.current)?.focus();
  }

  return (
    <div className={styles.picker}>
      <div onKeyDown={navigate} role="search" aria-label="Shortlist">
        <div className={styles.heading}>
          <label htmlFor={id}>Search awards</label>
          <span className={styles.count} role="status" aria-atomic="true">
            {ids.length} of {PRIORITY_LIMIT} selected
          </span>
        </div>
        <div className={styles.field}>
          <Search size={17} aria-hidden="true" />
          <input ref={input} id={id} type="search" autoComplete="off" maxLength={100}
            placeholder="Award, provider or ID" value={query} onChange={e => setQuery(e.target.value)}
            aria-controls={matches.length ? id + "-results" : undefined} aria-describedby={id + "-hint"} />
          {query && <button type="button" className={styles.icon} aria-label="Clear search" onClick={resetSearch}>
            <X size={16} aria-hidden="true" />
          </button>}
        </div>
        <div id={id + "-hint"} className={styles.hint} role="status">
          {full && <span className={styles.limit}>Remove an award to add another.</span>}
          {searching
            ? matches.length
              ? <span>{matches.length === 1 ? "1 match" : `Top ${matches.length} matches`} · Use ↑ and ↓ to choose<span className={styles.sr}>. Press Enter to add or remove. Escape clears the search.</span></span>
              : "No matches. Try a shorter name or an award ID."
            : query ? "Type at least two letters or numbers." : !ids.length && "Search to build your own shortlist."}
        </div>
        {matches.length > 0 && (
          <ul id={id + "-results"} className={styles.results} ref={results} aria-label="Matching awards">
            {matches.map(row => {
              const added = ids.includes(row.id);
              const action = added ? "Remove" : "Add";
              return (
                <li key={row.id}>
                  <button type="button" className={styles.result} data-added={added} disabled={full && !added}
                    aria-describedby={id + "-details-" + row.id}
                    aria-label={`${action} ${row.name} by ${row.provider} ${added ? "from" : "to"} shortlist`}
                    onClick={() => toggle(row.id)}>
                    <span className={styles.name}>{row.name}
                      <small>{row.provider} · <span id={id + "-details-" + row.id}>
                        {row.id}{row.deadlineDate && " · " + formatISODate(row.deadlineDate)}
                      </span></small>
                    </span>
                    <span className={styles.action}>{added ? <Minus size={14} /> : <Plus size={14} />}{action}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {ids.length > 0 && <>
        <div className={styles.tools}>
          <button type="button" className={styles.disclosure} aria-expanded={expanded}
            aria-controls={expanded ? id + "-selected" : undefined} onClick={() => setExpanded(!expanded)}>
            <ChevronDown size={16} aria-hidden="true" /> Selected awards
          </button>
          {expanded && <button type="button" className={styles.clear} onClick={() => {
            resetSearch();
            setExpanded(false);
            onChange([]);
          }}>Clear shortlist</button>}
        </div>
        {expanded && (
          <ul id={id + "-selected"} ref={selections} className={styles.selections} aria-label="Selected awards">
            {ids.map((awardId, position) => {
              const row = byId.get(awardId);
              return (
                <li key={awardId}>
                  <span className={styles.name}>{row?.name ?? awardId}<small>{row?.provider}</small></span>
                  <button type="button" className={styles.icon}
                    aria-label={`Remove ${row ? row.name + " by " + row.provider : awardId} from shortlist`}
                    onClick={() => {
                      // Move focus before removing the current button from the document.
                      const buttons = selections.current?.querySelectorAll("button");
                      (buttons?.[position + 1] ?? buttons?.[position - 1] ?? input.current)?.focus();
                      toggle(awardId);
                    }}>
                    <X aria-hidden="true" size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </>}
    </div>
  );
}
