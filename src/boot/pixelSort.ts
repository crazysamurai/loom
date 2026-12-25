import { PIXEL_ROWS } from "./pixelLogo";

export type Pixel = {
  row: number;
  column: number;
  color: number;
  targetRow: number;
  targetColumn: number;
};

export function createPixelSort(): Pixel[] {
  const cells: { row: number; column: number; color: number }[] = [];
  PIXEL_ROWS.forEach((line, row) => {
    Array.from(line).forEach((value, column) => {
      if (value !== ".") cells.push({ row, column, color: Number(value) });
    });
  });

  // Sort across a diagonal so the final colors form a gradient within the triangle.
  const destinations = [...cells].sort(
    (a, b) =>
      (a.column * 4 + a.row) - (b.column * 4 + b.row) ||
      a.row - b.row ||
      a.column - b.column,
  );
  const sources = [...cells].sort(
    (a, b) => a.color - b.color || a.row - b.row || a.column - b.column,
  );
  const targets = new Map(
    sources.map((cell, index) => [
      `${cell.row},${cell.column}`,
      destinations[index],
    ]),
  );
  return cells.map((cell) => {
    const target = targets.get(`${cell.row},${cell.column}`)!;
    return { ...cell, targetRow: target.row, targetColumn: target.column };
  });
}
