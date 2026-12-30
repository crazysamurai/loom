import { describe, expect, it } from "vitest";
import {
  FEED_CHECK_INTERVAL_MS,
  FEED_LAUNCH_FRESH_MS,
  countUnseenVideos,
  hasNewVideos,
  isFeedFreshForLaunch,
} from "./cache";
import type { Video } from "../services/ytService";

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

describe("feed cache helpers", () => {
  it("treats caches under five minutes as fresh for launch", () => {
    const now = 10_000_000;
    expect(isFeedFreshForLaunch(now - FEED_LAUNCH_FRESH_MS + 1, now)).toBe(true);
    expect(isFeedFreshForLaunch(now - FEED_LAUNCH_FRESH_MS, now)).toBe(false);
    expect(isFeedFreshForLaunch(now - FEED_LAUNCH_FRESH_MS - 1, now)).toBe(false);
  });

  it("only reports new videos when a fresh ID is missing from cache", () => {
    const cached = [video("one"), video("two")];
    expect(hasNewVideos([video("two"), video("one")], cached)).toBe(false);
    expect(hasNewVideos([video("one")], cached)).toBe(false);
    expect(hasNewVideos([{ ...video("two"), title: "changed" }], cached)).toBe(
      false,
    );
    expect(hasNewVideos([video("one"), video("three")], cached)).toBe(true);
  });

  it("counts cached videos the displayed feed has not shown yet", () => {
    expect(
      countUnseenVideos(
        [video("one"), video("two"), video("three")],
        [video("one")],
      ),
    ).toBe(2);
    expect(countUnseenVideos([video("one")], [video("one")])).toBe(0);
  });

  it("uses a fifteen minute check interval", () => {
    expect(FEED_CHECK_INTERVAL_MS).toBe(15 * 60 * 1000);
  });
});
