"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useHistoryRecords } from "@/lib/useHistoryRecords";
import {
  activity,
  detectorName,
  ranges,
  relative,
  shortPrompt,
  type Range,
} from "@/lib/activity";
import "./overview.css";

function sessionStart() {
  const fallback = performance.timeOrigin;
  try {
    const key = "promptshield.session.start";
    const start = Number(sessionStorage.getItem(key));
    if (start > 0 && start <= Date.now()) return start;
    sessionStorage.setItem(key, String(fallback));
  } catch {
    /* Storage is optional. */
  }
  return fallback;
}
export function Overview({ navigate }: { navigate: (id: string) => void }) {
  const { saved } = useHistoryRecords();
  const [range, setRange] = useState<Range>("All history");
  const [clock, setClock] = useState(0);
  const [start, setStart] = useState(0);
  useEffect(() => {
    const origin = sessionStart();
    queueMicrotask(() => { setStart(origin); setClock(Date.now()); });
    const timer = window.setInterval(() => setClock(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const now = saved ? Math.max(Date.parse(saved.entries[0]?.timestamp ?? "") || 0, clock) : 0;
  const data = activity(saved?.entries ?? [], range, now, start);
  const { total, blocked, benign, mean, categories, recent } = data;
  const cards = [
    ["Prompts processed", total, "This browser", ""],
    [
      "Threats blocked",
      blocked,
      (total ? Math.round((100 * blocked) / total) : 0) + "% block rate",
      blocked ? "var(--red)" : "inherit",
    ],
    [
      "Benign requests allowed",
      benign,
      benign + " / " + total + " processed",
      "var(--green)",
    ],
    [
      "Average risk score",
      Number(mean.toFixed(1)),
      "out of 100",
      mean < 30 ? "var(--green)" : mean < 60 ? "var(--amber)" : "var(--red)",
    ],
  ];
  return (
    <div className="live-overview">
      <div className="section-heading">
        <div>
          <span className="section-kicker">
            Live activity · Stored in this browser
          </span>
          <h2>Firewall overview</h2>
        </div>
        <label>
          Time range{" "}
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as Range)}
          >
            {ranges.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="updated">
        {recent.length
          ? "Updated " + relative(recent[0].timestamp, now)
          : "No activity recorded"}
      </p>
      {saved?.notice && <p role="status">{saved.notice}</p>}
      <div className="metrics-grid">
        {cards.map(([title, value, note, color]) => (
          <article className="metric-card" key={title}>
            <div className="metric-head">{title}</div>
            <strong className="metric-number" style={{ color: String(color) }}>
              {value}
            </strong>
            <div className="metric-foot">{note}</div>
          </article>
        ))}
      </div>
      <div className="overview-grid">
        <article className="panel category-panel">
          <div className="panel-head">
            <h3>Threat detection in live activity</h3>
          </div>
          <div className="category-list">
            {categories.length ? (
              categories.map(([id, count]) => (
                <div className="category-row" key={id}>
                  <span>{detectorName(id)}</span>
                  <div className="bar-track" role="meter" aria-label={detectorName(id)+" detections"} aria-valuemin={0} aria-valuemax={total} aria-valuenow={count}>
                    <div
                      className="bar-fill"
                      style={{ width: (100 * count) / categories[0][1] + "%" }}
                    />
                  </div>
                  <b>
                    {count} · {Math.round((100 * count) / total)}%
                  </b>
                </div>
              ))
            ) : (
              <p>Run an attack scenario to populate live threat activity.</p>
            )}
          </div>
          <button
            className="panel-footnote text-button"
            onClick={() => navigate("benchmark")}
          >
            View fixed 30-case benchmark
          </button>
        </article>
        <article className="panel recent-panel">
          <div className="panel-head">
            <h3>Recent security decisions</h3>
            <Link className="text-button" href="/history">
              View all history
            </Link>
          </div>
          {recent.length ? (
            recent.map((r) => (
              <Link className="recent-row" href={"/history#" + r.id} key={r.id}>
                <div className="recent-info">
                  <b>
                    {r.scenario === "Custom"
                      ? shortPrompt(r.prompt)
                      : r.scenario}
                  </b>
                  <small>
                    {r.detectors.length
                      ? detectorName(r.detectors[0])
                      : "No signals"}{" "}
                    · {relative(r.timestamp, now)} · Risk {r.risk}/100 ·{" "}
                    {r.policy}
                  </small>
                </div>
                <span className={"decision-chip " + r.decision.toLowerCase()}>
                  {r.decision}
                </span>
              </Link>
            ))
          ) : (
            <div className="recent-row">
              No live activity yet{" "}
              <button
                className="text-button"
                onClick={() => navigate("attack")}
              >
                Run a test
              </button>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
