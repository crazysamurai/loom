import type { Channel } from "../storage/channels";
import type { Video } from "../services/ytService";
import type { FeedCache } from "../storage/feed";
import {
  FEED_CHECK_INTERVAL_MS,
  countUnseenVideos,
  hasNewVideos,
  isFeedFreshForLaunch,
} from "./cache";

export type FeedScreen = "loading" | "offline" | "error" | "feed";
export type FeedBanner = "offline" | "new" | "error" | null;

export type FeedState = {
  screen: FeedScreen;
  channels: Channel[];
  videos: Video[];
  refreshing: boolean;
  banner: FeedBanner;
  unseenCount: number;
  revision: number;
};

export type FeedControllerDeps = {
  now?: () => number;
  loadChannels: () => Promise<Channel[]>;
  loadFeed: () => Promise<FeedCache | null>;
  saveFeed: (videos: Video[], timestamp: number) => Promise<void>;
  touchFeed: (timestamp: number) => Promise<void>;
  fetchFeed: (channels: Channel[], videosPerChannel: number) => Promise<Video[]>;
  videosPerChannel: () => number;
  isOnline: () => Promise<boolean>;
  onChange: (state: FeedState) => void;
  setTimeout?: (callback: () => void, ms: number) => unknown;
  clearTimeout?: (handle: unknown) => void;
};

function channelSnapshot(channels: readonly Channel[]) {
  return channels
    .map((channel) => channel.id)
    .sort()
    .join(",");
}

export class FeedController {
  private readonly now: () => number;
  private readonly scheduleTimeout: (
    callback: () => void,
    ms: number,
  ) => unknown;
  private readonly clearScheduledTimeout: (handle: unknown) => void;

  private focused = false;
  private active = true;
  private launchPending = true;
  private online: boolean | null = null;
  private offline = false;
  private bannerError = false;
  private forceCheckOnFocus = false;

  private cache: FeedCache | null = null;
  private displayed: Video[] = [];
  private channels: Channel[] = [];
  private screen: FeedScreen = "loading";
  private refreshing = false;
  private revision = 0;
  private channelSnapshot = "";

  private timer: unknown = null;
  private nextCheckAt: number | null = null;
  private requestId = 0;
  private autoInFlight: number | null = null;

  constructor(private readonly deps: FeedControllerDeps) {
    this.now = deps.now ?? (() => Date.now());
    this.scheduleTimeout = deps.setTimeout ?? ((callback, ms) => setTimeout(callback, ms));
    this.clearScheduledTimeout = deps.clearTimeout ?? ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  }

  getState(): FeedState {
    const unseenCount = countUnseenVideos(
      this.cache?.videos ?? [],
      this.displayed,
    );
    return {
      screen: this.screen,
      channels: this.channels,
      videos: this.displayed,
      refreshing: this.refreshing,
      banner: this.currentBanner(unseenCount),
      unseenCount,
      revision: this.revision,
    };
  }

  private currentBanner(unseenCount: number): FeedBanner {
    if (this.screen !== "feed") return null;
    if (this.offline) return "offline";
    if (this.bannerError) return "error";
    if (unseenCount > 0) return "new";
    return null;
  }

  private emit() {
    this.deps.onChange(this.getState());
  }

  private clearTimer() {
    if (this.timer !== null) {
      this.clearScheduledTimeout(this.timer);
      this.timer = null;
    }
  }

  private scheduleCheck(at: number) {
    this.clearTimer();
    this.nextCheckAt = at;
    if (!this.focused || !this.active || !this.online) return;
    const delay = Math.max(0, at - this.now());
    this.timer = this.scheduleTimeout(() => {
      this.timer = null;
      void this.runAutomaticCheck();
    }, delay);
  }

  async focus() {
    this.focused = true;
    this.clearTimer();
    const online = await this.deps.isOnline();
    if (!this.focused) return;
    this.online = online;

    if (this.launchPending) {
      this.launchPending = false;
      await this.handleLaunch(online);
      return;
    }

    if (!online) {
      this.offline = true;
      if (this.screen === "error") {
        this.screen = "offline";
        this.emit();
      } else if (this.screen === "feed") {
        this.emit();
      }
      return;
    }

    if (this.screen === "offline") {
      await this.recoverFromOfflineLaunch();
      return;
    }
    if (this.screen === "error" || this.screen === "loading") return;

    await this.hydrateSessionFocus();
  }

  blur() {
    this.focused = false;
    this.clearTimer();
  }

  async appStateChanged(active: boolean) {
    if (active === this.active) return;
    this.active = active;
    if (!active) {
      this.clearTimer();
      return;
    }

    this.launchPending = true;
    this.clearTimer();
    if (this.focused) {
      this.launchPending = false;
      await this.handleLaunch(await this.deps.isOnline());
    }
  }

