import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@expo/vector-icons/FontAwesome", () => ({
  default: () => null,
}));

vi.mock("expo-constants", () => ({
  default: { expoConfig: { name: "Loom", version: "0.1.1-alpha" } },
}));

vi.mock("react-native", () => ({
  Image: () => null,
  Linking: { openURL: vi.fn() },
  Pressable: () => null,
  ScrollView: () => null,
  StyleSheet: { create: (styles: Record<string, unknown>) => styles },
  Text: () => null,
  View: () => null,
}));

const originalApiKey = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;
const originalFetch = globalThis.fetch;

describe("about route", () => {
  afterEach(() => {
    process.env.EXPO_PUBLIC_YOUTUBE_API_KEY = originalApiKey;
    globalThis.fetch = originalFetch;
  });

  it("imports the about screen without requiring the API key up front", async () => {
    delete process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;
    globalThis.fetch = vi.fn() as typeof fetch;

    await expect(import("./about.js")).resolves.toHaveProperty("default");
  });
});
