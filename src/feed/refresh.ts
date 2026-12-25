type FeedVideo = {
  durationSeconds: number;
  publishedAt: string;
};

export async function refreshFeed<Channel, Video extends FeedVideo>(
  channels: readonly Channel[],
  videosPerChannel: number,
  fetchUploads: (channel: Channel, limit: number) => Promise<Video[]>,
  saveFeed: (videos: Video[]) => Promise<void>,
) {
  let videos: Video[] = [];
  for (const channel of channels) {
    videos = [...videos, ...(await fetchUploads(channel, videosPerChannel))];
  }

  const feed = videos
    .filter((video) => video.durationSeconds > 180)
    .sort(
      (left, right) =>
        new Date(right.publishedAt).getTime() -
        new Date(left.publishedAt).getTime(),
    );
  await saveFeed(feed);
  return feed;
}
