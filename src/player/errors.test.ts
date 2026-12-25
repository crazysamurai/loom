import { describe, expect, it } from "vitest";
import { isYouTubeBotCheckError } from "./errors";

describe("player error classification", () => {
  it("recognises YouTube's bot-check response", () => {
    expect(
      isYouTubeBotCheckError(
        new Error(
          "Could not resolve streams for t1a8F3xGfYw. VISIONOS: playability status LOGIN_REQUIRED (Sign in to confirm you’re not a bot) | IOS: playability status LOGIN_REQUIRED (Sign in to confirm you're not a bot)",
        ),
      ),
    ).toBe(true);
    expect(
      isYouTubeBotCheckError(
        "Could not resolve streams for t1a8F3xGfYw. WEB: playability status LOGIN_REQUIRED (Sign in to confirm you're not a bot)",
      ),
    ).toBe(true);
  });

  it("does not classify other errors as a bot check", () => {
    expect(
      isYouTubeBotCheckError(
        new Error(
          "Could not resolve streams for t1a8F3xGfYw. IOS: playability status LOGIN_REQUIRED (Sign in to confirm your age)",
        ),
      ),
    ).toBe(false);
    expect(isYouTubeBotCheckError(new Error("No playable quality was found."))).toBe(false);
    expect(isYouTubeBotCheckError(null)).toBe(false);
  });
});
