import { PAGE_SIZE } from "./pageSize";

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

export type ChannelPlaylist = {
  id: string;
  title: string;
  cover: string;
  videoCount: string;
  channelId: string;
  channelTitle: string;
};

export type ChannelPlaylistsPage = {
  playlists: ChannelPlaylist[];
  nextPageToken: string | null;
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

export async function fetchChannelPlaylistsPage(
  channelId: string,
  limit = PAGE_SIZE,
  pageToken?: string,
): Promise<ChannelPlaylistsPage> {
  const pageSize = Math.max(1, Math.min(PAGE_SIZE, Math.trunc(limit)));
  const tokenQuery = pageToken
    ? `&pageToken=${encodeURIComponent(pageToken)}`
    : "";
  const url =
    `https://www.googleapis.com/youtube/v3/playlists` +
    `?part=snippet,contentDetails` +
    `&maxResults=${pageSize}` +
    `&channelId=${encodeURIComponent(channelId)}` +
    tokenQuery +
    `&key=${API_KEY}`;

  let response: Response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch {
    throw new Error("Network error, failed to fetch playlists");
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new Error("Unable to fetch playlists");
  }
  if (!response.ok || data?.error) {
    throw new Error("Unable to fetch playlists");
  }

  const items: any[] = Array.isArray(data.items) ? data.items : [];
  const nextPageToken =
    typeof data.nextPageToken === "string" && data.nextPageToken
      ? data.nextPageToken
      : null;

  const playlists = items.flatMap((item) => {
    const id = typeof item?.id === "string" ? item.id : "";
    if (!id) return [];
    const snippet = item?.snippet ?? {};
    return [
      {
        id,
        title: String(snippet.title ?? ""),
        cover: thumbnailUrl(snippet.thumbnails ?? {}),
        videoCount: String(item?.contentDetails?.itemCount ?? ""),
        channelId: String(snippet.channelId ?? ""),
        channelTitle: String(snippet.channelTitle ?? ""),
      } satisfies ChannelPlaylist,
    ];
  });

  return { playlists, nextPageToken };
}
