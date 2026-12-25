import { Channel } from "../storage/channels";
import { formatDuration } from "../utils/formatDuration";
import { getDurationSeconds } from "../utils/formatDuration";
import { formatUploadDate } from "../utils/formatUploadDate";

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

export type Video = {
  id: string;
  channelId: number;
  avatar: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  publishedAtFormatted: string;
  channelTitle: string;
  channelHandle?: string;
  duration: string;
  formattedDuration: string;
  durationSeconds: number;
  likeCount?: string;
  viewCount?: string;
};

export async function fetchChannelByhandle(handle: string) {
  handle = handle.replace("@", "");
  const url =
    `https://www.googleapis.com/youtube/v3/channels` +
    `?part=snippet,statistics,contentDetails` +
    `&forHandle=${handle}` +
    `&key=${API_KEY}`;
  let response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch (err) {
    throw new Error("Network Error, failed to fetch channel by handle");
  }
  const data = await response.json();
  if (!data.items || data.items.length === 0) {
    throw new Error("Channel not found, please check the handle");
  }
  const channel = data.items[0];
  return {
    id: channel.id,
    name: channel.snippet.title,
    handle: handle,
    subscribers: channel.statistics.subscriberCount,
    image: channel.snippet.thumbnails.default.url,
    uploadsPlaylistId: channel.contentDetails.relatedPlaylists.uploads,
  };
}

export async function fetchUploads(channel: Channel, videosPerChannel = 10) {
  const url =
    `https://www.googleapis.com/youtube/v3/playlistItems` +
    `?part=snippet` +
    `&maxResults=${videosPerChannel}` +
    `&playlistId=${channel.uploadsPlaylistId}` +
    `&key=${API_KEY}`;
  let response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch (err) {
    throw new Error("Network error, failed to fetch uploads");
  }
  const data = await response.json();
  if (!data.items || data.items.length === 0) {
    throw new Error("Unable to fetch uploads");
  }

  const videoList = data.items;
  const idString = videoList
    .map((video: any) => video.snippet.resourceId.videoId)
    .join(",");
  let detailsById;
  try {
    detailsById = await fetchVideoDetails(idString);
  } catch (err) {
    throw new Error(`Failed to fetch uploads: ` + err);
  }
  const videos: Video[] = videoList.map((video: any) => ({
    id: video.snippet.resourceId.videoId,
    channelId: video.snippet.channelId,
    avatar: channel.image,
    title: video.snippet.title,
    thumbnail:
      video.snippet.thumbnails.maxres?.url ??
      video.snippet.thumbnails.high?.url ??
      video.snippet.thumbnails.medium?.url ??
      video.snippet.thumbnails.default?.url,
    publishedAt: video.snippet.publishedAt,
    publishedAtFormatted: formatUploadDate(video.snippet.publishedAt),
    channelTitle: video.snippet.channelTitle,
    channelHandle: channel.handle,
    duration: detailsById[video.snippet.resourceId.videoId]?.duration ?? "",
    likeCount: detailsById[video.snippet.resourceId.videoId]?.likeCount,
    viewCount: detailsById[video.snippet.resourceId.videoId]?.viewCount,
    formattedDuration: formatDuration(
      detailsById[video.snippet.resourceId.videoId]?.duration,
    ),
    durationSeconds: getDurationSeconds(
      detailsById[video.snippet.resourceId.videoId]?.duration,
    ),
  }));
  return videos;
}

async function fetchVideoDetails(idString: string) {
  const url =
    `https://www.googleapis.com/youtube/v3/videos` +
    `?part=contentDetails,statistics` +
    `&id=${idString}` +
    `&key=${API_KEY}`;
  let response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch (err) {
    throw new Error("Network error, failed to fetch video durations");
  }
  const data = await response.json();
  if (!data.items || data.items.length === 0) {
    throw new Error("Unable to fetch uploads");
  }
  const videoList = data.items;

  return Object.fromEntries(videoList.map((video: any) => [
    video.id,
    {
      duration: video.contentDetails?.duration ?? "",
      likeCount: video.statistics?.likeCount as string | undefined,
      viewCount: video.statistics?.viewCount as string | undefined,
    },
  ])) as Record<string, { duration: string; likeCount?: string; viewCount?: string }>;
}

export async function fetchVideoDurations(idString: string) {
  const details = await fetchVideoDetails(idString);
  return Object.fromEntries(Object.entries(details).map(([id, value]) => [id, value.duration]));
}
export async function fetchVideoStats(id: string) {
  const url =
    `https://www.googleapis.com/youtube/v3/videos` +
    `?part=snippet,contentDetails,statistics` +
    `&id=${id}` +
    `&key=${API_KEY}`;

  let response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch (err) {
    throw new Error("Network Error, failed to fetch video stats");
  }
  const data = await response.json();

  if (!data.items || data.items.length === 0) {
    throw new Error("Unable to fetch video stats");
  }

  const stats = data.items[0].statistics;

  return stats;
}
