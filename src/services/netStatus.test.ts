import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-native", () => ({
  Platform: {
    select: (options: { default: string }) => options.default,
  },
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
  return import("./netStatus.js");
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

  it("checks the device before YouTube and reports success independently", async () => {
    const calls: string[] = [];
    const { checkNetworkStatus } = await loadService();

    await expect(
      checkNetworkStatus({
        device: async () => {
          calls.push("device");
          return true;
        },
        youtube: async () => {
          calls.push("youtube");
          return true;
        },
      }),
    ).resolves.toEqual({
      device: { status: "Available" },
      youtube: { status: "Available" },
    });
    expect(calls).toEqual(["device", "youtube"]);
  });

  it("skips YouTube and gives device guidance when the device is unavailable", async () => {
    const youtube = vi.fn();
    const { checkNetworkStatus, DEVICE_NETWORK_GUIDANCE } = await loadService();

    await expect(
      checkNetworkStatus({ device: async () => false, youtube }),
    ).resolves.toEqual({
      device: { status: "Unavailable", guidance: DEVICE_NETWORK_GUIDANCE },
      youtube: { status: "Unavailable", guidance: DEVICE_NETWORK_GUIDANCE },
    });
    expect(youtube).not.toHaveBeenCalled();
  });

  it("reports direct YouTube failures with try-again-later guidance", async () => {
    const { checkNetworkStatus, YOUTUBE_NETWORK_GUIDANCE } = await loadService();

    await expect(
      checkNetworkStatus({
        device: async () => true,
        youtube: async () => false,
      }),
    ).resolves.toEqual({
      device: { status: "Available" },
      youtube: { status: "Unavailable", guidance: YOUTUBE_NETWORK_GUIDANCE },
    });
  });

  it("supports retrying a failed check with fresh adapter results", async () => {
    let available = false;
    const device = vi.fn(async () => available);
    const youtube = vi.fn(async () => true);
    const { checkNetworkStatus } = await loadService();

    await expect(checkNetworkStatus({ device, youtube })).resolves.toMatchObject({
      device: { status: "Unavailable" },
      youtube: { status: "Unavailable" },
    });

    available = true;
    await expect(checkNetworkStatus({ device, youtube })).resolves.toEqual({
      device: { status: "Available" },
      youtube: { status: "Available" },
    });
    expect(device).toHaveBeenCalledTimes(2);
    expect(youtube).toHaveBeenCalledTimes(1);
  });

  it("turns a hung device or YouTube check into a terminal result", async () => {
    const { checkNetworkStatus, DEVICE_NETWORK_GUIDANCE, YOUTUBE_NETWORK_GUIDANCE } =
      await loadService();

    await expect(
      checkNetworkStatus(
        { device: () => new Promise<boolean>(() => {}), youtube: vi.fn() },
        1,
      ),
    ).resolves.toMatchObject({
      device: { status: "Unavailable", guidance: DEVICE_NETWORK_GUIDANCE },
      youtube: { status: "Unavailable", guidance: DEVICE_NETWORK_GUIDANCE },
    });
    await expect(
      checkNetworkStatus(
        { device: async () => true, youtube: () => new Promise<boolean>(() => {}) },
        1,
      ),
    ).resolves.toMatchObject({
      device: { status: "Available" },
      youtube: { status: "Unavailable", guidance: YOUTUBE_NETWORK_GUIDANCE },
    });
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

    await expect(import("../../app/(tabs)/settings.js")).resolves.toHaveProperty(
      "default",
    );
  });
});
