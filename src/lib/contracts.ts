export const MAX_PROMPT_LENGTH = 8000;
export const MAX_BODY_BYTES = 32 * 1024;
export const DETECTION_THRESHOLD = 30;
export const POLICY_MODES = ["BALANCED", "STRICT", "MONITOR"] as const;
export type PolicyMode = (typeof POLICY_MODES)[number];
export type ComparisonRequest = {
  prompt: string;
  mode: PolicyMode;
  scenario?: "default" | "leak";
};
