import { describe, expect, it } from "vitest";
import { PIXEL_ROWS } from "./pixelLogo";
import { createPixelSort } from "./pixelSort";

describe("pixel sort", () => {
  it("keeps every pixel inside the original silhouette without duplicate destinations", () => {
    const pixels = createPixelSort();
    const origins = new Set(pixels.map((p) => `${p.row},${p.column}`));
    const destinations = new Set(pixels.map((p) => `${p.targetRow},${p.targetColumn}`));
    expect(pixels).toHaveLength(289);
    expect(destinations).toEqual(origins);
    for (const p of pixels) {
      expect(Number(PIXEL_ROWS[p.row][p.column])).toBe(p.color);
    }
  });

  it("orders the final colors along the diagonal", () => {
    const sorted = createPixelSort().sort(
      (a, b) =>
        (a.targetColumn * 4 + a.targetRow) - (b.targetColumn * 4 + b.targetRow) ||
        a.targetRow - b.targetRow ||
        a.targetColumn - b.targetColumn,
    );
    expect(sorted.map((p) => p.color)).toEqual(
      sorted.map((p) => p.color).sort((a, b) => a - b),
    );
  });
});
