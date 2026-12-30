import { PAGE_SIZE } from "./pageSize";
import { fetchVideoDetails, type Video } from "../services/ytService";
import { formatDuration, getDurationSeconds } from "../utils/formatDuration";
import { formatUploadDate } from "../utils/formatUploadDate";

export type PlaylistItemsChannel = {
  image: string;
  handle?: string;
};

export type PlaylistItemsPage = {
  videos: Video[];
  nextPageToken: string | null;
};

export type PlaylistItemsMessages = {
  network: string;
  api: string;
};

type Options = {
  limit?: number;
  pageToken?: string;
  messages?: PlaylistItemsMessages;
};

const DEFAULT_MESSAGES: PlaylistItemsMessages = {
  network: "Network error, failed to fetch playlist",
  api: "Unable to fetch playlist",
};

export async function fetchPlaylistItemsPage(
  playlistId: string,
  channel: PlaylistItemsChannel,
  options: Options = {},
): Promise<PlaylistItemsPage> {
  const messages = options.messages ?? DEFAULT_MESSAGES;
  const limit = options.limit ?? PAGE_SIZE;
  const pageSize = Math.max(1, Math.min(PAGE_SIZE, Math.trunc(limit)));
  const tokenQuery = options.pageToken
    ? `&pageToken=${encodeURIComponent(options.pageToken)}`
    : "";
  const url =
    `https://www.googleapis.com/youtube/v3/playlistItems` +
    `?part=snippet` +
    `&maxResults=${pageSize}` +
    `&playlistId=${encodeURIComponent(playlistId)}` +
    tokenQuery +
    `&key=${process.env.EXPO_PUBLIC_YOUTUBE_API_KEY}`;

  let response: Response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch {
    throw new Error(messages.network);
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new Error(messages.api);
  }
  if (!response.ok || data?.error) {
    throw new Error(messages.api);
  }

  const items: any[] = Array.isArray(data.items) ? data.items : [];
  const nextPageToken =
    typeof data.nextPageToken === "string" && data.nextPageToken
      ? data.nextPageToken
      : null;

  if (items.length === 0) {
    return { videos: [], nextPageToken };
  }

  const videoIds = items
    .map((item) => item?.snippet?.resourceId?.videoId)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  if (videoIds.length === 0) {
    return { videos: [], nextPageToken };
  }

  const detailsById = await fetchVideoDetails(videoIds.join(","));
  const videos = items.flatMap((item) => {
    const snippet = item?.snippet ?? {};
    const id = snippet.resourceId?.videoId;
    if (typeof id !== "string" || !detailsById[id]) return [];

    const details = detailsById[id];
    const thumbnails = snippet.thumbnails ?? {};
    const thumbnail =
      thumbnails.maxres?.url ??
      thumbnails.high?.url ??
      thumbnails.medium?.url ??
      thumbnails.default?.url ??
      "";

    return [
      {
        id,
        channelId: snippet.channelId,
        avatar: channel.image,
        title: snippet.title ?? "",
        thumbnail,
        publishedAt: snippet.publishedAt ?? "",
        publishedAtFormatted: formatUploadDate(snippet.publishedAt ?? ""),
        channelTitle: snippet.channelTitle ?? "",
        channelHandle: channel.handle,
        duration: details.duration,
        likeCount: details.likeCount,
        viewCount: details.viewCount,
        formattedDuration: formatDuration(details.duration),
        durationSeconds: getDurationSeconds(details.duration),
      } satisfies Video,
    ];
  });

  return { videos, nextPageToken };
}
