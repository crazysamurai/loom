import { describe, expect, it, vi } from "vitest";
import { FeedController, type FeedState } from "./controller";
import { FEED_CHECK_INTERVAL_MS } from "./cache";
import type { Channel } from "../storage/channels";
import type { Video } from "../services/ytService";
import type { FeedCache } from "../storage/feed";

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

const channel = (id: number): Channel => ({
  id,
  name: `Channel ${id}`,
  handle: `@channel${id}`,
  subscribers: "100 Subscribers",
  image: "avatar",
  uploadsPlaylistId: `uploads-${id}`,
});

const video = (id: string): Video => ({
  id,
  channelId: 1,
  avatar: "avatar",
  title: id,
  thumbnail: "thumbnail",
  publishedAt: "2026-01-01",
  publishedAtFormatted: "Yesterday",
  channelTitle: "Channel 1",
  duration: "PT4M",
  formattedDuration: "4:00",
  durationSeconds: 240,
});

function createHarness(options: {
  online?: boolean;
  cache?: FeedCache | null;
  channels?: Channel[];
} = {}) {
  let online = options.online ?? true;
  let cache = options.cache ?? null;
  let channels = options.channels ?? [channel(1)];
  let now = 1_000_000;

  const timers = new Map<
    number,
    { at: number; callback: () => void }
  >();
  let nextTimerId = 0;
  const setTimeout = vi.fn((callback: () => void, ms: number) => {
    const id = ++nextTimerId;
    timers.set(id, { at: now + ms, callback });
    return id;
  });
  const clearTimeout = vi.fn((handle: unknown) => {
    timers.delete(handle as number);
  });

  const fetchFeed = vi.fn(async (_channels: Channel[], _limit: number) => [] as Video[]);
  const loadChannels = vi.fn(async () => channels);
  const loadFeed = vi.fn(async () => (cache ? { ...cache } : null));
  const saveFeed = vi.fn(async (videos: Video[], timestamp: number) => {
    cache = { videos, timestamp };
  });
  const touchFeed = vi.fn(async (timestamp: number) => {
    if (cache) cache = { ...cache, timestamp };
  });
  let state: FeedState;

  const controller = new FeedController({
    now: () => now,
    loadChannels,
    loadFeed,
    saveFeed,
    touchFeed,
    fetchFeed,
    videosPerChannel: () => 15,
    isOnline: async () => online,
    onChange: (next) => {
      state = next;
    },
    setTimeout,
    clearTimeout,
  });
  state = controller.getState();

  async function advance(ms: number) {
    now += ms;
    while (true) {
      const due = [...timers.entries()]
        .filter(([, timer]) => timer.at <= now)
        .sort((left, right) => left[1].at - right[1].at);
      if (due.length === 0) break;
      const [id, timer] = due[0];
      if (!timers.has(id)) continue;
      timers.delete(id);
      timer.callback();
      await flush();
    }
  }

  return {
    controller,
    fetchFeed,
    loadChannels,
    loadFeed,
    saveFeed,
    touchFeed,
    timers,
    advance,
    getState: () => state,
    getCache: () => cache,
    getNow: () => now,
    setOnline: (next: boolean) => {
      online = next;
    },
    setChannels: (next: Channel[]) => {
      channels = next;
    },
  };
}

