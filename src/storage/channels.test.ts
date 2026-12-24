import { describe, expect, it } from "vitest";
import { validateChannelAddition } from "./channels";

describe("channel limit", () => {
  it("allows adding while below the configured maximum", () => {
    expect(validateChannelAddition(11, 12)).toBeNull();
  });

  it("rejects adding when the configured maximum has been reached", () => {
    expect(validateChannelAddition(12, 12)).toBe(
      "Maximum 12 channels allowed",
    );
  });
});
