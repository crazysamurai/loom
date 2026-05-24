import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import ThumbnailCard from "../src/components/ThumbnailCard";
import { useState, useEffect } from "react";
import type { Channel } from "../src/storage/channels";
import { loadChannels } from "../src/storage/channels";
import { type Video, fetchUploads } from "../src/services/ytService";
import { loadFeed, saveFeed } from "../src/storage/feed";
import { getDurationSeconds } from "../src/utils/formatDuration";

export default function feed() {
  const [channels, setChannels] = useState<Channel[]>([]);

  const [videos, setVideos] = useState<Video[]>([]);

  const [loading, setLoading] = useState(false);

  //load channels upon app start
  useEffect(() => {
    async function fetchChannels() {
      const savedChannels = await loadChannels();
      if (savedChannels.length > 0) {
        setChannels(savedChannels);
      }
    }
    fetchChannels();
  }, []);

  useEffect(() => {
    fetchCachedVideos();
  }, [channels]);

  async function fetchCachedVideos() {
    if (channels.length === 0) return;
    const FIFTEEN_MIN = 15 * 60 * 1000;

    const cachedFeed = await loadFeed();
    if (cachedFeed && Date.now() - cachedFeed.timestamp < FIFTEEN_MIN) {
      setVideos(cachedFeed.videos);
      console.log("CACHE FETCH");
      return;
    } else refreshVideos();
  }

  //fetch feed
  async function refreshVideos() {
    if (channels.length === 0) return;
    //fetch new feed from yt if current one is older than 15 min
    let allVideos: Video[] = [];
    setLoading(true);
    try {
      for (let channel of channels) {
        const uploads = await fetchUploads(channel);
        allVideos = [...allVideos, ...uploads];
      }

      //filter out shorts
      allVideos = allVideos.filter((video) => getDurationSeconds(video.duration) > 180);

      //sort the videos by time they were published
      allVideos.sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      );
      console.log("FRESH FETCH");
      setVideos(allVideos);
      await saveFeed(allVideos);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }

  // console.log(JSON.stringify(videos, null, 2));
  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#DDDDDD",
        }}
      >
        <ActivityIndicator size="small" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#DDDDDD" }}>
      <FlatList
        data={videos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ThumbnailCard video={item} />}
        refreshing={loading}
        onRefresh={refreshVideos}
      />
    </View>
  );
}

const styles = StyleSheet.create({});
