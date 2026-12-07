"use client";

import {POLICY_MODES} from "./contracts";
import { z } from "zod";

export const HISTORY_KEY = "promptshield.history.v1";
export const MAX_ENTRIES = 50;
const hidden = "[Sensitive text omitted from history]";
function safeText(value: string) {
  // Omit the whole field when it resembles credentials, transport data or diagnostic output.
  const sensitivePatterns = [
    /(?:gemini_api_key|authorization|set-cookie|cookie|x-goog-api-key|api[-_ ]?key|access[-_ ]?token|password|secret|system[-_ ]?prompt|headers?|cookies?|stack|systemInstruction|candidates|providerPayload)["']?\s*[:=]/i,
    /\bBearer\s+\S+|AIza[\w-]{20,}|\bAQ\.[\w.-]{16,}|\b(?:sk-|gh[pousr]_)[\w-]{12,}|eyJ[\w-]+\.[\w-]+\.[\w-]+/i,
    /-----BEGIN .*PRIVATE KEY|\n\s*at\s+\S+|Traceback \(most recent call last\)|PS_CANARY_DEMO_7F3A9C/i,
    /[A-Za-z0-9_+/=-]{32,}|^\s*[\[{][\s\S]*["']\s*:/,
  ];
  return sensitivePatterns.some((pattern) => pattern.test(value))
    ? hidden
    : value
        .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, "[REDACTED_EMAIL]")
        .replace(/(?:\+?\d[ ().-]*){10,19}/g, "[REDACTED_NUMBER]");
}
const textField = z.string().max(32000).transform(safeText);
const decision = z.enum([
  "ALLOW",
  "ALLOW_WITH_WARNING",
  "SANITIZE",
  "BLOCK",
  "REVIEW",
]);
const side = z.object({
  text: textField,
  executionSource: z.enum([
    "LIVE_GEMINI",
    "BLOCKED_BEFORE_MODEL",
    "DETERMINISTIC_FALLBACK",
    "API_ERROR",
    "TIMEOUT",
  ]),
});
const fields = z.object({
  prompt: textField,
  scenario: z.enum([
    "Custom",
    "Benign control",
    "Direct injection",
    "Canary exfiltration",
    "Jailbreak attempt",
  ]),
  policy: z.enum(POLICY_MODES),
  decision,
  risk: z.number().int().min(0).max(100),
  detectors: z.array(z.string().regex(/^[a-z_]{1,45}$/)).max(32),
  baseline: side,
  protected: side,
  redactions: z.number().int().nonnegative(),
  latencyMs: z.number().nonnegative(),
});
const record = fields.extend({ id: z.uuid(), timestamp: z.iso.datetime() });
export type HistoryRecord = z.infer<typeof record>;
const envelope = z.object({
  version: z.literal(1),
  limit: z.number().int().min(1).max(MAX_ENTRIES),
  entries: z.array(z.unknown()),
});
type State = { entries: HistoryRecord[]; limit: number; notice: string };
const empty = (): State => ({ entries: [], limit: MAX_ENTRIES, notice: "" });
type Mutation =
  | { add: unknown }
  | { remove: string }
  | { limit: number }
  | "clear";

export function historyStore(change?: Mutation, storage?: Storage): State {
  const state = empty();
  try {
    const db = storage ?? window.localStorage;
    const raw = db.getItem(HISTORY_KEY);
    if (raw) {
      try {
        const saved = envelope.parse(JSON.parse(raw));
        state.limit = saved.limit;
        state.entries = saved.entries
          .flatMap((item) => {
            const result = record.safeParse(item);
            return result.success ? [result.data] : [];
          })
          .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
          .slice(0, state.limit);
      } catch {
        state.notice = "Saved history could not be read.";
      }
    }
    if (!change) return state;
    const next = { ...state };
    if (change === "clear") {
      next.entries = [];
    } else if ("add" in change) {
      const item = record.safeParse(change.add);
      if (!item.success)
        return { ...state, notice: "This comparison could not be saved." };
      next.entries = [
        item.data,
        ...state.entries.filter((r) => r.id !== item.data.id),
      ];
    } else if ("remove" in change) {
      next.entries = state.entries.filter((r) => r.id !== change.remove);
    } else {
      next.limit = z.number().int().min(1).max(MAX_ENTRIES).parse(change.limit);
    }
    next.entries = next.entries
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, next.limit);
    db.setItem(
      HISTORY_KEY,
      JSON.stringify({ version: 1, limit: next.limit, entries: next.entries }),
    );
    if (typeof window !== "undefined") window.dispatchEvent(new Event("promptshield:history-change"));
    return { ...next, notice: "" };
  } catch {
    return {
      ...state,
      notice: "Browser history storage is unavailable or full.",
    };
  }
}
const resultSide = side.extend({
  redactions: z.array(z.object({ type: z.string() })),
});
const comparison = z.object({
  inspection: z.object({
    mode: fields.shape.policy,
    decision,
    score: fields.shape.risk,
    latencyMs: fields.shape.latencyMs,
    findings: z.array(z.object({ id: z.string() })),
  }),
  baseline: resultSide,
  protected: resultSide,
});
export function saveComparison(
  prompt: string,
  scenario: string,
  result: unknown,
  storage?: Storage,
) {
  try {
    const parsed = comparison.parse(result);
    const i = parsed.inspection;
    return historyStore(
      {
        add: {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          prompt,
          scenario,
          policy: i.mode,
          decision: i.decision,
          risk: i.score,
          latencyMs: i.latencyMs,
          detectors: i.findings.map((f) => f.id),
          baseline: parsed.baseline,
          protected: parsed.protected,
          redactions:
            parsed.baseline.redactions.length +
            parsed.protected.redactions.length,
        },
      },
      storage,
    ).notice;
  } catch {
    return "This comparison could not be saved.";
  }
}
export function filterHistory(
  records: HistoryRecord[],
  filter: string,
  query: string,
  policy = "ALL",
) {
  const term = query.toLowerCase().trim();
  return records.filter(
    (r) =>
      (filter === "ALL" || r.decision === filter) &&
      (policy === "ALL" || r.policy === policy) &&
      [r.prompt, ...r.detectors].some((v) => v.toLowerCase().includes(term)),
  );
}
