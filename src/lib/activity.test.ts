import { expect, it, vi } from "vitest";
import { activity, shortPrompt } from "./activity";
import { historyStore, HISTORY_KEY, type HistoryRecord } from "./history";
import { subscribeHistory, HISTORY_CHANGE } from "./useHistoryRecords";
const day = 86400000,
  now = Date.UTC(2026, 11, 7);
function row(
  i: number,
  decision: HistoryRecord["decision"] = "ALLOW",
  risk = 0,
): HistoryRecord {
  return {
    id: crypto.randomUUID(),
    timestamp: new Date(now - i * day).toISOString(),
    scenario: "Custom",
    prompt: "safe",
    detectors: [],
    risk,
    decision,
    policy: "BALANCED",
    redactions: 0,
    latencyMs: 1,
    baseline: { text: "result", executionSource: "LIVE_GEMINI" },
    protected: { text: "result", executionSource: "LIVE_GEMINI" },
  };
}
it("has zero counts and no invented decisions or categories", () => {
  expect(activity([], "All history", now, 0)).toEqual({
    total: 0,
    blocked: 0,
    benign: 0,
    mean: 0,
    recent: [],
    categories: [],
  });
});
it("aggregates actual decisions, risk and unique detector occurrences per record", () => {
  const rows = [
    row(0),
    row(1, "BLOCK", 90),
    row(2, "SANITIZE", 30),
    row(3, "ALLOW", 30),
  ];
  rows[1].detectors = ["policy_bypass", "policy_bypass"];
  rows[2].detectors = ["policy_bypass"];
  expect(activity(rows, "All history", now, 0)).toMatchObject({
    total: 4,
    blocked: 1,
    benign: 1,
    mean: 37.5,
    categories: [["policy_bypass", 2]],
  });
});
it("filters every range and orders the newest five", () => {
  const rows = [8, 3, 5, 0, 6, 1, 4, 2].map((i) => row(i));
  for (const [range, count] of [
    ["Last 24 hours", 2],
    ["Current session", 1],
    ["Last 7 days", 7],
    ["All history", 8],
  ] as const)
    expect(activity(rows, range, now, now - 100).total).toBe(count);
  expect(
    activity(rows, "All history", now, 0).recent.map((r) =>
      Date.parse(r.timestamp),
    ),
  ).toEqual([0, 1, 2, 3, 4].map((i) => now - i * day));
  expect(Array.from(shortPrompt("🙂".repeat(200)))).toHaveLength(70);
});
it("refreshes on successful add, retention, deletion, clear and external storage events; cleans up", () => {
  const target = new EventTarget() as Window;
  const values = new Map<string, string>();
  const db = {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
    length: 0, key: () => null, removeItem: (k:string) => values.delete(k), clear: () => values.clear(), } satisfies Storage;
  vi.stubGlobal("window", target);
  const totals: number[] = [];
  const stop = subscribeHistory(target, () =>
    totals.push(historyStore(undefined, db).entries.length),
  );
  try {
    const item = row(0);
    historyStore({ add: item }, db);
    historyStore({ limit: 2 }, db);
    historyStore({ remove: item.id }, db);
    historyStore("clear", db);
    for (const key of ["unrelated", HISTORY_KEY, null])
      target.dispatchEvent(Object.assign(new Event("storage"), { key }));
    stop();
    target.dispatchEvent(new Event(HISTORY_CHANGE));
    expect(totals).toEqual([1, 1, 0, 0, 0, 0]);
    expect(historyStore().notice).toMatch(/unavailable/);
  } finally {
    stop();
    vi.unstubAllGlobals();
  }
});
