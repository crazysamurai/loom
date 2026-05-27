import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Video } from "../services/ytService";

const KEY = "feed";

export async function saveFeed(videos: Video[]) {
  const payload = {
    videos,
    timestamp: Date.now(),
  };
  try {
    const jsonValue = JSON.stringify(payload);
    await AsyncStorage.setItem(KEY, jsonValue);
  } catch (e) {
    console.log("Error saving videos");
  }
}

export async function loadFeed() {
  try {
    const jsonValue = await AsyncStorage.getItem(KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.log("Error loading feed");
    return null;
  }
}
