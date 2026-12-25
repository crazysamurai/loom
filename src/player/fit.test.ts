import { describe, expect, it } from "vitest";
import { coverScale } from "./fit";

describe("coverScale", () => {
  it("scales a 16:9 video to cover a 20:9 landscape screen", () => {
    expect(coverScale(960, 432, 1920, 1080)).toBeCloseTo(1.25);
  });

  it("scales an ultrawide video to cover a narrower screen", () => {
    expect(coverScale(1920, 1080, 2560, 1080)).toBeCloseTo(4 / 3);
  });

  it("does not scale when aspect ratios match", () => {
    expect(coverScale(1920, 1080, 1280, 720)).toBe(1);
  });

  it("falls back to 1 for missing dimensions", () => {
    expect(coverScale(0, 432, 1920, 1080)).toBe(1);
    expect(coverScale(960, 432, 0, 1080)).toBe(1);
  });
});
