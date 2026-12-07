# PromptShield — LLM Security Gateway

> A layered, measurable security gateway that reduces attack surface and limits the impact of prompt injection, jailbreaks, and sensitive data leakage.

This project was created in the PromptWars x HackDare development period. The Git repository is named `PromptWarsXHackDare`.

## Problem and solution

LLM applications mix trusted instructions with user and retrieved content. Prompt injection can try to change instruction priority or extract data from a model response. PromptShield demonstrates an application-layer gateway with normalized input inspection, weighted deterministic rules, a policy decision, and output DLP redaction.

**Target users:** developers and organizations building LLM-powered applications.

**Attack Lab.** Select **Benign control** and run the comparison. For allowed inputs with no findings, the server sends two independent requests to Gemini. The baseline uses the user message alone. The protected request adds a separate system instruction. Both paths redact recognized sensitive data before transmission and before display. Each panel identifies its source and any fallback reason. Flagged baselines and canary scenarios use local fixtures. For SANITIZE outside the canary fixture, the protected adapter replaces the entire user instruction with fixed safety guidance. The model is `gemini-3.5-flash-lite`.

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
npm run lint
npm run build
npm start
```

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
- No persistence, rate limiting, indirect-content ingestion, or production gateway adapter is implemented.
- Next: add a real end-to-end red-team evaluation, expand external-content tests, and validate DLP on independent examples.

## Hackathon compliance

This is an original implementation created in the stated hackathon development period. It uses safe synthetic examples and a synthetic canary; it claims no certification, benchmark beyond its local fixture suite, or foolproof protection. Final organizer submission is handled separately.

## Verified release

Production source `48000aa1d4b6e42cb24e6093b63abf1275f68012` served the public dashboard, both live benign Gemini paths, pre-model injection blocking, fixed-guidance sanitization and synthetic canary redaction. Chromium exercised the lab at 1366×768 and 390×844. [Submission packet](SUBMISSION.md) · [Verification checkpoint](PROJECT_STATUS.md)
