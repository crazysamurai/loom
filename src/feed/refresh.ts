type FeedVideo = {
  durationSeconds: number;
  publishedAt: string;
};

export type FeedUploadsPage<Video> = {
  videos: Video[];
  nextPageToken: string | null;
};

export const FEED_REFRESH_CONCURRENCY = 4;

export async function fetchFeed<Channel, Video extends FeedVideo>(
  channels: readonly Channel[],
  videosPerChannel: number,
  fetchUploadsPage: (
    channel: Channel,
    limit: number,
  ) => Promise<FeedUploadsPage<Video>>,
  concurrency = FEED_REFRESH_CONCURRENCY,
) {
  const results: Video[][] = new Array(channels.length);
  const workerCount = Math.min(
    Math.max(1, Math.floor(concurrency)),
    channels.length,
  );
  let nextIndex = 0;
  let failed = false;
  let failure: unknown;

  async function worker() {
    while (!failed) {
      const index = nextIndex;
      if (index >= channels.length) return;
      nextIndex += 1;

      try {
        const page = await fetchUploadsPage(
          channels[index],
          videosPerChannel,
        );
        results[index] = page.videos;
      } catch (error) {
        if (!failed) {
          failed = true;
          failure = error;
        }
        return;
      }
    }
  }

  const workers = Array.from({ length: workerCount }, () => worker());
  await Promise.all(workers);

  if (failed) {
    throw failure;
  }

  return results
    .flat()
    .filter((video) => video.durationSeconds > 180)
    .sort(
      (left, right) =>
        new Date(right.publishedAt).getTime() -
        new Date(left.publishedAt).getTime(),
    );
}

export async function refreshFeed<Channel, Video extends FeedVideo>(
  channels: readonly Channel[],
  videosPerChannel: number,
  fetchUploadsPage: (
    channel: Channel,
    limit: number,
  ) => Promise<FeedUploadsPage<Video>>,
  saveFeed: (videos: Video[]) => Promise<void>,
  concurrency = FEED_REFRESH_CONCURRENCY,
) {
  const videos = await fetchFeed(
    channels,
    videosPerChannel,
    fetchUploadsPage,
    concurrency,
  );
  await saveFeed(videos);
  return videos;
}
