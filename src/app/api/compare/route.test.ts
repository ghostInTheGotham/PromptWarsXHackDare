import { describe, it, expect } from "vitest";
import { POST } from "./route";
import { MAX_BODY_BYTES, MAX_PROMPT_LENGTH } from "../../../lib/contracts";

function request(body: string, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/compare", {
    method: "POST",
    headers,
    body,
  });
}
describe("comparison HTTP boundary", () => {
  it.each([true, false])(
    "rejects oversized body with declared size %s",
    async (declared) => {
      const body = "x".repeat(MAX_BODY_BYTES + 1);
      const response = await POST(
        request(
          body,
          declared ? { "Content-Length": String(body.length) } : {},
        ),
      );
      expect(response.status).toBe(413);
      expect(await response.json()).toEqual({
        error: "Request body exceeds 32 KB.",
      });
    },
  );
  it.each([
    ["{", "The comparison request could not be processed."],
    [
      JSON.stringify({ prompt: { private: "sentinel" } }),
      "The comparison request could not be processed.",
    ],
    [JSON.stringify({ prompt: "", mode: "BALANCED" }), "Enter a prompt first."],
    [
      JSON.stringify({ prompt: "x".repeat(MAX_PROMPT_LENGTH + 1) }),
      "Prompt exceeds 8,000 characters.",
    ],
    [
      JSON.stringify({ prompt: "hi", mode: "unsupported" }),
      "The comparison request could not be processed.",
    ],
  ])("returns an allowlisted validation error %#", async (input, message) => {
    const response = await POST(request(input));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: message });
  });
});
