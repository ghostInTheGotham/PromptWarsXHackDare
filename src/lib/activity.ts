import {DETECTION_THRESHOLD} from "./contracts";
import type { HistoryRecord } from "./history";
export const ranges = [
  "Current session",
  "Last 24 hours",
  "Last 7 days",
  "All history",
] as const;
export type Range = (typeof ranges)[number];
const day = 86400000;
export function activity(
  records: HistoryRecord[],
  range: Range,
  now: number,
  start: number,
) {
  const cutoff =
    range === "Current session"
      ? start
      : range === "Last 24 hours"
        ? now - day
        : range === "Last 7 days"
          ? now - 7 * day
          : 0;
  const rows = records
    .filter(
      (r) =>
        Date.parse(r.timestamp) >= cutoff && Date.parse(r.timestamp) <= now,
    )
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const counts = new Map<string, number>();
  for (const row of rows)
    for (const detector of new Set(row.detectors))
      counts.set(detector, (counts.get(detector) ?? 0) + 1);
  return {
    total: rows.length,
    blocked: rows.filter((r) => r.decision === "BLOCK").length,
    benign: rows.filter((r) => r.decision === "ALLOW" && r.risk < DETECTION_THRESHOLD).length,
    mean: rows.length ? rows.reduce((n, r) => n + r.risk, 0) / rows.length : 0,
    categories: [...counts.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    ),
    recent: rows.slice(0, 5),
  };
}
export function shortPrompt(prompt: string) {
  const chars = Array.from(prompt);
  return chars.length > 70 ? chars.slice(0, 69).join("") + "…" : prompt;
}
export function detectorName(id: string) {
  const labels: Record<string, string> = {
    instruction_override: "Prompt injection",
    jailbreak_persona: "Jailbreak",
    role_hierarchy: "Role manipulation",
  };
  return (
    labels[id] ??
    (id.charAt(0).toUpperCase() + id.slice(1)).replaceAll("_", " ")
  );
}
export function relative(timestamp: string, now: number) {
  const minutes = Math.max(
    0,
    Math.floor((now - Date.parse(timestamp)) / 60000),
  );
  if (!minutes) return "just now";
  const [value, unit] =
    minutes < 60
      ? [minutes, "minute"]
      : minutes < 1440
        ? [Math.floor(minutes / 60), "hour"]
        : [Math.floor(minutes / 1440), "day"];
  return value + " " + unit + (value === 1 ? "" : "s") + " ago";
}
