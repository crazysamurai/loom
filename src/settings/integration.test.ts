import { describe, expect, it, vi } from "vitest";
import { refreshFeed } from "../feed/refresh";
import { validateChannelAddition } from "../storage/channels";
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  type PreferenceStorage,
} from "./preferences";

function storage(value: string | null): PreferenceStorage & { value: string | null } {
  return {
    value,
    async getItem() { return value; },
    async setItem(_key, next) { value = next; },
  };
}

describe("settings integration contracts", () => {
  it("repairs stored settings while preserving valid values across reload", async () => {
    const first = storage(
      JSON.stringify({
        ...DEFAULT_PREFERENCES,
        videosPerChannel: 15,
        maximumDuration: 180,
        defaultDuration: 180,
        maximumChannels: 0,
        dataSaver: true,
      }),
    );

    const loaded = await loadPreferences(first);
    const restarted = await loadPreferences(storage(JSON.stringify(loaded)));

    expect(loaded).toEqual({
      ...DEFAULT_PREFERENCES,
      videosPerChannel: 15,
      maximumDuration: 180,
      defaultDuration: 180,
      dataSaver: true,
    });
    expect(restarted).toEqual(loaded);
  });

  it("passes the saved feed limit to every channel and filters short videos", async () => {
    const channels = [{ id: 1 }, { id: 2 }];
    const fetchUploadsPage = vi.fn(async (channel: { id: number }, limit: number) => ({
      videos: [
        {
          id: `${channel.id}-short`,
          durationSeconds: 60,
          publishedAt: `2026-01-0${channel.id}`,
        },
        {
          id: `${channel.id}-${limit}`,
          durationSeconds: limit * 60,
          publishedAt: `2026-02-0${channel.id}`,
        },
      ],
      nextPageToken: null,
    }));
    const saveFeed = vi.fn(async () => undefined);

    const feed = await refreshFeed(channels, 15, fetchUploadsPage, saveFeed);

    expect(fetchUploadsPage).toHaveBeenCalledWith(channels[0], 15);
    expect(fetchUploadsPage).toHaveBeenCalledWith(channels[1], 15);
    expect(feed).toHaveLength(2);
    expect(feed.every((video) => video.durationSeconds > 180)).toBe(true);
    expect(saveFeed).toHaveBeenCalledOnce();
  });

  it("enforces channel limits without removing existing subscriptions", () => {
    expect(validateChannelAddition(11, 12)).toBeNull();
    expect(validateChannelAddition(12, 12)).toBe("Maximum 12 channels allowed");
  });
});
