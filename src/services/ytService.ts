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

export type VideoDetails = {
  duration: string;
  likeCount?: string;
  viewCount?: string;
};

export async function fetchVideoDetails(
  idString: string,
): Promise<Record<string, VideoDetails>> {
  const url =
    `https://www.googleapis.com/youtube/v3/videos` +
    `?part=contentDetails,statistics` +
    `&id=${idString}` +
    `&key=${API_KEY}`;
  let response: Response;
  try {
    response = await fetch(url, { method: "GET" });
  } catch {
    throw new Error("Network error, failed to fetch video details");
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new Error("Unable to fetch video details");
  }
  if (!response.ok || data?.error) {
    throw new Error("Unable to fetch video details");
  }
  if (!data.items || data.items.length === 0) {
    throw new Error("Unable to fetch video details");
  }

  return Object.fromEntries(
    data.items.map((video: any) => [
      video.id,
      {
        duration: video.contentDetails?.duration ?? "",
        likeCount: video.statistics?.likeCount as string | undefined,
        viewCount: video.statistics?.viewCount as string | undefined,
      },
    ]),
  ) as Record<string, VideoDetails>;
}

export async function fetchVideoDurations(idString: string) {
  const details = await fetchVideoDetails(idString);
  return Object.fromEntries(
    Object.entries(details).map(([id, value]) => [id, value.duration]),
  );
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
