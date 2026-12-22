"use client";
import { useState } from "react";
export default function Search({ rows }) {
  const [q, set] = useState(""),
    [tag, select] = useState("");
  const matches = rows.filter(
    (r) =>
      (!tag || r.tag.split(" ").includes(tag)) &&
      (r.title + " " + r.description + " " + r.tag)
        .toLowerCase()
        .includes(q.toLowerCase().trim())
  );
  return (
    <>
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="search"
          aria-label="Search library"
          placeholder="Search stories and characters"
          value={q}
          onChange={(e) => set(e.target.value)}
          className="flex-1 border border-divider rounded-xl p-3"
        />
        <select
          aria-label="Genre or format"
          className="bg-bg-card rounded-xl p-3"
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All genres and formats</option>
          {[...new Set(rows.flatMap((r) => r.tag.split(" ")))].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {!matches.length && <p>No matches. Try a different genre.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map((r) => (
          <a
            key={r.path}
            href={r.path}
            className="rounded-2xl bg-bg-card p-5 border border-divider hover:border-primary"
          >
            <small className="uppercase tracking-wide text-primary">
              {r.tag}
            </small>
            <h2 className="font-bold text-lg my-2">{r.title}</h2>
            <p className="text-secondary-text">{r.description}</p>
          </a>
        ))}
      </div>
    </>
  );
}
