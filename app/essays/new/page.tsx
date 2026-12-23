"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import styles from "@/components/essay-library.module.css";

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export default function NewEssayPage() {
  const router = useRouter();
  const [title, setTitle]     = useState("");
  const [prompt, setPrompt]   = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const wordCount   = countWords(content);
  const wordCountOk = wordCount >= 50;
  const canSubmit   = title.trim() && prompt.trim() && content.trim() && wordCountOk && !loading;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/essays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, prompt, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      router.push("/essays");
    } catch {
      setError("Network error, please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.editor}>
      <Link href="/essays"><ArrowLeft size={16} aria-hidden /> My essays</Link>
      <h1>Add an essay</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Essay title
          <input type="text" className="m-input" required value={title} onChange={e => setTitle(e.target.value)} />
        </label>
        <label>
          Original prompt
          <textarea rows={3} className="m-input" required value={prompt} onChange={e => setPrompt(e.target.value)} />
        </label>
        <label>
          Your essay
          <textarea rows={10} className="m-input" required aria-describedby="word-count"
            value={content} onChange={e => setContent(e.target.value)} />
          <small id="word-count">{wordCount} {wordCount === 1 ? "word" : "words"}{!wordCountOk && " · Minimum 50 words"}</small>
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="m-btn m-btn-primary" disabled={!canSubmit}>
          {loading ? "Saving…" : "Save essay"}
        </button>
      </form>
    </div>
  );
}
