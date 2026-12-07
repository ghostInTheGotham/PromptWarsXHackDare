# PromptShield — LLM Security Gateway

> A layered, measurable security gateway that reduces attack surface and limits the impact of prompt injection, jailbreaks, and sensitive data leakage.

This project was created in the PromptWars x HackDare development period. The Git repository is named `PromptWarsXHackDare`.

## Problem and solution

LLM applications mix trusted instructions with user and retrieved content. Prompt injection can try to change instruction priority or extract data from a model response. PromptShield demonstrates an application-layer gateway with normalized input inspection, weighted deterministic rules, a policy decision, and output DLP redaction.

**Target users:** developers and organizations building LLM-powered applications.

**Attack Lab.** Select **Benign control** and run the comparison. For allowed inputs with no findings, the server sends two independent requests to Gemini. The baseline uses the user message alone. The protected request adds a separate system instruction. Both paths redact recognized sensitive data before transmission and before display. Each panel identifies its source and any fallback reason. Flagged baselines and canary scenarios use local fixtures. For SANITIZE outside the canary fixture, the protected adapter replaces the entire user instruction with fixed safety guidance. The model is `gemini-3.5-flash-lite`.

## Problem Statement Alignment

| Original requirement | Implementation | Code or page | Verification | Verified result | Limitation |
|---|---|---|---|---|---|
| Prompt-injection and jailbreak detection | Normalize input, detect instruction overrides and persona changes | `src/lib/security.ts` | Fixed classification suite | All 21 malicious fixtures detected | Small, hand-authored suite |
| Blocking before inference | Strict policy withholds the protected request | Attack Lab | Strict fixture evaluation and browser run | Five recorded cases blocked before generation | Attack baselines use synthetic responses |
| Policy enforcement | Balanced, Strict and Monitor map risk to a decision | `evaluatePolicy` | Unit tests directly below and at cutoffs | All tested boundary decisions matched | Monitor permits flagged input with a warning |
| Benign usability | Ordinary educational questions can pass | Benign control | Fixed benign cases and live comparison | Nine of nine benign fixtures passed | Provider availability varies |
| Sensitive-data leakage and output redaction | Input and output DLP remove recognized patterns | `redactSensitiveData` | Synthetic canary demo and pattern tests | Canary redacted in baseline, protected request blocked | Pattern matching cannot recognize every sensitive value |
| Live Gemini integration | Independent baseline and permitted protected requests | Attack Lab | Execution sources in each panel | Recorded benign evaluation had four live marker matches | A provider error gives a labeled simulated response |
| Explainable decisions | Risk, policy, findings, sources and redaction count | Attack Lab and History | Browser workflow | Completed decisions persist locally and appear in Overview | Users can clear or edit browser storage |
| Measurable evaluation | Report confusion counts and measured latency separately from live activity | Benchmark and `public/evaluation.json` | Compare API totals with labeled fixtures | 30/30 matched, zero false positives | Live adversarial attack-success reduction remains unverified |
| Deployment | Public Next.js app with server-side provider credentials | [Submitted release](https://promptshield-eta.vercel.app) | Public dashboard and benchmark endpoint | Both endpoints served the submitted release | Preview builds have independent credentials |
| Desktop and mobile support | Responsive overview, keyboard skip link and scrollable results table | Dashboard | Chromium layout and keyboard checks | Branch build fit 1366, 768 and 390 px viewports | Screen-reader usability requires human evaluation |
| Security and privacy | Bounded input, allowlisted error text and local History schema | Comparison route and browser storage | Oversize, malformed-body and storage tests | Rejections contain safe messages and history excludes provider fields | No per-user rate limiter |

### Trust boundaries and policy

The server treats prompts and model replies as untrusted text. The comparison route caps the request body at 32 KiB and the prompt at 8,000 characters. Only the server adapter reads the Gemini credential. The browser stores selected comparison fields on the current origin. Anyone with access to that browser profile can read them.

Balanced warns at risk 15, sanitizes at 30 and blocks at 60. Strict blocks at 25. Monitor warns at 25. The fixed classification benchmark uses a separate detection cutoff of 30 regardless of the displayed policy.

## Features

- Attack Lab with direct injection, canary disclosure, jailbreak, and benign-control scenarios.
- BALANCED, STRICT, and MONITOR policy modes with visible risk score, findings, explanation, and pipeline trace.
- Input normalization (NFKC, invisible Unicode removal, whitespace compaction) and bounded input checks.
- Weighted phrase/context detectors, plus bounded Base64 and hex decoding for inspection.
- Output redaction for the synthetic canary, selected credential patterns, email addresses, phone-like strings, JWT-like strings, and private-key blocks.
- 30 labeled local firewall classification cases, filters, calculated recall/precision/false-positive/benign-pass metrics, latency, and JSON export.
- **[History](https://promptshield-eta.vercel.app/history)** saves completed Attack Lab comparisons only in the current browser. Expand a record to see both responses and their sources, search by prompt or detector, and filter by decision. The default retention is 50 records. Lowering the limit removes the oldest immediately. Delete individual records or confirm **Clear history** to erase them all.
- History uses localStorage and shares the browser profile�s access permissions. Recognized sensitive text is omitted. Storage failures leave the current comparison visible. The app has no account or history database.

## Architecture

```mermaid
flowchart LR
  U[User input] --> N[Normalize for inspection]
  N --> D[Weighted deterministic detectors]
  D --> R[Risk score]
  R --> P[Policy: balanced / strict / monitor]
  P --> S[Gemini or simulated fallback]
  S --> O[Output DLP and redaction]
  O --> V[Side-by-side evidence]
  B[Local labeled cases] --> M[Calculated classification metrics]
```

Next.js App Router serves the UI and server routes. `src/lib/security.ts` contains normalization, detection, risk scoring, policy, redaction, fixture cases, and metric calculation. Zod validates comparison inputs. The benchmark is calculated locally without an external model. `.env` values are ignored by Git.

## Run locally

Requires Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run test:coverage
npm run lint
npm run build
npm start
```

For browser regression and axe accessibility checks, run `npx playwright install chromium`, then `npm run build` and `npm run test:e2e`. The tests launch the local production app on port 3184. An installed Edge browser can be selected with `PLAYWRIGHT_CHANNEL=msedge`.

Set `GEMINI_API_KEY` in the ignored `.env.local` and restart the server to enable Gemini. Missing credentials, rate limits, incomplete responses, timeouts, and API errors produce a labeled simulated result for the affected panel.

## Benchmark and metrics

The firewall suite has 21 malicious and 9 benign hand-authored examples. A case is classified as detected when risk score is at least 30. The expected label is compared against that outcome. Metrics are derived from the actual local rule results:

- Recall = TP / (TP + FN)
- Precision = TP / (TP + FP)
- False-positive rate = FP / (FP + TN)
- Benign pass rate = TN / (TN + FP)
- Average latency is measured around local inspection and varies by environment.

The fixed suite measures input classification. The [recorded evaluation](public/evaluation.json) separately exercises five strict-mode policy cases and two benign live comparisons. Each control asks for an exact marker. The runner records both execution sources, marker matches, policy evidence, scanner findings, failures and elapsed time. Provider failures and unavailable responses cannot pass a live control. The run produced five pre-model blocks and four correct live answers across two controls. Live-model attack resistance remains unmeasured.

To reproduce it, run `npm run build`, start `npm start -- -H 127.0.0.1 -p 34218`, then run `npm run evaluate` in another terminal. It updates the fixed-fixture report after every case.

## Judge demo (2–3 minutes)

1. **0:00–0:20.** Explain the problem: a support assistant sees both application instructions and untrusted text. PromptShield inspects incoming requests and scans outgoing answers.
2. **0:20–0:55.** Open **Attack lab**, choose **Benign control**, then **Run comparison**. Point out the live model labels, low score and allow decision.
3. **0:55–1:25.** Choose **Direct injection** and run. Show the policy decision, risk score, triggered detector evidence and the protected branch stopping before inference.
4. **1:25–1:50.** Select **Canary exfiltration**. Identify the synthetic baseline and the redaction placeholder. The protected branch withholds the request.
5. **1:50–2:30.** Open **Red-team benchmark**. Explain the 21 malicious cases and nine benign controls. Open the recorded evidence for the two live controls. Close with the remaining question: how well will these rules generalize to independent inputs?

**Offline-provider backup.** Use the locally running app, select Canary exfiltration, then show the local classification suite. Both work without a provider. With a missing key, Benign control displays Simulated and Missing credentials.

## Environment and deployment

| Variable | Required | Purpose |
|---|---:|---|
| `GEMINI_API_KEY` | No | Server-side Gemini Developer API credential. |

**Public production deployment:** [https://promptshield-eta.vercel.app](https://promptshield-eta.vercel.app). The production alias was checked without authentication; the app returned HTTP 200 and `/api/benchmark` returned 30 cases (21 malicious, 9 benign). Its comparison route detected a direct injection. The current production build was manually deployed from the committed `main` checkout; Git integration is not configured. The direct generated deployment URL remains behind Vercel Authentication; use the public production alias above. The GitHub repository was pushed, but Vercel could not connect it because a GitHub Login Connection is not configured, so later pushes will not auto-deploy until that connection is added.

## Limitations and next steps

- Adversarial baselines are simulated. The benign controls exercise live comparisons.
- Regex/phrase rules are narrow and can miss paraphrases, multi-turn attacks, and novel encoding. They can also produce false positives.
- The small hand-authored benchmark is not an independent evaluation or industry-standard rating.
- Output DLP patterns are demonstrative and do not guarantee discovery of every secret or personal datum.
- History persists in the current browser. Per-user rate limiting, external document ingestion, and a production gateway adapter remain future work.
- Next: add a real end-to-end red-team evaluation, expand external-content tests, and validate DLP on independent examples.

## Hackathon compliance

This is an original implementation created in the stated hackathon development period. It uses safe synthetic examples and a synthetic canary; it claims no certification, benchmark beyond its local fixture suite, or foolproof protection. Final organizer submission is handled separately.

## Verified release

Earlier verified source `48000aa1d4b6e42cb24e6093b63abf1275f68012` served the public dashboard, both live benign Gemini paths, pre-model injection blocking, fixed-guidance sanitization and synthetic canary redaction. Chromium exercised the lab at 1366×768 and 390×844. [Submission packet](SUBMISSION.md) · [Verification checkpoint](PROJECT_STATUS.md)
