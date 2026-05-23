const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

export async function fetchChannelByhandle(handle: string) {
  handle = handle.replace("@", "");
  const url =
    `https://www.googleapis.com/youtube/v3/channels` +
    `?part=snippet,statistics` +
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
  };
}
