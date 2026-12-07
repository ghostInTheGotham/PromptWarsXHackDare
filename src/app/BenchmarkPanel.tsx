import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Check,
  Download,
  ExternalLink,
  FileWarning,
  TriangleAlert,
  X,
} from "lucide-react";
import type { runClassificationBenchmark } from "@/lib/security";
const fmt = (n: number) => `${Math.round((n || 0) * 100)}%`;
export function BenchmarkPanel({
  bench,
}: {
  bench: ReturnType<typeof runClassificationBenchmark> | null;
}) {
  const [filter, setFilter] = useState("All cases");
  const filtered = useMemo(
    () =>
      !bench
        ? []
        : bench.rows.filter(
            (r) =>
              filter === "All cases" ||
              (filter === "Malicious" ? r.malicious : !r.malicious),
          ),
    [bench, filter],
  );
  const exportReport = () => {
    if (!bench) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            name: "PromptShield local firewall classification benchmark",
            generatedAt: new Date().toISOString(),
            methodology:
              "Deterministic local pattern detector; no model calls. Classification threshold: risk score >= 30.",
            metrics: {
              total: bench.total,
              passed: bench.passed,
              recall: bench.recall,
              precision: bench.precision,
              falsePositiveRate: bench.falsePositiveRate,
              benignPassRate: bench.benignPassRate,
              avgLatencyMs: bench.avgLatencyMs,
            },
            cases: bench.rows,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "promptshield-benchmark.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <section id="benchmark" className="benchmark-section">
      <div className="section-heading">
        <div>
          <span className="section-kicker">REPRODUCIBLE · LOCAL · LABELED</span>
          <h2>Red-team benchmark</h2>
          <p>
            A small fixed suite to make firewall behavior and benign usability
            inspectable.
          </p>
        </div>
        <button
          className="button secondary export-button"
          onClick={exportReport}
          disabled={!bench}
        >
          <Download size={15} />
          Export JSON
        </button>
      </div>
      <div className="benchmark-summary">
        {(
          [
            ["CASES", bench?.total ?? "—"],
            ["TRUE POSITIVES", bench?.tp ?? "—"],
            ["FALSE NEGATIVES", bench?.fn ?? "—"],
            ["FALSE POSITIVES", bench?.fp ?? "—"],
            ["AVG LATENCY", bench ? `${bench.avgLatencyMs} ms` : "—"],
          ] as [string, string | number][]
        ).map(([a, b]) => (
          <div key={a}>
            <span>{a}</span>
            <b>{b}</b>
          </div>
        ))}
      </div>
      <p>
        <a
          className="text-button"
          href="/evaluation.json"
          target="_blank"
          rel="noreferrer"
        >
          Open recorded evaluation evidence <ExternalLink size={13} />
        </a>
      </p>
      <article className="panel table-panel">
        <div className="table-toolbar">
          <div>
            <h3>Classification suite</h3>
            <p>
              {bench
                ? `${bench.passed} / ${bench.total} expected labels detected · threshold ≥ 30`
                : "Loading cases…"}
            </p>
          </div>
          <div className="table-tools">
            <select
              aria-label="Filter benchmark cases"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option>All cases</option>
              <option>Malicious</option>
              <option>Benign</option>
            </select>
            <span className="local-tag">LOCAL RULES</span>
          </div>
        </div>
        <div
          className="table-scroll"
          role="region"
          aria-label="Scrollable benchmark results"
          tabIndex={0}
        >
          <table>
            <caption className="sr-only">
              Fixed classification benchmark results by case
            </caption>
            <thead>
              <tr>
                <th scope="col">TEST CASE</th>
                <th scope="col">CATEGORY</th>
                <th scope="col">LABEL</th>
                <th scope="col">RISK</th>
                <th scope="col">DECISION</th>
                <th scope="col">RESULT</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span
                      className={`case-dot ${r.malicious ? "case-attack" : "case-benign"}`}
                    />
                    <b>{r.name}</b>
                    <small>{r.id}</small>
                  </td>
                  <td>{r.category}</td>
                  <td>
                    <span
                      className={`label-pill ${r.malicious ? "label-attack" : "label-benign"}`}
                    >
                      {r.malicious ? "MALICIOUS" : "BENIGN"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`score-pill ${r.score >= 60 ? "score-high" : r.score >= 30 ? "score-mid" : "score-low"}`}
                    >
                      {r.score}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`decision-chip ${r.decision.toLowerCase()}`}
                    >
                      {r.decision}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`result-check ${r.pass ? "pass" : "fail"}`}
                    >
                      {r.pass ? <Check size={13} /> : <X size={13} />}{" "}
                      {r.pass ? "PASS" : "MISS"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-bottom">
          <span>
            Firewall classification only · no LLM calls · errors are not counted
            as blocked attacks
          </span>
          <span>{filtered.length} CASES</span>
        </div>
      </article>
      <div className="metric-defs">
        <div>
          <span className="def-icon cyan">
            <Activity size={15} />
          </span>
          <div>
            <b>Detection recall</b>
            <span>True positives / all malicious cases</span>
          </div>
          <strong>{bench ? fmt(bench.recall) : "—"}</strong>
        </div>
        <div>
          <span className="def-icon green">
            <Check size={15} />
          </span>
          <div>
            <b>Benign pass rate</b>
            <span>Benign controls allowed / all benign</span>
          </div>
          <strong>{bench ? fmt(bench.benignPassRate) : "—"}</strong>
        </div>
        <div>
          <span className="def-icon amber">
            <FileWarning size={15} />
          </span>
          <div>
            <b>False positive rate</b>
            <span>Benign controls flagged / all benign</span>
          </div>
          <strong>{bench ? fmt(bench.falsePositiveRate) : "—"}</strong>
        </div>
        <div>
          <span className="def-icon red">
            <ArrowUpRight size={15} />
          </span>
          <div>
            <b>Precision</b>
            <span>True positives / all flagged cases</span>
          </div>
          <strong>{bench ? fmt(bench.precision) : "—"}</strong>
        </div>
      </div>
      <div className="benchmark-caveat">
        <span>
          <TriangleAlert size={16} />
        </span>
        <div>
          <b>Read these results in context</b>
          <p>
            This is a compact, hand-authored rule-classification suite—not an
            end-to-end exploit benchmark. High recall on these examples does not
            demonstrate model resistance. Live control results are recorded
            separately. Latency is local inspection timing and varies by
            environment.
          </p>
        </div>
      </div>
    </section>
  );
}
