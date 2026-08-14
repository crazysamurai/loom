import AsyncStorage from "@react-native-async-storage/async-storage";

export type Channel = {
  id: number;
  name: string;
  handle: string;
  subscribers: string;
  image: string;
  uploadsPlaylistId: string;
};

const KEY = "channels";

export function validateChannelAddition(
  channelCount: number,
  maximumChannels: number,
): string | null {
  return channelCount >= maximumChannels
    ? `Maximum ${maximumChannels} channels allowed`
    : null;
}

export async function saveChannels(channels: Channel[]) {
  try {
    const jsonValue = JSON.stringify(channels);
    await AsyncStorage.setItem(KEY, jsonValue);
    console.log("channels cache updated");
  } catch (e) {
    throw new Error("Failed to save channels in cache");
  }
}

export async function loadChannels(): Promise<Channel[]> {
  let jsonValue: string | null;
  try {
    jsonValue = await AsyncStorage.getItem(KEY);
  } catch (e) {
    throw new Error("Failed to load channels from cache");
  }
  if (jsonValue == null) return [];
  try {
    return JSON.parse(jsonValue) as Channel[];
  } catch (e) {
    throw new Error("Failed to load channels from cache");
  }
}
