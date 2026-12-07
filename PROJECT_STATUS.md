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
- [ ] Push and manually deploy the release checkout, then verify anonymous production workflows and record the source SHA.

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
