import type { Channel } from "../storage/channels";
import type { Video } from "../services/ytService";

export type ChannelFeed = {
  channel: Channel;
  videos: Video[];
};

export function groupFeedByChannel(
  videos: readonly Video[],
  channels: readonly Channel[],
): ChannelFeed[] {
  const channelsById = new Map(channels.map((channel) => [channel.id, channel]));
  const groups = new Map<Channel["id"], ChannelFeed>();

  for (const video of videos) {
    const channel = channelsById.get(video.channelId);
    if (!channel) continue;
    let group = groups.get(channel.id);
    if (!group) {
      group = { channel, videos: [] };
      groups.set(channel.id, group);
    }
    group.videos.push(video);
  }

  const newestFirst = (left: Video, right: Video) =>
    Date.parse(right.publishedAt) - Date.parse(left.publishedAt);
  const result = [...groups.values()];
  for (const group of result) group.videos.sort(newestFirst);
  return result.sort((left, right) => newestFirst(left.videos[0], right.videos[0]));
}
