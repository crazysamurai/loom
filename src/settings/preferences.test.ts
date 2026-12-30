import { describe, expect, it } from "vitest";
import {
  createPreferenceUpdateQueue,
  DEFAULT_PREFERENCES,
  getDurationOptions,
  loadPreferences,
  parsePreferences,
  savePreferences,
  validatePreferenceChange,
  type Preferences,
} from "./preferences";

const storage = (value: string | null) => ({
  value,
  setItemCalls: 0,
  async getItem() { return this.value; },
  async setItem(_: string, next: string) {
    this.setItemCalls += 1;
    this.value = next;
  },
});
const prefs: Preferences = { ...DEFAULT_PREFERENCES };

describe("preferences", () => {
  it("reports missing storage with system-theme defaults", () => {
    expect(parsePreferences(null, "dark")).toEqual({
      status: "missing",
      preferences: { ...DEFAULT_PREFERENCES, theme: "dark" },
    });
  });
  it("defaults the feed duration to the largest available option", () => {
    expect(DEFAULT_PREFERENCES.defaultDuration).toBe(
      DEFAULT_PREFERENCES.maximumDuration,
    );
  });
  it("persists defaults for empty storage using the system theme", async () => {
    const fake = storage(null);
    const defaults = { ...DEFAULT_PREFERENCES, theme: "dark" };

    expect(await loadPreferences(fake, "dark")).toEqual(defaults);
    expect(fake.setItemCalls).toBe(1);
    expect(fake.value).toBe(JSON.stringify(defaults));
  });
  it("loads valid stored preferences unchanged without writing", async () => {
    const saved = { ...prefs, theme: "dark" };
    const fake = storage(JSON.stringify(saved));

    expect(await loadPreferences(fake)).toEqual(saved);
    expect(fake.setItemCalls).toBe(0);
  });
  it("persists and restores changed feed preferences", async () => {
    const fake = storage(null);
    const changed = {
      ...prefs,
      videosPerChannel: 15,
      defaultDuration: 120,
      maximumDuration: 120,
    };

    await savePreferences(fake, changed);

    expect(await loadPreferences(fake)).toEqual(changed);
    expect(fake.setItemCalls).toBe(1);
  });
  it("persists and restores a changed maximum channel count", async () => {
    const fake = storage(null);
    const changed = { ...prefs, maximumChannels: 15 };

    await savePreferences(fake, changed);

    expect(await loadPreferences(fake)).toEqual(changed);
  });
  it("persists data saver across restarts", async () => {
    const fake = storage(null);
    const changed = { ...prefs, dataSaver: true };

    await savePreferences(fake, changed);

    expect(await loadPreferences(fake)).toEqual(changed);
  });
  it("repairs saved preferences that predate data saver without losing other values", async () => {
    const legacy = { ...prefs } as Record<string, unknown>;
    delete legacy.dataSaver;
    const fake = storage(JSON.stringify({ ...legacy, videosPerChannel: 15 }));

    expect(await loadPreferences(fake)).toEqual({
      ...prefs,
      videosPerChannel: 15,
    });
    expect(fake.setItemCalls).toBe(1);
  });
  it.each([
    ["malformed JSON", "{"],
    ["invalid JSON shape", JSON.stringify([prefs])],
  ])("overwrites %s with complete defaults", async (_, value) => {
    const fake = storage(value);

    expect(await loadPreferences(fake, "dark")).toEqual({
      ...DEFAULT_PREFERENCES,
      theme: "dark",
    });
    expect(fake.setItemCalls).toBe(1);
    expect(fake.value).toBe(JSON.stringify({ ...DEFAULT_PREFERENCES, theme: "dark" }));
  });
  it("repairs invalid fields without discarding valid preferences", async () => {
    const fake = storage(
      JSON.stringify({
        ...prefs,
        videosPerChannel: 20,
        maximumDuration: 120,
        defaultDuration: 120,
        maximumChannels: 0,
        theme: "system",
      }),
    );

    expect(await loadPreferences(fake, "dark")).toEqual({
      ...prefs,
      maximumDuration: 120,
      defaultDuration: 120,
      theme: "dark",
    });
    expect(fake.setItemCalls).toBe(1);
  });
  it("builds duration options with the configured maximum", () => expect(getDurationOptions(120)).toEqual([10, 20, 30, 45, 60, 120]));
  it.each([5, 10, 15])(
    "accepts videos per channel within its range: %i",
    (videosPerChannel) => {
      expect(validatePreferenceChange(prefs, { videosPerChannel })).toBeNull();
    },
  );
  it.each([1, 15])(
    "accepts maximum channels at its integer boundaries: %i",
    (maximumChannels) => {
      expect(validatePreferenceChange(prefs, { maximumChannels })).toBeNull();
    },
  );
  it.each([0, 1.5, 16])(
    "rejects maximum channels outside its integer range: %i",
    (maximumChannels) => {
      expect(
        validatePreferenceChange(prefs, { maximumChannels }),
      ).toContain("Maximum channels");
    },
  );
  it.each([4, 5.5, 16])(
    "rejects videos per channel outside its integer range: %i",
    (videosPerChannel) => {
      expect(validatePreferenceChange(prefs, { videosPerChannel })).toContain(
        "Videos per channel",
      );
    },
  );
  it.each([90, 100, 120, 140, 160, 180])(
    "accepts configured maximum duration: %i",
    (maximumDuration) => {
      expect(validatePreferenceChange(prefs, { maximumDuration })).toBeNull();
    },
  );
  it.each([89, 110, 200])(
    "rejects an unsupported maximum duration: %i",
    (maximumDuration) => {
      expect(validatePreferenceChange(prefs, { maximumDuration })).toContain(
        "Maximum duration",
      );
    },
  );
  it.each([10, 20, 30, 45, 60, 120])(
    "accepts a fixed or configured default duration: %i",
    (defaultDuration) => {
      expect(
        validatePreferenceChange(
          { ...prefs, maximumDuration: 120 },
          { defaultDuration },
        ),
      ).toBeNull();
    },
  );
  it("rejects a default duration outside the configured options", () => {
    expect(validatePreferenceChange(prefs, { defaultDuration: 70 })).toContain("default");
  });
  it("validates cross-setting constraints", () => {
    expect(validatePreferenceChange(prefs, { maximumDuration: 90, defaultDuration: 120 })).toContain("default");
    expect(validatePreferenceChange(prefs, { maximumChannels: 2 }, 3)).toMatch(/channels.*remove/i);
    expect(validatePreferenceChange(prefs, { maximumChannels: 3 }, 3)).toBeNull();
    expect(validatePreferenceChange(prefs, { theme: "dark" })).toBeNull();
    expect(validatePreferenceChange(prefs, { dataSaver: true })).toBeNull();
    expect(
      validatePreferenceChange(prefs, {
        dataSaver: "yes" as unknown as boolean,
      }),
    ).toContain("Data saver");
  });
  it("moves the default duration to the new maximum when the old default is no longer offered", async () => {
    let published = prefs;
    const queue = createPreferenceUpdateQueue(
      prefs,
      async () => undefined,
      (next) => {
        published = next;
      },
    );

    expect(await queue.updatePreferences({ maximumDuration: 120 })).toBeNull();
    expect(published).toEqual({
      ...prefs,
      maximumDuration: 120,
      defaultDuration: 120,
    });
  });
  it("retains concurrent preference changes in the update queue", async () => {
    const resolvers: Array<() => void> = [];
    const saved: Preferences[] = [];
    let published = prefs;
    const queue = createPreferenceUpdateQueue(
      prefs,
      async (next) => {
        saved.push(next);
        await new Promise<void>((resolve) => resolvers.push(resolve));
      },
      (next) => {
        published = next;
      },
    );

    const first = queue.updatePreferences({ videosPerChannel: 11 });
    const second = queue.updatePreferences({ theme: "dark" });
    await Promise.resolve();
    await Promise.resolve();
    expect(saved).toHaveLength(1);

    resolvers[0]();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(saved).toHaveLength(2);
    resolvers[1]();
    expect(await first).toBeNull();
    expect(await second).toBeNull();
    expect(published).toEqual({ ...prefs, videosPerChannel: 11, theme: "dark" });
  });
});
