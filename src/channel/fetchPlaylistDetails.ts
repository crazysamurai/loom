import { fetchChannelDetails } from "./fetchChannelDetails";

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

export type PlaylistDetails = {
  id: string;
  title: string;
  cover: string;
  videoCount: string;
  channelId: string;
  channelName: string;
  channelHandle: string;
  channelImage: string;
};

function thumbnailUrl(thumbnails: any) {
  return (
    thumbnails.maxres?.url ??
    thumbnails.high?.url ??
    thumbnails.medium?.url ??
    thumbnails.default?.url ??
    ""
  );
}

export async function fetchPlaylistDetails(
  playlistId: string,
): Promise<PlaylistDetails> {
  const url =
    `https://www.googleapis.com/youtube/v3/playlists` +
    `?part=snippet,contentDetails` +
    `&id=${encodeURIComponent(playlistId)}` +
    `&key=${API_KEY}`;

  let response: Response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch {
    throw new Error("Network error, failed to fetch playlist");
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new Error("Unable to fetch playlist");
  }
  if (!response.ok || data?.error) {
    throw new Error("Unable to fetch playlist");
  }

  const item = Array.isArray(data.items) ? data.items[0] : null;
  if (!item) {
    throw new Error("Unable to fetch playlist");
  }

  const snippet = item.snippet ?? {};
  const channelId = String(snippet.channelId ?? "");

  let channelName = String(snippet.channelTitle ?? "");
  let channelHandle = "";
  let channelImage = "";

  if (channelId) {
    try {
      const channel = await fetchChannelDetails({ channelId });
      channelName = channel.name || channelName;
      channelHandle = channel.handle;
      channelImage = channel.image;
    } catch {
      // The playlist itself is still usable without channel details.
    }
  }

  return {
    id: String(item.id ?? playlistId),
    title: String(snippet.title ?? ""),
    cover: thumbnailUrl(snippet.thumbnails ?? {}),
    videoCount: String(item.contentDetails?.itemCount ?? ""),
    channelId,
    channelName,
    channelHandle,
    channelImage,
  };
}
