import { View, StyleSheet, FlatList, Text } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useNetworkState, getNetworkStateAsync } from "expo-network";
import PageView from "../src/components/PageView";
import NetworkError from "../src/components/NetworkError";
import type { Video } from "../src/services/ytService";
import VideoDetails from "../src/components/VideoDetails";
import { loadFeed } from "../src/storage/feed";
import { useState, useEffect, useMemo, useCallback } from "react";
import ThumbnailCard from "../src/components/ThumbnailCard";
import { interfaceText } from "../src/typography";
import { useTheme } from "../src/settings/context";
import { usePlayback } from "../src/player/PlaybackProvider";
import { usePortraitVideoHeight } from "../src/player/PlayerLayout";

export default function Player() {
  const theme = useTheme();
  const { openVideo, scheduleMinimize } = usePlayback();
  const portraitVideoHeight = usePortraitVideoHeight();

  const { video } = useLocalSearchParams();
  const parsedVideo = useMemo<Video>(() => {
    try {
      return JSON.parse(video as string);
    } catch {
      throw new Error("failed to parse video, malformed string");
    }
  }, [video]);

  useFocusEffect(
    useCallback(() => {
      openVideo(parsedVideo);
      return () => {
        scheduleMinimize();
      };
    }, [openVideo, parsedVideo, scheduleMinimize]),
  );

  const [videos, setVideos] = useState<Video[]>([]);
  const [isOffline, setIsOffline] = useState(false);

  const networkState = useNetworkState();
  useEffect(() => {
    setIsOffline(networkState.isInternetReachable === false);
  }, [networkState.isInternetReachable]);

  async function retryConnection() {
    const state = await getNetworkStateAsync();
    setIsOffline(state.isInternetReachable === false);
  }

  useFocusEffect(
    useCallback(() => {
      async function fetchCachedVideos() {
        const state = await getNetworkStateAsync();
        setIsOffline(state.isInternetReachable === false);
        if (state.isInternetReachable === false) return;

        const cachedVideos = await loadFeed();
        if (cachedVideos) setVideos(cachedVideos.videos);
      }
      fetchCachedVideos();
    }, []),
  );

  // Filter videos from the same channel.
  const filteredVideos = useMemo(() => {
    return videos.filter((candidate) => {
      const channelMatch =
        candidate.channelId === parsedVideo.channelId &&
        candidate.id !== parsedVideo.id;
      return channelMatch;
    });
  }, [parsedVideo.channelId, videos, parsedVideo.id]);

  const renderVideoItem = useCallback(({ item }: { item: Video }) => {
    return (
      <View style={styles.relatedCard}>
        <ThumbnailCard video={item} flush />
      </View>
    );
  }, []);

  if (isOffline) {
    return <NetworkError retry={retryConnection} error="" />;
  }

  return (
    <PageView>
      <View
        style={{
          width: "100%",
          height: portraitVideoHeight,
          backgroundColor: "#000",
        }}
      />
      <VideoDetails video={parsedVideo} />
      <View style={{ flex: 1 }}>
        <FlatList
          data={filteredVideos}
          contentContainerStyle={{
            paddingBottom: 75,
          }}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <Text style={[styles.label, { color: theme.title }]}>
              Recent videos from {parsedVideo.channelTitle}
            </Text>
          }
          renderItem={renderVideoItem}
        />
      </View>
    </PageView>
  );
}

const styles = StyleSheet.create({
  label: {
    ...interfaceText.label,
    textTransform: "none",
    paddingVertical: 12,
    marginHorizontal: 20,
  },
  relatedCard: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
});
