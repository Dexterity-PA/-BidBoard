"use client";

import Link from "next/link";
import { ArrowLeft, ChevronRight, Copy, Search } from "lucide-react";
import { useRef, useState } from "react";
import styles from "./essay-library.module.css";

export interface Essay {
  id: number | string;
  title: string | null;
  archetype: string | null;
  wordCount: number | null;
  prompt: string | null;
  content: string | null;
  createdAt: Date | string | null;
}

function Details({ essay }: { essay: Essay }) {
  const date = essay.createdAt ? new Date(essay.createdAt) : null;
  const info = [
    essay.archetype && essay.archetype !== "other" ? essay.archetype.replace(/_/g, " ") : null,
    essay.wordCount != null ? essay.wordCount.toLocaleString("en-US") + (essay.wordCount === 1 ? " word" : " words") : null,
    date && Number.isFinite(date.valueOf()) ? date.toLocaleDateString("en-US", {
      month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
    }) : null,
  ];
  return <span className={styles.meta}>{info.filter(Boolean).join(" · ")}</span>;
}

function EssayReader({ essay }: { essay: Essay }) {
  const [message, setMessage] = useState("");
  async function copyEssay() {
    if (!essay.content) return;
    try {
      await navigator.clipboard.writeText(essay.content);
      setMessage("Essay copied.");
    } catch {
      setMessage("Select the essay text and copy it manually.");
    }
  }
  return (
    <article className={styles.article} aria-labelledby="essay-title">
      <h2 id="essay-title">{essay.title || "Untitled essay"}</h2>
      <Details essay={essay} />
      {essay.prompt && <div className={styles.prompt}><h3>Original prompt</h3>{essay.prompt}</div>}
      {essay.content ? (
        <>
          <div className={styles.actions}>
            <button className="m-btn m-btn-ghost m-btn-sm" onClick={copyEssay}>
              <Copy aria-hidden size={15} /> Copy essay
            </button>
            <span role="status">{message}</span>
          </div>
          <p className={styles.text}>{essay.content}</p>
        </>
      ) : <p className="m-body">This essay has no saved text.</p>}
    </article>
  );
}

export function EssayEngineClient({ essays }: { essays: Essay[] }) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<Essay["id"] | null>(null);
  const [reading, setReading] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const active = useRef<HTMLButtonElement>(null);
  const q = search.toLowerCase().trim();
  const results = essays.filter((essay) =>
    [essay.title, essay.prompt, essay.archetype?.replace(/_/g, " ")].some(
      value => value?.toLowerCase().includes(q)
    ) || !q
  );
  const current = results.find(essay => essay.id === selectedId) ?? results[0];

  function open(id: Essay["id"]) {
    setSelectedId(id);
    setReading(true);
    requestAnimationFrame(() => {
      if (back.current?.offsetWidth) {
        back.current.focus();
        back.current.scrollIntoView({ block: "center" });
      }
    });
  }

  return (
    <div className={styles.library} data-reading={reading && !!current}>
      <div className="m-tracker-head">
        <h1>My essays</h1>
        {essays.length > 0 && <Link className="m-btn m-btn-primary" href="/essays/new">Add essay</Link>}
      </div>
      {essays.length === 0 ? (
        <div className={styles.empty}>
          <p className="m-body">Save an essay with its original prompt so you can find it for another application.</p>
          <Link className="m-btn m-btn-primary" href="/essays/new">Add your first essay</Link>
        </div>
      ) : (
        <div className={styles.layout}>
          <section className={styles.index} aria-label="Saved essays">
            <label className={styles.search}>
              <Search size={17} aria-hidden />
              <input type="search" className="m-input" aria-label="Search essays" placeholder="Search essays"
                value={search} onChange={event => { setReading(false); setSearch(event.target.value); }} />
            </label>
            <p role="status" className={styles.count}>{results.length} {results.length === 1 ? "essay" : "essays"}</p>
            {results.length ? (
              <ul>
                {results.map(essay => (
                  <li key={essay.id}>
                    <button type="button" ref={current === essay ? active : undefined}
                      aria-current={current === essay ? "true" : undefined} onClick={() => open(essay.id)}>
                      <strong>{essay.title || "Untitled essay"}</strong>
                      <Details essay={essay} />
                      <ChevronRight aria-hidden size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <button className="m-btn m-btn-ghost" onClick={() => setSearch("")}>Clear search</button>
            )}
          </section>
          {current && (
            <div className={styles.reader}>
              <button ref={back} className={styles.back} onClick={() => {
                setReading(false);
                requestAnimationFrame(() => active.current?.focus());
              }}>
                <ArrowLeft aria-hidden size={16} /> Back to essays
              </button>
              <EssayReader key={current.id} essay={current} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
