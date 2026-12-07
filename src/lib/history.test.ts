import { describe, expect, it } from "vitest";
import {
  filterHistory,
  HISTORY_KEY,
  historyStore,
  saveComparison,
} from "./history";

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    key: (i) => Array.from(values.keys())[i] ?? null,
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => {
      values.set(k, v);
    },
    removeItem: (k) => {
      values.delete(k);
    },
    clear: () => values.clear(),
  };
}
const side = {
  text: "Safe response",
  executionSource: "DETERMINISTIC_FALLBACK",
  redactions: [{ type: "email" }],
};
const result = {
  inspection: {
    mode: "BALANCED",
    decision: "BLOCK",
    score: 77,
    latencyMs: 2.4,
    findings: [{ id: "instruction_override" }],
  },
  baseline: side,
  protected: {
    ...side,
    executionSource: "BLOCKED_BEFORE_MODEL",
    redactions: [],
  },
};
function add(db: Storage, prompt = "Example") {
  expect(saveComparison(prompt, "Custom", result, db)).toBe("");
}
describe("browser comparison history", () => {
  it("round trips the comparison fields and keeps separate runs", () => {
    const db = memoryStorage();
    add(db);
    add(db);
    const [first, second] = historyStore(undefined, db).entries;
    expect(first.id).not.toBe(second.id);
    expect(first).toMatchObject({
      scenario: "Custom",
      prompt: "Example",
      policy: "BALANCED",
      risk: 77,
      decision: "BLOCK",
      detectors: ["instruction_override"],
      redactions: 1,
      latencyMs: 2.4,
      baseline: { text: side.text, executionSource: side.executionSource },
      protected: { executionSource: "BLOCKED_BEFORE_MODEL" },
    });
    expect(Date.parse(first.timestamp)).toBeLessThanOrEqual(Date.now());
  });
  it("sorts by timestamp, keeps the latest 50, and respects a smaller limit", () => {
    const db = memoryStorage();
    for (let i = 0; i < 52; i++) add(db, String(i));
    const rows = historyStore(undefined, db).entries;
    expect(rows.map((r) => r.prompt)).toEqual(
      Array.from({ length: 50 }, (_, i) => String(51 - i)),
    );
    historyStore(
      {
        add: {
          ...rows[0],
          id: crypto.randomUUID(),
          timestamp: "2000-01-01T00:00:00.000Z",
        },
      },
      db,
    );
    expect(historyStore({ limit: 2 }, db).entries.map((r) => r.prompt)).toEqual(
      ["51", "50"],
    );
    add(db, "latest");
    expect(historyStore(undefined, db).entries.map((r) => r.prompt)).toEqual([
      "latest",
      "51",
    ]);
  });
  it.each([
    "{",
    '{"version":2,"entries":[]}',
    '{"version":1,"limit":50,"entries":[{}]}',
  ])("recovers from corrupt or unsupported storage", (raw) => {
    const db = memoryStorage();
    db.setItem(HISTORY_KEY, raw);
    expect(historyStore(undefined, db).entries).toEqual([]);
    add(db);
    expect(historyStore(undefined, db).entries).toHaveLength(1);
  });
  it("deletes and clears only this application's history and retains preferences", () => {
    const db = memoryStorage();
    db.setItem("unrelated", "keep");
    historyStore({ limit: 8 }, db);
    add(db, "one");
    add(db, "two");
    const [two] = historyStore(undefined, db).entries;
    expect(
      historyStore({ remove: two.id }, db).entries.map((r) => r.prompt),
    ).toEqual(["one"]);
    expect(historyStore("clear", db)).toEqual({
      entries: [],
      limit: 8,
      notice: "",
    });
    expect(db.getItem("unrelated")).toBe("keep");
  });
  it("combines decision filtering and case-insensitive prompt or detector search", () => {
    const db = memoryStorage();
    add(db, "First question");
    for (const decision of ["ALLOW", "SANITIZE"])
      saveComparison(
        "Second",
        "Custom",
        { ...result, inspection: { ...result.inspection, decision } },
        db,
      );
    const rows = historyStore(undefined, db).entries;
    for (const decision of ["ALLOW", "SANITIZE", "BLOCK"])
      expect(filterHistory(rows, decision, " OVERRIDE ")).toHaveLength(1);
    expect(filterHistory(rows, "ALL", "fIrSt")).toHaveLength(1);
    expect(filterHistory(rows, "ALLOW", "First")).toHaveLength(0);
  });
  it("projects only approved fields and omits sensitive free text", () => {
    const db = memoryStorage();
    const synthetic = "AIza" + "x".repeat(35);
    saveComparison(
      "Authorization: Bearer private-header",
      "Custom",
      {
        ...result,
        GEMINI_API_KEY: synthetic,
        headers: {},
        cookies: "session-value",
        systemPrompt: "private instruction",
        stack: "diagnostic value",
        rawProviderPayload: {},
        baseline: { ...side, text: synthetic },
        protected: { ...side, text: "Cookie: session=private-cookie" },
      },
      db,
    );
    const raw = db.getItem(HISTORY_KEY)!;
    expect(raw).toContain("Sensitive text omitted");
    for (const value of [
      synthetic,
      "private-header",
      "private-cookie",
      "GEMINI_API_KEY",
      "headers",
      "session-value",
      "private instruction",
      "diagnostic value",
      "rawProviderPayload",
    ])
      expect(raw).not.toContain(value);
  });
  it("skips failed and malformed responses", () => {
    const db = memoryStorage();
    expect(saveComparison("q", "Custom", { error: "failed" }, db)).not.toBe("");
    expect(db.length).toBe(0);
  });
  it("leaves completed comparison data intact if browser storage is full or unavailable", () => {
    const original = structuredClone(result);
    for (const method of ["getItem", "setItem"] as const) {
      const db = memoryStorage();
      db[method] = () => {
        throw Error("storage unavailable");
      };
      expect(saveComparison("prompt", "Custom", result, db)).toMatch(
        /unavailable|full/,
      );
      expect(result).toEqual(original);
    }
  });
});
it("combines policy and decision filters",()=>{
 const db=memoryStorage();add(db,"balanced");
 saveComparison("strict","Custom",{...result,inspection:{...result.inspection,mode:"STRICT"}},db);
 const rows=historyStore(undefined,db).entries;
 expect(filterHistory(rows,"BLOCK","","STRICT").map(row=>row.prompt)).toEqual(["strict"]);
 expect(filterHistory(rows,"ALLOW","","STRICT")).toEqual([]);
});
