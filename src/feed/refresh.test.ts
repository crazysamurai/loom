import { describe, expect, it, vi } from "vitest";
import { refreshFeed } from "./refresh";

const channels = [
  { id: "first", name: "First" },
  { id: "second", name: "Second" },
];
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("refreshFeed", () => {
  it("uses the paged fetcher with the configured limit for every channel and merges the results", async () => {
    const fetchUploadsPage = vi.fn(async (channel: { id: string }, limit: number) => ({
      videos: [
        {
          id: `${channel.id}-short`,
          durationSeconds: 60,
          publishedAt:
            channel.id === "first" ? "2026-01-03" : "2026-01-04",
        },
        {
          id: `${channel.id}-${limit}`,
          durationSeconds: 240,
          publishedAt:
            channel.id === "first" ? "2026-01-01" : "2026-01-02",
        },
      ],
      nextPageToken: null,
    }));
    const saveFeed = vi.fn().mockResolvedValue(undefined);

    const feed = await refreshFeed(channels, 15, fetchUploadsPage, saveFeed);

    expect(fetchUploadsPage).toHaveBeenCalledWith(channels[0], 15);
    expect(fetchUploadsPage).toHaveBeenCalledWith(channels[1], 15);
    expect(feed.map((video) => video.id)).toEqual([
      "second-15",
      "first-15",
    ]);
    expect(saveFeed).toHaveBeenCalledWith(feed);
  });

  it("refreshes at most four channels at once and still finishes every channel", async () => {
    const manyChannels = Array.from({ length: 10 }, (_, index) => ({
      id: index,
    }));
    const pending = new Map<number, () => void>();
    let active = 0;
    let maximumActive = 0;

    const fetchUploadsPage = vi.fn((channel: { id: number }) => {
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      return new Promise<{ videos: { durationSeconds: number; publishedAt: string }[]; nextPageToken: null }>(
        (resolve) => {
          pending.set(channel.id, () => {
            active -= 1;
            resolve({
              videos: [
                {
                  durationSeconds: 240,
                  publishedAt: `2026-01-${String(channel.id + 1).padStart(2, "0")}`,
                },
              ],
              nextPageToken: null,
            });
          });
        },
      );
    });
    const saveFeed = vi.fn().mockResolvedValue(undefined);

    const refresh = refreshFeed(manyChannels, 10, fetchUploadsPage, saveFeed);
    await flush();

    expect(fetchUploadsPage).toHaveBeenCalledTimes(4);
    expect(maximumActive).toBe(4);

    while (pending.size > 0 || fetchUploadsPage.mock.calls.length < 10) {
      if (pending.size === 0) {
        await flush();
        continue;
      }
      const [id, release] = pending.entries().next().value!;
      pending.delete(id);
      release();
      await flush();
    }

    const feed = await refresh;
    expect(fetchUploadsPage).toHaveBeenCalledTimes(10);
    expect(maximumActive).toBe(4);
    expect(feed).toHaveLength(10);
    expect(saveFeed).toHaveBeenCalledOnce();
  });

  it("fails the whole refresh without saving or starting new channels after one channel fails", async () => {
    const manyChannels = Array.from({ length: 6 }, (_, index) => ({
      id: index,
    }));
    const pending = new Map<
      number,
      { resolve: () => void; reject: (error: Error) => void }
    >();
    const fetchUploadsPage = vi.fn(
      (channel: { id: number }) =>
        new Promise<{ videos: { durationSeconds: number; publishedAt: string }[]; nextPageToken: null }>(
          (resolve, reject) => {
            pending.set(channel.id, {
              resolve: () =>
                resolve({
                  videos: [
                    { durationSeconds: 240, publishedAt: "2026-01-01" },
                  ],
                  nextPageToken: null,
                }),
              reject,
            });
          },
        ),
    );
    const saveFeed = vi.fn().mockResolvedValue(undefined);

    const refresh = refreshFeed(manyChannels, 10, fetchUploadsPage, saveFeed);
    const outcome = refresh.then(
      () => null,
      (error: unknown) => error,
    );
    await flush();
    expect(fetchUploadsPage).toHaveBeenCalledTimes(4);

    const first = pending.get(0)!;
    pending.delete(0);
    first.reject(new Error("channel failed"));
    await flush();

    for (const id of [...pending.keys()]) {
      const request = pending.get(id)!;
      pending.delete(id);
      request.resolve();
    }
    await flush();

    const error = await outcome;
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("channel failed");
    expect(fetchUploadsPage).toHaveBeenCalledTimes(4);
    expect(fetchUploadsPage).not.toHaveBeenCalledWith(
      manyChannels[4],
      10,
    );
    expect(saveFeed).not.toHaveBeenCalled();
  });
});
