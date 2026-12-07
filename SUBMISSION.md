# PromptShield submission packet

**Project:** PromptShield — Security Gateway for LLM Applications

**Short description:** PromptShield inspects requests before they reach Gemini and scans replies before display. The Attack Lab shows the risk score, policy decision, triggered detectors and response source. Developers can inspect the tradeoff between detecting attacks and letting benign questions through.

**Public demo:** https://promptshield-eta.vercel.app

**Source:** https://github.com/ghostInTheGotham/PromptWarsXHackDare

**Evaluation evidence:** https://promptshield-eta.vercel.app/evaluation.json

**Classification benchmark:** https://promptshield-eta.vercel.app/api/benchmark

**Demonstration:** Use the timed judge walkthrough and provider-independent backup in [README.md](README.md#judge-demo-23-minutes). Use [TECHNICAL_GUIDE.md](TECHNICAL_GUIDE.md) for the architecture, judge Q&A and pitch. Runtime instructions are in [PROMPTS.md](PROMPTS.md).

**Results suitable for the entry:** The 30-case local suite detected 21 of 21 malicious inputs and passed all nine benign controls. Five separate strict-policy fixtures blocked before generation. Both benign live controls matched their expected answer on both Gemini paths. Attack baselines use deterministic fixtures. Live adversarial attack-success reduction remains unverified.

**Earlier release tested:** 48000aa1d4b6e42cb24e6093b63abf1275f68012, manually deployed to Vercel production. The submission packet and checkpoint are subsequent documentation changes.

The submitted overview release is `20fa735`. Verification is recorded in `8169686`. The separate evaluation-improvements branch contains the updated [requirement-to-evidence map](README.md#problem-statement-alignment). External scoring remains pending.
