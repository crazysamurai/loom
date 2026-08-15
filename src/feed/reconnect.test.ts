import { describe, expect, it } from "vitest";
import { shouldReloadAfterReconnect } from "./reconnect";

describe("shouldReloadAfterReconnect", () => {
  it("reloads when connectivity returns after an offline launch and the first load never completed", () => {
    expect(shouldReloadAfterReconnect(true, false, true)).toBe(true);
  });

  it("does not reload on a normal online launch (never went offline)", () => {
    expect(shouldReloadAfterReconnect(false, false, true)).toBe(false);
  });

  it("does not reload while still offline", () => {
    expect(shouldReloadAfterReconnect(true, true, true)).toBe(false);
  });

  it("does not reload when the first load already completed", () => {
    expect(shouldReloadAfterReconnect(true, false, false)).toBe(false);
  });
});
