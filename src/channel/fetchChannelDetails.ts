const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

export type ChannelDetails = {
  id: string;
  name: string;
  handle: string;
  subscribers: string;
  videoCount: string;
  viewCount: string;
  image: string;
  banner: string;
  uploadsPlaylistId: string;
};

export type ChannelLookup =
  | { channelId: string; handle?: never }
  | { handle: string; channelId?: never };

function normalizeHandle(value: unknown) {
  const handle = String(value ?? "").trim().replace(/^@+/, "");
  return handle ? `@${handle}` : "";
}

export async function fetchChannelDetails(
  lookup: ChannelLookup,
): Promise<ChannelDetails> {
  const hasHandle = typeof lookup.handle === "string";
  const handle = hasHandle
    ? String(lookup.handle).trim().replace(/^@+/, "")
    : "";
  const selector = hasHandle
    ? `forHandle=${encodeURIComponent(handle)}`
    : `id=${encodeURIComponent(lookup.channelId ?? "")}`;

  const url =
    `https://www.googleapis.com/youtube/v3/channels` +
    `?part=snippet,statistics,contentDetails,brandingSettings` +
    `&${selector}` +
    `&key=${API_KEY}`;

  let response: Response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch {
    throw new Error("Network Error, failed to fetch channel");
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new Error("Unable to fetch channel");
  }

  if (!response.ok || data?.error) {
    throw new Error("Unable to fetch channel");
  }
  if (!data.items || data.items.length === 0) {
    throw new Error(
      hasHandle
        ? "Channel not found, please check the handle"
        : "Channel not found",
    );
  }

  const channel = data.items[0];
  const snippet = channel.snippet ?? {};
  const statistics = channel.statistics ?? {};
  const thumbnails = snippet.thumbnails ?? {};
  const customHandle = normalizeHandle(snippet.customUrl);
  const image =
    thumbnails.high?.url ??
    thumbnails.medium?.url ??
    thumbnails.default?.url ??
    "";

  return {
    id: String(channel.id ?? ""),
    name: String(snippet.title ?? ""),
    handle: customHandle || (hasHandle ? normalizeHandle(handle) : ""),
    subscribers: String(statistics.subscriberCount ?? ""),
    videoCount: String(statistics.videoCount ?? ""),
    viewCount: String(statistics.viewCount ?? ""),
    image,
    banner: String(channel.brandingSettings?.image?.bannerExternalUrl ?? ""),
    uploadsPlaylistId: String(
      channel.contentDetails?.relatedPlaylists?.uploads ?? "",
    ),
  };
}
