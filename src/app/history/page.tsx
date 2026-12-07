"use client";

import { POLICY_MODES } from "@/lib/contracts";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MAX_ENTRIES, filterHistory, historyStore } from "@/lib/history";
import "./history.css";
import { useHistoryRecords } from "@/lib/useHistoryRecords";

export default function HistoryPage() {
  const { saved, setSaved } = useHistoryRecords();
  const [query, setQuery] = useState("");
  const [policy, setPolicy] = useState("ALL");
  const [filter, setFilter] = useState("ALL");
  useEffect(() => {
    const reveal = () => {
      const entry = document.getElementById(window.location.hash.slice(1));
      if (entry instanceof HTMLDetailsElement) {
        entry.open = true;
        entry.scrollIntoView({ block: "center" });
      }
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [saved]);
  const rows = filterHistory(saved?.entries ?? [], filter, query, policy);
  return (
    <main className="history-page">
      <Link href="/#attack" className="text-button">
        ← Attack lab
      </Link>
      <h1>History</h1>
      <p>Stored only in this browser.</p>
      <div className="panel history-controls">
        <label>
          Search
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Prompt or detector name"
          />
        </label>
        <div className="policy-filter">
          <label htmlFor="history-policy">Policy</label>
          <select
            id="history-policy"
            value={policy}
            onChange={(e) => setPolicy(e.target.value)}
          >
            <option>ALL</option>
            {POLICY_MODES.map((mode) => (
              <option key={mode}>{mode}</option>
            ))}
          </select>
        </div>
        <label>
          Decision
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {[
              "ALL",
              "ALLOW",
              "SANITIZE",
              "BLOCK",
              "ALLOW_WITH_WARNING",
              "REVIEW",
            ].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Keep latest
          <select
            value={saved?.limit ?? MAX_ENTRIES}
            onChange={(e) =>
              setSaved(historyStore({ limit: Number(e.target.value) }))
            }
          >
            {Array.from({ length: MAX_ENTRIES }, (_, i) => (
              <option key={i + 1}>{i + 1}</option>
            ))}
          </select>
        </label>
        <button
          className="button secondary"
          disabled={!saved?.entries.length}
          onClick={() => {
            if (
              window.confirm(
                "Clear all comparison history stored in this browser?",
              )
            )
              setSaved(historyStore("clear"));
          }}
        >
          Clear history
        </button>
      </div>
      {saved?.notice && <p role="status">{saved.notice}</p>}
      {!saved ? (
        <p>Loading history…</p>
      ) : !rows.length ? (
        <p>
          {saved.entries.length
            ? "No comparisons match these filters."
            : "Completed Attack Lab runs will appear here."}
        </p>
      ) : (
        rows.map((row) => (
          <article key={row.id} className="panel history-card">
            <details id={row.id}>
              <summary>
                <time dateTime={row.timestamp}>
                  {new Date(row.timestamp).toLocaleString()}
                </time>
                <b>{row.scenario}</b>
                <strong>
                  {row.prompt.slice(0, 100)}
                  {row.prompt.length > 100 ? "…" : ""}
                </strong>
                <span className={"decision-chip " + row.decision.toLowerCase()}>
                  {row.decision}
                </span>
                <span>
                  Risk {row.risk}/100 · {row.policy}
                </span>
              </summary>
              <p>
                <b>{row.scenario}</b> · {row.latencyMs} ms input inspection ·{" "}
                {row.redactions} output redactions
              </p>
              <h3>User prompt</h3>
              <p>{row.prompt}</p>
              <h3>Detectors</h3>
              <p>{row.detectors.join(", ") || "None"}</p>
              {(["baseline", "protected"] as const).map((key) => (
                <section key={key}>
                  <h3>
                    {key === "baseline" ? "Baseline" : "Protected"} ·{" "}
                    {row[key].executionSource}
                  </h3>
                  <p>{row[key].text}</p>
                </section>
              ))}
            </details>
            <button
              className="text-button"
              onClick={() => setSaved(historyStore({ remove: row.id }))}
            >
              Delete
            </button>
          </article>
        ))
      )}
    </main>
  );
}
