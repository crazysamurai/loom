import { describe, expect, it, vi } from "vitest";
import { refreshFeed } from "./refresh";

const channels = [
  { id: "first", name: "First" },
  { id: "second", name: "Second" },
];

describe("refreshFeed", () => {
  it("requests the configured number of videos from every subscribed channel", async () => {
    const fetchUploads = vi
      .fn()
      .mockResolvedValueOnce([{ durationSeconds: 240, publishedAt: "2026-01-01" }])
      .mockResolvedValueOnce([{ durationSeconds: 240, publishedAt: "2026-01-02" }]);
    const saveFeed = vi.fn().mockResolvedValue(undefined);

    await refreshFeed(channels, 15, fetchUploads, saveFeed);

    expect(fetchUploads).toHaveBeenNthCalledWith(1, channels[0], 15);
    expect(fetchUploads).toHaveBeenNthCalledWith(2, channels[1], 15);
    expect(saveFeed).toHaveBeenCalledWith([
      { durationSeconds: 240, publishedAt: "2026-01-02" },
      { durationSeconds: 240, publishedAt: "2026-01-01" },
    ]);
  });
});
