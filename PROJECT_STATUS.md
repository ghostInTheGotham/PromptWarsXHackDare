# PromptShield handoff

PromptShield is a Next.js security gateway demo for developers. The server validates input, normalizes an inspection copy, scores deterministic findings, applies policy, optionally calls Gemini, then redacts response text before returning it to React. The UI includes the Attack Lab, classification benchmark, evaluation evidence and architecture.

## Release

- Branch: `main`
- Repository: https://github.com/ghostInTheGotham/PromptWarsXHackDare
- Production: https://promptshield-eta.vercel.app
- Previous verified integration commit: `4597fa4`. Release verification follows below.
- Stack: Next.js 16, React 19, TypeScript, Zod, Vitest, Node server routes and Vercel.
- Model: `gemini-3.5-flash-lite`. Required for live generation: `GEMINI_API_KEY` (server only).
- Manual CLI deployment from the linked project. GitHub auto-deployment is disconnected.

## Verification

- [x] 18 tests pass, including zero denominators, mocked timeout and provider errors, independent calls, and blocked requests making zero upstream calls.
- [x] Lint and TypeScript production build pass. npm audit reported zero known vulnerabilities.
- [x] Local development and production servers started. The benchmark returned 30 cases. The comparison route rejected malformed JSON, whitespace, oversized prompts and oversized request bodies.
- [x] Two benign controls each received both live answers from Gemini. All four matched the exact expected marker. No provider errors occurred in those four calls.
- [x] Five strict-mode local policy cases blocked before model generation. The synthetic canary baseline produced a protected-context redaction. Evidence is in public/evaluation.json.
- [x] The classification benchmark remains separate. Its fixed cases produced 21 TP, 9 TN, 0 FP and 0 FN. These counts measure these examples only.
- [x] The UI renders model text through React text nodes. The saved evaluation records only fixed input, categorical evidence and marker matches.
- [x] Vercel lists the key name for Production. Never print the value or pull production secrets for verification.
- [x] Release source `48000aa1d4b6e42cb24e6093b63abf1275f68012` pushed and deployed to Vercel production, deployment `dpl_6cFaUB7Lw3t9qJGZ2GQTC6hY68my`.
- [x] Anonymous public alias served the dashboard, the 30-case benchmark and the seven-case evidence report. Benign input returned LIVE_GEMINI on both paths. Direct injection returned BLOCKED_BEFORE_MODEL. The synthetic baseline redacted the canary. Extraction under Balanced policy returned SANITIZE and generated live safety guidance using the replacement instruction.
- [x] Chromium verified the Attack Lab at 1366×768 and 390×844. Both interactions returned HTTP 200, displayed BLOCK and fit the viewport without horizontal page overflow.
- [x] Submission links, copy and presenter materials are in SUBMISSION.md.

## Demo and limitations

Use the timed flow in README.md. Start with Benign control and the live labels, show Direct injection and its findings, then Canary exfiltration and output redaction. Finish with the local benchmark and recorded evidence. With Gemini unavailable, use the deterministic canary fixture and local benchmark. Use TECHNICAL_GUIDE.md for the architecture, pitch and judge questions.

The adversarial baseline fixtures are simulated. Live evaluation measures benign usability and short-run provider reliability. It gives no live attack-success estimate. The synthetic canary tests a known marker. Lexical detectors and DLP patterns have incomplete coverage. Sanitization replaces the original task. Public quotas depend on the provider. PromptShield has no distributed rate limiter.

## Remaining

- [ ] Optional operational cleanup: review the automation-bypass secret created during the earlier Vercel CLI check. The public alias works without it.
- [ ] Final organizer submission requires the participant’s explicit approval.

## Resume

Read AGENTS.md and PROJECT_STATUS.md completely. Verify the current Git state,
then continue from the first incomplete P0 item. Do not redo completed work.
Do not expose secrets. Update PROJECT_STATUS.md after verification.

Check the local branch against origin/main, inspect the release record below, and confirm the event deadline before editing. Reproduce checks with npm test, npm run lint, npm run build and npm audit. The README contains local evaluation commands and the public URL.

## Original problem statement cross-check

| Requirement | Status | Evidence |
|---|---|---|
| Security layer for prompt injection and jailbreaks | Passed on fixtures | Local classification, strict pre-model denial tests and public Attack Lab |
| Protect against sensitive-data leakage | Passed on tested markers | Public synthetic-canary redaction and mocked provider-response DLP tests |
| Measurable red-team benchmark | Passed for local classification | 30 labeled cases, confusion counts, benign controls and measured latency |
| Baseline/protected live generation | Passed for benign controls | Four successful marker matches and public live comparison |
| Live adversarial attack-success reduction | Unverified | Adversarial baselines use simulation. No live adversarial protection-rate claim |
## Latest production verification · 7 December 2026, 2:03 PM IST (approx.)

