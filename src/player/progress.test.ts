import { describe, expect, it } from "vitest";
import { bufferedProgress, timeToProgress } from "./progress";

describe("seek bar progress", () => {
  it("converts time to a clamped progress fraction", () => {
    expect(timeToProgress(30, 120)).toBe(0.25);
    expect(timeToProgress(-5, 120)).toBe(0);
    expect(timeToProgress(180, 120)).toBe(1);
  });

  it("returns zero for invalid or zero durations", () => {
    expect(timeToProgress(30, 0)).toBe(0);
    expect(timeToProgress(30, -10)).toBe(0);
    expect(timeToProgress(30, Number.NaN)).toBe(0);
    expect(timeToProgress(Number.POSITIVE_INFINITY, 120)).toBe(0);
  });

  it("tracks the loaded buffer as it grows", () => {
    expect(bufferedProgress(0, 100)).toBe(0);
    expect(bufferedProgress(10, 100)).toBe(0.1);
    expect(bufferedProgress(55, 100)).toBe(0.55);
    expect(bufferedProgress(100, 100)).toBe(1);
  });

  it("clamps buffer values to the seek bar range", () => {
    expect(bufferedProgress(-1, 100)).toBe(0);
    expect(bufferedProgress(150, 100)).toBe(1);
    expect(bufferedProgress(50, 0)).toBe(0);
    expect(bufferedProgress(Number.NaN, 100)).toBe(0);
  });
});
