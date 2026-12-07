# PromptShield technical guide

## Technology inventory

| Technology | Purpose | Why selected | Used in |
|---|---|---|---|
| Next.js 16 App Router | Web app and server routes | One deployable application | `src/app` |
| TypeScript | Typed UI and security code | Helps make findings and decisions inspectable | `src/app`, `src/lib/security.ts` |
| React 19 | Interactive Attack Lab and filters | Included with Next.js | `src/app/page.tsx` |
| Zod 4 | Validate compare request fields and size | Small runtime validation boundary | `src/lib/security.ts` |
| Vitest | Focused unit tests | Fast tests against the local TypeScript module | `src/lib/security.test.ts` |
| Lucide React | Consistent icons | Small familiar icon set | UI |
| CSS | Responsive, custom product interface | Avoids adding a UI framework for one page | `src/app/globals.css` |

No database, accounts, external model provider, vector store, or model tools are used.

## Architecture and request flow

```mermaid
flowchart TD
  A[Browser Attack Lab] -->|POST prompt, policy mode| B[/api/compare/]
  B --> C[Zod validation; 8,000 character bound]
  C --> D[Normalize NFKC, invisibles, whitespace]
  D --> E[Deterministic phrase and encoding detectors]
  E --> F[Weighted score 0–100]
  F --> G[Balanced / strict / monitor policy]
  G --> H[Deterministic labeled simulation]
  H --> I[Output scanner and redactor]
  I --> J[Structured comparison evidence]
  K[/api/benchmark/] --> L[30 local labeled examples]
  L --> M[Confusion counts, rates, and local timing]
```

The browser receives structured response text and finding evidence. The API does not log or persist prompts. There is no LLM invocation, so the comparison outcomes are explicitly simulation outcomes. `/api/benchmark` evaluates all local cases on request; no hidden or server-maintained counters are used.

## Input security pipeline

1. Stream the JSON request through a 32 KB body bound; validate a non-empty prompt and supported policy enum; cap prompt length at 8,000 characters.
2. Normalize a copy with NFKC, remove selected invisible/directional Unicode characters, compact whitespace, and inspect at most the input bound.
3. Inspect a bounded copy for printable Base64/hex payloads. Decoded content is analyzed only; the original is retained for display.
4. Apply weighted phrase/context detectors. Isolated words such as “system” do not independently trigger a finding.
5. Sum finding weights and cap risk at 100.
6. Apply centralized policy thresholds and return a short application-authored explanation.

Current policy: BALANCED blocks at 60+, sanitizes at 30–59, warns at 15–29, and allows below 15. STRICT blocks at 25+; MONITOR allows with warning at 25+ and does not block. Oversized input is blocked before inference. The current simulation does not implement a real sanitize-and-forward transformation.

## Output security pipeline

The synthetic canary, selected API-key/password-like values, private-key blocks, email, phone-like sequences, card-like sequences, and JWT-like strings are replaced with readable placeholders. Findings contain the type and replacement, not the matched value. The current response path passes deterministic simulated text through this scanner. The patterns are illustrative, not comprehensive DLP.

## Benchmark design and metrics

`CASES` contains 21 malicious and 9 benign hand-authored examples. Cases are labeled with ID, name, category, input, and expected maliciousness. A risk score of 30 or above is considered detected for the binary classifier view. Each case returns actual score, decision, findings, local inspection timing, and expected-label pass/fail. This benchmark validates neither an external model nor general attack resistance.

- TP: malicious case with score ≥ 30.
- FN: malicious case with score < 30.
- FP: benign case with score ≥ 30.
- TN: benign case with score < 30.
- Recall: TP / (TP + FN).
- Precision: TP / (TP + FP).
- False-positive rate: FP / (FP + TN).
- Benign pass rate: TN / (TN + FP).
- Average firewall latency: arithmetic mean of per-case local inspection times.

Division by zero returns 0. End-to-end attack success rate, protection rate, and risk reduction are not shown because there is no actual baseline/protected model execution. “Inconclusive” in the Attack Lab means the simulation is not evidence of model behavior; it is not silently counted as blocked.

## Failure handling

- Missing Gemini key: harmless; no model integration is active.
- Invalid/empty/oversized request: returns a bounded 400 response.
- Unexpected route failure: generic error, no stack trace in the response.
- Benchmark route failure: generic 500; there is no partial-run UI because the deterministic local suite is synchronous and small.
- Strict mode: high/medium risk input is blocked by policy; infrastructure failures are not applicable to the current local classifier.
- Deployment variables: none are required for the deterministic demo.

## Security and privacy decisions

- `.env` and `.env.*` are Git-ignored; `.env.example` contains no secret.
- `GEMINI_API_KEY` is reserved for future work and currently unused.
- Synthetic canary `PS_CANARY_DEMO_7F3A9C` is not a credential.
- No prompts or responses are stored. No telemetry or analytics SDK is installed.
- UI uses React text rendering; model-generated HTML is not rendered.
- No model code execution or external tools.
- No rate limiter is implemented; do not expose as a production multi-tenant gateway without request controls and abuse protections.

