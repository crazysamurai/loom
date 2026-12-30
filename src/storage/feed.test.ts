import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Video } from "../services/ytService";

const mocks = vi.hoisted(() => ({
  store: new Map<string, string>(),
}));

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async (key: string) => mocks.store.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => {
      mocks.store.set(key, value);
    }),
  },
}));

import { loadFeed, saveFeed, touchFeed } from "./feed";

const video = (id: string): Video => ({
  id,
  channelId: 1,
  avatar: "avatar",
  title: id,
  thumbnail: "thumbnail",
  publishedAt: "2026-01-01",
  publishedAtFormatted: "Yesterday",
  channelTitle: "Channel",
  duration: "PT4M",
  formattedDuration: "4:00",
  durationSeconds: 240,
});

beforeEach(() => {
  mocks.store.clear();
  vi.restoreAllMocks();
});

describe("feed storage", () => {
  it("saves videos with an explicit timestamp and loads them back", async () => {
    const videos = [video("one")];
    await saveFeed(videos, 123);
    expect(await loadFeed()).toEqual({ videos, timestamp: 123 });
  });

  it("defaults the saved timestamp to now", async () => {
    vi.spyOn(Date, "now").mockReturnValue(456);
    await saveFeed([video("one")]);
    expect((await loadFeed())?.timestamp).toBe(456);
  });

  it("advances only the timestamp when a check finds no new videos", async () => {
    const videos = [video("one")];
    await saveFeed(videos, 100);
    await touchFeed(900);
    expect(await loadFeed()).toEqual({ videos, timestamp: 900 });
  });

  it("returns null when no feed is stored", async () => {
    expect(await loadFeed()).toBeNull();
  });
});
