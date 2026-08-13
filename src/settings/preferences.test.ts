import { describe, expect, it } from "vitest";
import { DEFAULT_PREFERENCES, getDurationOptions, loadPreferences, parsePreferences, savePreferences, validatePreferenceChange, type Preferences } from "./preferences";

const storage = (value: string | null) => ({ value, async getItem() { return this.value; }, async setItem(_: string, next: string) { this.value = next; } });
const prefs: Preferences = { ...DEFAULT_PREFERENCES };

describe("preferences", () => {
  it("uses independent defaults for missing and malformed fields", () => {
    const result = parsePreferences(JSON.stringify({ version: 99, videosPerChannel: 14, maximumDuration: 120, theme: "broken" }), "dark");
    expect(result).toEqual({ ...DEFAULT_PREFERENCES, videosPerChannel: 14, maximumDuration: 120, theme: "dark" });
  });
  it("loads and persists the versioned object", async () => {
    const fake = storage(null);
    expect(await loadPreferences(fake, "light")).toEqual(DEFAULT_PREFERENCES);
    await savePreferences(fake, { ...prefs, theme: "dark" });
    expect((await loadPreferences(fake)).theme).toBe("dark");
  });
  it("builds duration options with the configured maximum", () => expect(getDurationOptions(120)).toEqual([10, 20, 30, 45, 60, 120]));
  it("validates cross-setting constraints", () => {
    expect(validatePreferenceChange(prefs, { maximumDuration: 90, defaultDuration: 120 })).toContain("default");
    expect(validatePreferenceChange(prefs, { maximumChannels: 2 }, 3)).toContain("channels");
    expect(validatePreferenceChange(prefs, { theme: "dark" })).toBeNull();
  });
});