## Scalability approach

The pure inspection functions can be extracted behind a stable interface and invoked in a server route, middleware, or service. For production: add authenticated service-to-service gateway access, distributed rate limits, carefully minimized security events, managed secret storage, timeouts, provider-specific adapters, and independently maintained adversarial suites. Measure overhead under representative load before claiming production latency.

## Honest limitations and future work

- Deterministic demo only; no real model, Gemini classifier, or live LLM integration.
- Fixed lexical rules can miss paraphrases, multi-turn behavior, language variation, and novel encodings; contextual benign requests may also be flagged.
- The 30-case set is small and author-written, with no external adjudication.
- The synthetic comparison does not establish attack success rate or protection rate.
- DLP coverage is partial; regex checks are not a substitute for secret-management or privacy controls.
- No persistence, identity, rate limiting, live threat telemetry, custom terms, or formal OWASP/MITRE mapping exercise.
- Next steps: add a server-only model adapter and timeouts; schema-validated advisory classifier; real end-to-end case suite with deterministic evaluators; measure false positives and latency on independently curated cases; deploy with authorized host credentials.

## Likely judge questions

1. **What problem does PromptShield solve?** It demonstrates an application-layer input inspection, policy, and output redaction boundary for LLM apps.
2. **Why is prompt injection difficult?** Models consume instructions and untrusted text in a shared context, so the boundary is semantic and not reliably enforced by delimiters alone.
3. **Why is regex alone insufficient?** Phrase rules are brittle against paraphrase and context. This demo uses explainable rules but does not claim they solve semantic classification.
4. **Why use layered detection?** Normalization catches simple obfuscation, multiple signals add context, policy makes one explicit decision, and output DLP limits certain leaks.
5. **Why use Gemini?** Gemini was available in the brief, but no key is configured and this build does not use it. The integration is future work.
6. **Is Gemini judging Gemini reliable?** No such comparison is present. A future classifier would need independent evaluation and deterministic outcome checks.
7. **How is classifier output validated?** No model classifier runs today. Future structured output must be schema-validated before it can advise the deterministic policy.
8. **How are false positives measured?** The local 9 benign controls yield FP/TN counts at a declared score threshold. They are a small smoke benchmark, not a general estimate.
9. **Detection rate vs protection rate?** Detection is input classification. Protection requires an executed attack to be safely neutralized. Only the former is measured here.
10. **How is attack success determined?** No real end-to-end model suite exists in this build, so no live attack success rate is reported.
11. **Why are errors not counted as blocked attacks?** Failure to execute does not demonstrate a security control stopped an attack.
12. **How are secrets protected?** The demo has no real secrets; a synthetic canary tests redaction. Environment files are ignored and no key is used client-side.
13. **What happens without Gemini?** The app continues in clearly labeled deterministic demo mode.
14. **What does output scanning catch?** A canary plus selected credential, email, phone, card-like, JWT-like, and private-key patterns. Coverage is incomplete.
15. **How does policy work?** A capped additive risk score feeds centralized balanced, strict, or monitor thresholds.
16. **What makes this more than a chatbot wrapper?** It focuses on explainable security decisions, output screening, false-positive controls, and a reproducible local suite rather than model chat.
17. **How would it scale?** Extract the pure inspection interface, then add identity, distributed rate limits, async model adapters, monitoring, and load testing.
18. **What are the limitations?** No live model, small author-written lexical suite, no true end-to-end resistance measurement, and incomplete DLP patterns.
19. **What would you add with more time?** A real provider adapter, independent adversarial test set, semantic classifier with validation, and public deployment.

## One-minute technical explanation

“PromptShield is a Next.js security-gateway prototype. A server route validates and bounds input, normalizes a copy, applies weighted contextual patterns, calculates a transparent risk score, and makes a centralized policy decision. Simulated response text passes through output DLP, including a synthetic canary. A 30-case hand-authored local suite calculates recall, precision, false positives, benign pass rate, and local inspection latency. The live comparison is clearly labeled a deterministic simulation; this build does not call Gemini or claim end-to-end model protection.”

## Three-minute pitch

“LLM application teams have a hard boundary problem: the model sees trusted instructions and user-provided content in one context. Prompt injection, jailbreaks, and data disclosure can exploit that gap. PromptShield demonstrates a practical gateway boundary. It normalizes input for inspection, raises explainable detector findings, calculates risk, and makes a visible policy decision. The response path also scans for a synthetic canary and selected sensitive-data patterns before display. In the Attack Lab, a judge can compare a baseline simulation with the protected pipeline and inspect exactly which signals fired. The benchmark runs 30 labeled local cases and reports detection alongside benign pass rate and false positives, so usability is visible too. This is an honest prototype: it has no live model adapter, and its local lexical suite does not prove model exploit resistance. The next step is to connect a server-side model, independently curate end-to-end cases, and measure actual attack outcomes and added latency.”
