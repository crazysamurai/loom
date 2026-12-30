import type { Video } from "../services/ytService";

function publishedTime(video: Video) {
  const time = Date.parse(video.publishedAt);
  return Number.isNaN(time) ? 0 : time;
}

export function mergeVideoPages(
  current: readonly Video[],
  incoming: readonly Video[],
): Video[] {
  const byId = new Map<string, Video>();
  for (const video of current) byId.set(video.id, video);
  for (const video of incoming) byId.set(video.id, video);

  return [...byId.values()].sort(
    (left, right) => publishedTime(right) - publishedTime(left),
  );
}

export function mergePlaylistVideoPages(
  current: readonly Video[],
  incoming: readonly Video[],
): Video[] {
  const merged = [...current];
  const indexById = new Map(merged.map((video, index) => [video.id, index]));
  for (const video of incoming) {
    const existingIndex = indexById.get(video.id);
    if (existingIndex !== undefined) {
      merged[existingIndex] = video;
    } else {
      indexById.set(video.id, merged.length);
      merged.push(video);
    }
  }
  return merged;
}

