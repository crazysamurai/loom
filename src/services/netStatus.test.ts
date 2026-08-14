import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-native", () => ({
  Pressable: () => null,
  ScrollView: () => null,
  StyleSheet: { create: (styles: Record<string, unknown>) => styles },
  Text: () => null,
  View: () => null,
}));

vi.mock("expo-router", () => ({
  Link: () => null,
  useFocusEffect: () => undefined,
}));

vi.mock("expo-network", () => ({
  getNetworkStateAsync: vi.fn(),
}));

const originalApiKey = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;
const originalFetch = globalThis.fetch;

async function loadService() {
  return import("./netStatus");
}

describe("netStatus", () => {
  afterEach(() => {
    process.env.EXPO_PUBLIC_YOUTUBE_API_KEY = originalApiKey;
    globalThis.fetch = originalFetch;
    vi.resetModules();
  });

  it("returns false when the YouTube API key is missing", async () => {
    delete process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as typeof fetch;

    const { ytApiStatus } = await loadService();

    await expect(ytApiStatus()).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [true, true],
    [false, false],
  ])(
    "returns %s when fetch resolves with ok=%s",
    async (ok, expected) => {
      process.env.EXPO_PUBLIC_YOUTUBE_API_KEY = "test-key";
      const fetchMock = vi.fn().mockResolvedValue({ ok });
      globalThis.fetch = fetchMock as typeof fetch;

      const { ytApiStatus } = await loadService();

      await expect(ytApiStatus()).resolves.toBe(expected);
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("key=test-key"),
        { method: "GET" },
      );
    },
  );

  it("imports the settings screen without requiring the API key up front", async () => {
    delete process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;
    globalThis.fetch = vi.fn() as typeof fetch;

    await expect(import("../../app/settings")).resolves.toHaveProperty(
      "default",
    );
  });
});