describe("FeedController launch and resume", () => {
  it("blocks and displays a fresh pull directly when there is no cache", async () => {
    const harness = createHarness();
    const fresh = [video("one")];
    harness.fetchFeed.mockResolvedValueOnce(fresh);

    await harness.controller.focus();

    expect(harness.getState()).toMatchObject({
      screen: "feed",
      videos: fresh,
      banner: null,
      revision: 1,
    });
    expect(harness.saveFeed).toHaveBeenCalledWith(fresh, harness.getNow());
    expect([...harness.timers.values()][0].at).toBe(
      harness.getNow() + FEED_CHECK_INTERVAL_MS,
    );
  });

  it("uses a cache younger than five minutes without fetching", async () => {
    const cachedVideos = [video("one")];
    const timestamp = 1_000_000 - 4 * 60 * 1000;
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp },
    });

    await harness.controller.focus();

    expect(harness.fetchFeed).not.toHaveBeenCalled();
    expect(harness.getState()).toMatchObject({
      screen: "feed",
      videos: cachedVideos,
      banner: null,
    });
    expect([...harness.timers.values()][0].at).toBe(
      timestamp + FEED_CHECK_INTERVAL_MS,
    );
  });

  it("waits for a fresh pull when the cache is older than five minutes", async () => {
    const cachedVideos = [video("old")];
    const fresh = [video("new")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 6 * 60 * 1000 },
    });
    harness.fetchFeed.mockResolvedValueOnce(fresh);

    await harness.controller.focus();

    expect(harness.getState()).toMatchObject({
      screen: "feed",
      videos: fresh,
      banner: null,
    });
    expect(harness.saveFeed).toHaveBeenCalledWith(fresh, harness.getNow());
  });

  it("shows the full error screen if a blocking launch refresh fails while online", async () => {
    const harness = createHarness({
      cache: { videos: [video("cached")], timestamp: 1_000_000 - 6 * 60 * 1000 },
    });
    harness.fetchFeed.mockRejectedValueOnce(new Error("boom"));

    await harness.controller.focus();

    expect(harness.getState()).toMatchObject({
      screen: "error",
      videos: [],
      banner: null,
    });
  });

  it("shows the offline screen on an offline launch and ignores cache on reconnect", async () => {
    const harness = createHarness({
      online: false,
      cache: { videos: [video("cached")], timestamp: 1_000_000 - 60 * 1000 },
    });

    await harness.controller.focus();
    expect(harness.getState().screen).toBe("offline");
    expect(harness.fetchFeed).not.toHaveBeenCalled();

    const fresh = [video("fresh")];
    harness.fetchFeed.mockResolvedValueOnce(fresh);
    harness.setOnline(true);
    await harness.controller.networkChanged(true);

    expect(harness.getState()).toMatchObject({
      screen: "feed",
      videos: fresh,
      banner: null,
    });
    expect(harness.saveFeed).toHaveBeenCalledWith(fresh, harness.getNow());
  });

  it("treats returning from background as a launch and refreshes a stale cache", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();

    await harness.controller.appStateChanged(false);
    await harness.advance(6 * 60 * 1000);
    const fresh = [video("two"), ...cachedVideos];
    harness.fetchFeed.mockResolvedValueOnce(fresh);
    await harness.controller.appStateChanged(true);

    expect(harness.getState()).toMatchObject({
      screen: "feed",
      videos: fresh,
      banner: null,
    });
  });
});

describe("FeedController automatic checks", () => {
  it("updates cache and raises the banner at fifteen minutes without replacing the display", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    const fresh = [video("two"), ...cachedVideos];
    harness.fetchFeed.mockResolvedValueOnce(fresh);

    await harness.advance(13 * 60 * 1000);
    expect(harness.fetchFeed).not.toHaveBeenCalled();
    await harness.advance(1 * 60 * 1000);

    expect(harness.saveFeed).toHaveBeenCalledWith(fresh, harness.getNow());
    expect(harness.getState()).toMatchObject({
      videos: cachedVideos,
      banner: "new",
      unseenCount: 1,
    });

    harness.fetchFeed.mockResolvedValueOnce(fresh);
    await harness.advance(FEED_CHECK_INTERVAL_MS);

    expect(harness.saveFeed).toHaveBeenCalledTimes(1);
    expect(harness.touchFeed).toHaveBeenCalledWith(harness.getNow());
    expect(harness.getState()).toMatchObject({
      videos: cachedVideos,
      banner: "new",
      unseenCount: 1,
    });
  });

  it("only advances the timestamp when a check finds no new videos", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    harness.fetchFeed.mockResolvedValueOnce(cachedVideos);

    await harness.advance(FEED_CHECK_INTERVAL_MS);

    expect(harness.saveFeed).not.toHaveBeenCalled();
    expect(harness.touchFeed).toHaveBeenCalledWith(harness.getNow());
    expect(harness.getCache()?.timestamp).toBe(harness.getNow());
    expect(harness.getState()).toMatchObject({
      videos: cachedVideos,
      banner: null,
    });
  });

  it("keeps the feed visible with the offline banner and compares on reconnect", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();

    harness.setOnline(false);
    await harness.controller.networkChanged(false);
    expect(harness.getState()).toMatchObject({
      screen: "feed",
      videos: cachedVideos,
      banner: "offline",
    });
    expect(harness.timers.size).toBe(0);

    const fresh = [video("two"), ...cachedVideos];
    harness.fetchFeed.mockResolvedValueOnce(fresh);
    harness.setOnline(true);
    await harness.controller.networkChanged(true);

    expect(harness.getState()).toMatchObject({
      videos: cachedVideos,
      banner: "new",
      unseenCount: 1,
    });
    expect(harness.getCache()?.videos).toEqual(fresh);

    const fetches = harness.fetchFeed.mock.calls.length;
    await harness.controller.tapBanner();

    expect(harness.getState()).toMatchObject({
      videos: fresh,
      banner: null,
      unseenCount: 0,
    });
    expect(harness.fetchFeed).toHaveBeenCalledTimes(fetches);
  });

  it("shows the error banner on online failure and clears it on a successful retry", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    harness.fetchFeed.mockRejectedValueOnce(new Error("api down"));

    await harness.advance(FEED_CHECK_INTERVAL_MS);
    expect(harness.getState()).toMatchObject({
      videos: cachedVideos,
      banner: "error",
    });

    const fresh = [video("two"), ...cachedVideos];
    harness.fetchFeed.mockResolvedValueOnce(fresh);
    await harness.controller.tapBanner();

    expect(harness.getState()).toMatchObject({
      videos: cachedVideos,
      banner: "new",
      unseenCount: 1,
    });
  });

  it("keeps the unseen banner through an offline interruption and reconnect check", async () => {
    const cachedVideos = [video("one")];
    const fresh = [video("two"), ...cachedVideos];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    harness.fetchFeed.mockResolvedValueOnce(fresh);
    await harness.advance(FEED_CHECK_INTERVAL_MS);
    expect(harness.getState()).toMatchObject({ banner: "new", unseenCount: 1 });

    harness.setOnline(false);
    await harness.controller.networkChanged(false);
    expect(harness.getState()).toMatchObject({
      banner: "offline",
      videos: cachedVideos,
    });

    harness.fetchFeed.mockResolvedValueOnce(fresh);
    harness.setOnline(true);
    await harness.controller.networkChanged(true);

    expect(harness.getState()).toMatchObject({
      banner: "new",
      unseenCount: 1,
      videos: cachedVideos,
    });
  });

  it("runs an overdue check when returning to Feed after fifteen minutes away", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    harness.controller.blur();
    await harness.advance(FEED_CHECK_INTERVAL_MS);

    const fresh = [video("two"), ...cachedVideos];
    harness.fetchFeed.mockResolvedValueOnce(fresh);
    await harness.controller.focus();

    expect(harness.fetchFeed).toHaveBeenCalledTimes(1);
    expect(harness.getState()).toMatchObject({
      videos: cachedVideos,
      banner: "new",
      unseenCount: 1,
    });
  });

  it("runs an immediate compare when channels change on focus", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    harness.controller.blur();

    harness.setChannels([channel(1), channel(2)]);
    const fresh = [video("two"), ...cachedVideos];
    harness.fetchFeed.mockResolvedValueOnce(fresh);
    await harness.controller.focus();

    expect(harness.fetchFeed).toHaveBeenCalledTimes(1);
    expect(harness.getState()).toMatchObject({
      videos: cachedVideos,
      banner: "new",
    });
  });
});