- [x] Deployed baseline retry fix `7625126154d446e2c8996d60236098f1e69ad086` to the public alias (deployment `dpl_5VCSTR62jRPnoQDrvc1X8tN7PhVz`). This supersedes the release recorded above.
- [x] Ran the exact Benign control preset in BALANCED mode three times sequentially on production. Runs 1, 2 and 3 each returned ALLOW and LIVE_GEMINI on both branches.
- [x] 24 tests passed. Lint and production build passed. Dependency audit reported zero known vulnerabilities.
- The independent calls run concurrently against the same model. The earlier Incomplete response message identified an HTTP success with incomplete candidate content or finish reason. The exact original finish reason was unavailable. A 429 takes a separate path.
- The baseline now gets one retry after 300 ms for a transient failure or incomplete response, with a fresh 12-second timeout. A MAX_TOKENS retry increases the output cap. Authentication failures, invalid requests, all 429s and explicit provider blocks receive no retry. Production smoke results reflect final branch outcomes; the retry itself was exercised in tests.

## Browser History · 7 December 2026

- [x] Added a dedicated History page and browser-only storage for completed Attack Lab comparisons. Retention defaults to 50 entries and can be reduced. The list supports search, decision filters, expansion, individual deletion and confirmed clearing.
- [x] Local verification passed with 34 tests, including 10 browser storage tests. Lint and production build passed. The dependency audit reported zero known vulnerabilities.
- [x] Released application commit `3cf99f1` to [production History](https://promptshield-eta.vercel.app/history), Vercel deployment `dpl_AeVx3X6Ju5zqQEyShTtAShTiyMAR`.
- [x] Verified completed comparisons through the public navigation at desktop (1366 � 768) and mobile (390 � 844) viewport sizes. Each run added one entry. The expanded desktop record showed BLOCK, risk 82/100, BALANCED, a simulated baseline and a pre-model protected block. Neither viewport had horizontal overflow.
- [x] Verified reload persistence, detector search, decision filtering, individual deletion and both cancel and confirm for Clear history. A simulated browser quota failure left the production comparison visible with a non-blocking notice.

## Live Firewall Overview

- [x] Overview uses retained browser History for counts, ranges, detectors and recent decisions. Fixed benchmark fixtures remain separate.
- [x] 38 tests passed. Lint, production build and dependency audit passed (zero known vulnerabilities).
- [x] Verified production app commit 20fa735. A live Gemini Benign control appeared in History. A second blocked run immediately changed overview counts from 1 processed, 0 blocked, 1 benign, mean 0 to 2 processed, 1 blocked, 1 benign, mean 41. Its link opened the matching record. Deleting it in another tab updated the overview without refresh.
- [x] Verified overview layout at 1366 x 768 (four cards, two panels), 768 x 1024 and 390 x 844 (two cards per row, stacked panels). The overview fit all three. At tablet width the existing Architecture flow below it extends the document 42 px beyond the viewport.

## Post-event quality improvements

- Selected work: typed comparison limits and API errors, regression coverage, accessible navigation and benchmark results, responsive architecture flow, security headers, and a requirement-to-evidence map. Branch verification is pending.
- [x] Split the benchmark UI out of the dashboard, reused server-derived response types, centralized shared limits, switched API validation to structured issues, added a recoverable error page and a policy filter in History.
- [x] Improved keyboard navigation, control labels, risk meters, table semantics, reduced motion, contrast and tablet flow wrapping. Added security headers and a README requirement-to-evidence map.
- [x] Commands passed: npm test (62), npm run lint, npm run build, npm audit (zero vulnerabilities), npx --no-install tsc --noEmit, npm run test:coverage (98.34% lines, 91.19% branches for the four configured modules), and npm run test:e2e with PLAYWRIGHT_CHANNEL=msedge (6 passed). Both axe WCAG A/AA scans had zero detected violations. Browser tests covered 1366, 768 and 390 px; this is not a complete accessibility certification.
- [x] The configured Gemini key was absent from tracked and nonignored working files and built browser assets. The local production build returned ALLOW for Benign control (baseline API_ERROR, protected LIVE_GEMINI), blocked the strict fixture before inference, and redacted the synthetic canary. History and live overview counts updated.
- [x] Submitted production smoke: HTTP 200, 30 fixed cases, 21 true positives, zero false positives, strict input blocked before inference and canary redacted. The benign request returned ALLOW with API_ERROR on both paths. External evaluation score has not been rerun.
- [x] Vercel preview deployment `dpl_5rd4xhvECo3SXeoQqw28gdANFSJd` reached READY. The Vercel API confirmed source commit `59e06f914d244303a31095c67044003796c0cacd`. Authenticated HTTP checks returned 200 and all four configured security headers. The fixed benchmark returned 30 cases, 21 true positives and zero false positives. The strict canary was redacted once and blocked before protected inference. Both benign preview branches returned deterministic fallback.
- A second check of the existing production alias returned LIVE_GEMINI on the benign baseline and API_ERROR on the protected branch. Two fresh production attempts therefore produced zero dual-live results. The external score and live adversarial attack-success reduction remain unverified.
