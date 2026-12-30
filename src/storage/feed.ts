import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Video } from "../services/ytService";

const KEY = "feed";

export type FeedCache = {
  videos: Video[];
  timestamp: number;
};

export async function saveFeed(
  videos: Video[],
  timestamp = Date.now(),
) {
  const payload: FeedCache = {
    videos,
    timestamp,
  };
  try {
    const jsonValue = JSON.stringify(payload);
    await AsyncStorage.setItem(KEY, jsonValue);
  } catch (e) {
    console.log("Error saving videos");
  }
}

// A successful check with no new videos still verifies the cached list.
// Keep the videos untouched and only advance the timestamp.
export async function touchFeed(timestamp = Date.now()) {
  try {
    const jsonValue = await AsyncStorage.getItem(KEY);
    if (jsonValue == null) return;
    const payload = JSON.parse(jsonValue) as FeedCache;
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({ videos: payload.videos, timestamp }),
    );
  } catch (e) {
    console.log("Error updating feed timestamp");
  }
}

export async function loadFeed(): Promise<FeedCache | null> {
  try {
    const jsonValue = await AsyncStorage.getItem(KEY);
    return jsonValue != null ? (JSON.parse(jsonValue) as FeedCache) : null;
  } catch (e) {
    console.log("Error loading feed");
    return null;
  }
}