describe("FeedController pull, navigation and in-flight checks", () => {
  it("hydrates the latest committed cache when returning to Feed and clears the banner", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    const fresh = [video("two"), ...cachedVideos];
    harness.fetchFeed.mockResolvedValueOnce(fresh);
    await harness.advance(FEED_CHECK_INTERVAL_MS);
    expect(harness.getState().banner).toBe("new");

    harness.controller.blur();
    await harness.controller.focus();

    expect(harness.getState()).toMatchObject({
      videos: fresh,
      banner: null,
      unseenCount: 0,
    });
    expect(harness.fetchFeed).toHaveBeenCalledTimes(1);
  });

  it("force-pulls and displays directly from manual refresh, clearing any banner", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    harness.fetchFeed.mockResolvedValueOnce([video("two"), ...cachedVideos]);
    await harness.advance(FEED_CHECK_INTERVAL_MS);
    expect(harness.getState().banner).toBe("new");

    const pulled = [video("one")];
    harness.fetchFeed.mockResolvedValueOnce(pulled);
    await harness.controller.pullToRefresh();

    expect(harness.saveFeed).toHaveBeenLastCalledWith(pulled, harness.getNow());
    expect(harness.getState()).toMatchObject({
      videos: pulled,
      banner: null,
      refreshing: false,
    });
  });

  it("shows the error banner when manual refresh fails online", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();
    harness.fetchFeed.mockRejectedValueOnce(new Error("offline-ish"));

    await harness.controller.pullToRefresh();

    expect(harness.getState()).toMatchObject({
      screen: "feed",
      videos: cachedVideos,
      banner: "error",
      refreshing: false,
    });
  });

  it("lets a check finish silently while blurred and shows fresh cache on return", async () => {
    const cachedVideos = [video("one")];
    const harness = createHarness({
      cache: { videos: cachedVideos, timestamp: 1_000_000 - 60 * 1000 },
    });
    await harness.controller.focus();

    let resolveFetch: (videos: Video[]) => void = () => undefined;
    const pending = new Promise<Video[]>((resolve) => {
      resolveFetch = resolve;
    });
    harness.fetchFeed.mockReturnValueOnce(pending);

    await harness.advance(FEED_CHECK_INTERVAL_MS);
    harness.controller.blur();
    const fresh = [video("two"), ...cachedVideos];
    resolveFetch(fresh);
    await flush();

    expect(harness.getCache()?.videos).toEqual(fresh);
    await harness.controller.focus();

    expect(harness.getState()).toMatchObject({
      videos: fresh,
      banner: null,
    });
    expect(harness.fetchFeed).toHaveBeenCalledTimes(1);
  });
});
