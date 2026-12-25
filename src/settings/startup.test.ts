import { describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES } from "./preferences";
import { loadStartupPreferences } from "./startup";

describe("settings startup", () => {
  it("reports a read failure without writing defaults, then loads saved settings on retry", async () => {
    const saved = { ...DEFAULT_PREFERENCES, theme: "dark" as const, videosPerChannel: 15 };
    const storage = {
      getItem: vi.fn()
        .mockRejectedValueOnce(new Error("Storage unavailable"))
        .mockResolvedValueOnce(JSON.stringify(saved)),
      setItem: vi.fn(),
    };

    expect(await loadStartupPreferences(storage, "light")).toEqual({ status: "error" });
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(await loadStartupPreferences(storage, "light")).toEqual({
      status: "ready", preferences: saved,
    });
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("reports a failed initial write and retries it successfully", async () => {
    const storage = {
      getItem: vi.fn().mockResolvedValue(null),
      setItem: vi.fn()
        .mockRejectedValueOnce(new Error("Storage unavailable"))
        .mockResolvedValueOnce(undefined),
    };
    const defaults = { ...DEFAULT_PREFERENCES, theme: "dark" };

    expect(await loadStartupPreferences(storage, "dark")).toEqual({ status: "error" });
    expect(await loadStartupPreferences(storage, "dark")).toEqual({
      status: "ready", preferences: defaults,
    });
    expect(storage.getItem).toHaveBeenCalledTimes(2);
    expect(storage.setItem).toHaveBeenLastCalledWith("preferences", JSON.stringify(defaults));
  });

  it("uses repaired preferences when the repair write fails", async () => {
    const original = JSON.stringify({ ...DEFAULT_PREFERENCES, videosPerChannel: 15, dataSaver: null });
    const storage = {
      getItem: vi.fn().mockResolvedValue(original),
      setItem: vi.fn().mockRejectedValue(new Error("Write failed")),
    };

    expect(await loadStartupPreferences(storage, "light")).toEqual({
      status: "ready", preferences: { ...DEFAULT_PREFERENCES, videosPerChannel: 15 },
    });
    storage.setItem.mockResolvedValueOnce(undefined);
    expect(await loadStartupPreferences(storage, "light")).toEqual({
      status: "ready", preferences: { ...DEFAULT_PREFERENCES, videosPerChannel: 15 },
    });
  });
});
