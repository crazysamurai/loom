import type { Video } from "../services/ytService";

export const FEED_LAUNCH_FRESH_MS = 5 * 60 * 1000;
export const FEED_CHECK_INTERVAL_MS = 15 * 60 * 1000;

export function isFeedFreshForLaunch(timestamp: number, now: number) {
  return now - timestamp < FEED_LAUNCH_FRESH_MS;
}

export function hasNewVideos(
  freshVideos: readonly Video[],
  cachedVideos: readonly Video[],
) {
  const cachedIds = new Set(cachedVideos.map((video) => video.id));
  return freshVideos.some((video) => !cachedIds.has(video.id));
}

export function countUnseenVideos(
  cachedVideos: readonly Video[],
  displayedVideos: readonly Video[],
) {
  const displayedIds = new Set(displayedVideos.map((video) => video.id));
  return cachedVideos.filter((video) => !displayedIds.has(video.id)).length;
}
