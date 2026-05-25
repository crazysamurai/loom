import { Channel } from "../storage/channels";
import { formatDuration } from "../utils/formatDuration";
import { getDurationSeconds } from "../utils/formatDuration";

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

export type Video = {
  id: string;
  channelId: number;
  avatar: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  channelTitle: string;
  duration: string;
  formattedDuration: string;
  durationSeconds: number;
};

export async function fetchChannelByhandle(handle: string) {
  handle = handle.replace("@", "");
  const url =
    `https://www.googleapis.com/youtube/v3/channels` +
    `?part=snippet,statistics,contentDetails` +
    `&forHandle=${handle}` +
    `&key=${API_KEY}`;
  const response = await fetch(url, { method: "GET" });
  const data = await response.json();
  if (!data.items || data.items.length === 0) {
    throw new Error("Channel not found, please check the handle");
  }
  const channel = data.items[0];
  // console.log(channel);
  return {
    id: channel.id,
    name: channel.snippet.title,
    handle: handle,
    subscribers: channel.statistics.subscriberCount,
    image: channel.snippet.thumbnails.default.url,
    uploadsPlaylistId: channel.contentDetails.relatedPlaylists.uploads,
  };
}

export async function fetchUploads(channel: Channel) {
  const url =
    `https://www.googleapis.com/youtube/v3/playlistItems` +
    `?part=snippet` +
    `&maxResults=10` +
    `&playlistId=${channel.uploadsPlaylistId}` +
    `&key=${API_KEY}`;
  const response = await fetch(url, { method: "GET" });
  const data = await response.json();
  if (!data.items || data.items.length === 0) {
    throw new Error("Unable to fetch uploads");
  }

  const videoList = data.items;
  const idString = videoList.map((video: any) => video.snippet.resourceId.videoId).join(",");
  //console.log(idString);
  const durationList = await fetchVideoDuration(idString);

  const videos: Video[] = videoList.map((video: any, index: number) => ({
    id: video.snippet.resourceId.videoId,
    channelId: video.snippet.channelId,
    avatar: channel.image,
    title: video.snippet.title,
    thumbnail: video.snippet.thumbnails.maxres.url,
    publishedAt: video.snippet.publishedAt,
    channelTitle: video.snippet.channelTitle,
    duration: durationList[index],
    formattedDuration: formatDuration(durationList[index]),
    durationSeconds: getDurationSeconds(durationList[index]),
  }));
  // console.log(JSON.stringify(videos, null, 2));
  return videos;
}

export async function fetchVideoDuration(idString: string) {
  const url =
    `https://www.googleapis.com/youtube/v3/videos` +
    `?part=contentDetails,snippet` +
    `&id=${idString}` +
    `&key=${API_KEY}`;
  const response = await fetch(url, { method: "GET" });
  const data = await response.json();
  if (!data.items || data.items.length === 0) {
    throw new Error("Unable to fetch uploads");
  }
  let durationList;
  const videoList = data.items;
  durationList = videoList.map((video: any) => video.contentDetails.duration);
  return durationList;
}
