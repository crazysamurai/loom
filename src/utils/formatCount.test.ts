import { describe, expect, it } from "vitest";
import { formatCount } from "./formatCount";

describe("formatCount", () => {
  it("formats counts below one thousand as-is", () => {
    expect(formatCount("0")).toBe("0");
    expect(formatCount("999")).toBe("999");
  });

  it("formats thousands and millions", () => {
    expect(formatCount("1500")).toBe("1.5K");
    expect(formatCount("4731500")).toBe("4.7M");
  });

  it("formats billions instead of millions", () => {
    expect(formatCount("1000000000")).toBe("1.0B");
    expect(formatCount("4731520000")).toBe("4.7B");
  });
});