  async networkChanged(online: boolean) {
    const wasOnline = this.online;
    this.online = online;

    if (!online) {
      this.offline = true;
      this.clearTimer();
      if (this.screen === "feed") {
        this.emit();
      } else if (this.screen === "error") {
        this.screen = "offline";
        this.emit();
      }
      return;
    }

    if (wasOnline === false) {
      if (this.screen === "offline") {
        if (this.focused && this.active) await this.recoverFromOfflineLaunch();
      } else if (this.screen === "feed") {
        this.offline = false;
        if (this.focused && this.active) {
          await this.runAutomaticCheck();
        } else {
          this.forceCheckOnFocus = true;
          this.emit();
        }
      }
    }
  }

  async retryScreen() {
    const online = await this.deps.isOnline();
    this.online = online;
    if (!online) {
      this.screen = "offline";
      this.offline = true;
      this.emit();
      return;
    }
    await this.startBlockingRefresh();
  }

  async tapBanner() {
    if (this.screen !== "feed" || this.offline) return;
    if (this.bannerError) {
      await this.runAutomaticCheck();
      return;
    }

    const latest = await this.deps.loadFeed();
    if (latest) this.cache = latest;
    const next = this.cache?.videos ?? [];
    const changed = countUnseenVideos(next, this.displayed) > 0;
    this.displayed = next;
    if (changed) this.revision += 1;
    this.emit();
  }

  async pullToRefresh() {
    if (this.refreshing) return;
    const online = await this.deps.isOnline();
    this.online = online;
    if (!online) {
      this.offline = true;
      if (this.screen === "feed") {
        this.emit();
      } else {
        this.screen = "offline";
        this.displayed = [];
        this.emit();
      }
      return;
    }

    this.offline = false;
    this.refreshing = true;
    this.clearTimer();
    const id = ++this.requestId;
    this.autoInFlight = null;
    const channels = this.channels;
    const limit = this.deps.videosPerChannel();
    this.emit();

    try {
      const fresh = await this.deps.fetchFeed(channels, limit);
      if (id !== this.requestId) return;
      const timestamp = this.now();
      await this.deps.saveFeed(fresh, timestamp);
      if (id !== this.requestId) return;
      this.cache = { videos: fresh, timestamp };
      this.displayed = fresh;
      this.bannerError = false;
      this.screen = "feed";
      this.online = true;
      this.offline = false;
      this.nextCheckAt = timestamp + FEED_CHECK_INTERVAL_MS;
      this.revision += 1;
    } catch {
      if (id !== this.requestId) return;
      const stillOnline = await this.deps.isOnline();
      if (id !== this.requestId) return;
      this.online = stillOnline;
      const timestamp = this.now();
      if (!stillOnline) {
        this.offline = true;
      } else {
        this.offline = false;
        this.bannerError = true;
      }
      this.nextCheckAt = timestamp + FEED_CHECK_INTERVAL_MS;
    } finally {
      if (id === this.requestId) {
        this.refreshing = false;
        this.emit();
        if (this.focused && this.active && this.online && this.nextCheckAt !== null) {
          this.scheduleCheck(this.nextCheckAt);
        }
      }
    }
  }

  private async handleLaunch(online: boolean) {
    this.clearTimer();
    this.bannerError = false;
    this.forceCheckOnFocus = false;

    if (!online) {
      this.offline = true;
      this.screen = "offline";
      this.displayed = [];
      this.emit();
      return;
    }

    this.offline = false;
    const id = ++this.requestId;
    this.autoInFlight = null;

    let channels: Channel[];
    try {
      channels = await this.deps.loadChannels();
    } catch {
      if (id !== this.requestId) return;
      this.screen = "error";
      this.displayed = [];
      this.emit();
      return;
    }
    if (id !== this.requestId) return;
    this.setChannels(channels);

    const cache = await this.deps.loadFeed();
    if (id !== this.requestId) return;
    this.cache = cache;

    if (channels.length === 0) {
      this.displayed = [];
      this.screen = "feed";
      this.nextCheckAt = null;
      this.clearTimer();
      this.emit();
      return;
    }

    const timestamp = this.now();
    if (cache && isFeedFreshForLaunch(cache.timestamp, timestamp)) {
      this.displayed = cache.videos;
      this.screen = "feed";
      this.offline = false;
      this.bannerError = false;
      this.emit();
      this.scheduleCheck(cache.timestamp + FEED_CHECK_INTERVAL_MS);
      return;
    }

    this.displayed = [];
    this.screen = "loading";
    this.emit();
    await this.fetchBlockingFeed(id, channels);
  }

  private async recoverFromOfflineLaunch() {
    await this.startBlockingRefresh();
  }

  private async startBlockingRefresh(preloadedChannels?: Channel[]) {
    this.clearTimer();
    const id = ++this.requestId;
    this.autoInFlight = null;
    this.screen = "loading";
    this.offline = false;
    this.bannerError = false;
    this.refreshing = false;
    this.displayed = [];
    this.emit();

    let channels = preloadedChannels;
    if (!channels) {
      try {
        channels = await this.deps.loadChannels();
      } catch {
        if (id !== this.requestId) return;
        this.screen = "error";
        this.emit();
        return;
      }
    }
    if (id !== this.requestId) return;
    this.setChannels(channels);

    if (channels.length === 0) {
      const cache = await this.deps.loadFeed();
      if (id !== this.requestId) return;
      this.cache = cache;
      this.displayed = cache?.videos ?? [];
      this.screen = "feed";
      this.emit();
      return;
    }

    await this.fetchBlockingFeed(id, channels);
  }

  private async fetchBlockingFeed(id: number, channels: Channel[]) {
    try {
      const fresh = await this.deps.fetchFeed(
        channels,
        this.deps.videosPerChannel(),
      );
      if (id !== this.requestId) return;
      const timestamp = this.now();
      await this.deps.saveFeed(fresh, timestamp);
      if (id !== this.requestId) return;
      this.cache = { videos: fresh, timestamp };
      this.displayed = fresh;
      this.screen = "feed";
      this.online = true;
      this.offline = false;
      this.bannerError = false;
      this.nextCheckAt = timestamp + FEED_CHECK_INTERVAL_MS;
      this.revision += 1;
      this.emit();
      this.scheduleCheck(this.nextCheckAt);
    } catch {
      if (id !== this.requestId) return;
      const online = await this.deps.isOnline();
      if (id !== this.requestId) return;
      this.online = online;
      this.displayed = [];
      if (!online) {
        this.offline = true;
        this.screen = "offline";
      } else {
        this.offline = false;
        this.screen = "error";
      }
      this.emit();
    }
  }

  private async hydrateSessionFocus() {
    let channels: Channel[];
    try {
      channels = await this.deps.loadChannels();
    } catch {
      this.screen = "error";
      this.displayed = [];
      this.emit();
      return;
    }

    const snapshot = channelSnapshot(channels);
    const channelsChanged = snapshot !== this.channelSnapshot;
    this.setChannels(channels);

    const cache = await this.deps.loadFeed();
    this.cache = cache;
    if (!cache) {
      await this.startBlockingRefresh(channels);
      return;
    }

    const hadUnseen = countUnseenVideos(cache.videos, this.displayed) > 0;
    this.displayed = cache.videos;
    this.screen = "feed";
    this.offline = false;
    if (hadUnseen) this.revision += 1;
    this.emit();

    const timestamp = this.now();
    const dueAt =
      this.nextCheckAt ?? cache.timestamp + FEED_CHECK_INTERVAL_MS;
    const shouldCheck =
      channelsChanged ||
      this.forceCheckOnFocus ||
      timestamp >= dueAt;
    this.forceCheckOnFocus = false;

    if (shouldCheck) {
      await this.runAutomaticCheck();
    } else {
      this.scheduleCheck(dueAt);
    }
  }

  private async runAutomaticCheck() {
    if (!this.online) {
      this.offline = true;
      if (this.screen === "feed") this.emit();
      return;
    }
    if (!this.focused || !this.active || this.screen !== "feed") return;
    if (this.autoInFlight !== null) return;

    this.clearTimer();
    const id = ++this.requestId;
    this.autoInFlight = id;
    const channels = this.channels;
    const limit = this.deps.videosPerChannel();

    try {
      const fresh = await this.deps.fetchFeed(channels, limit);
      if (id !== this.requestId) return;
      const timestamp = this.now();
      const cached = this.cache;

      if (cached && hasNewVideos(fresh, cached.videos)) {
        await this.deps.saveFeed(fresh, timestamp);
        if (id !== this.requestId) return;
        this.cache = { videos: fresh, timestamp };
      } else if (cached) {
        await this.deps.touchFeed(timestamp);
        if (id !== this.requestId) return;
        this.cache = { ...cached, timestamp };
      } else {
        await this.deps.saveFeed(fresh, timestamp);
        if (id !== this.requestId) return;
        this.cache = { videos: fresh, timestamp };
        this.displayed = fresh;
      }

      if (id !== this.requestId) return;
      this.bannerError = false;
      this.offline = false;
      this.online = true;
      this.nextCheckAt = timestamp + FEED_CHECK_INTERVAL_MS;
      this.emit();
      if (this.focused && this.active) this.scheduleCheck(this.nextCheckAt);
    } catch {
      if (id !== this.requestId) return;
      const online = await this.deps.isOnline();
      if (id !== this.requestId) return;
      this.online = online;
      const timestamp = this.now();
      this.nextCheckAt = timestamp + FEED_CHECK_INTERVAL_MS;
      if (!online) {
        this.offline = true;
        this.emit();
      } else {
        this.bannerError = true;
        this.emit();
        this.scheduleCheck(this.nextCheckAt);
      }
    } finally {
      if (this.autoInFlight === id) this.autoInFlight = null;
    }
  }

  private setChannels(channels: Channel[]) {
    this.channels = channels;
    this.channelSnapshot = channelSnapshot(channels);
  }
}
