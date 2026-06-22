import { View, StyleSheet, FlatList, Text } from "react-native";
import YoutubePlayer from "react-native-youtube-iframe";
import { useLocalSearchParams } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import { useNetworkState, getNetworkStateAsync } from "expo-network";
import PageView from "../src/components/PageView";
import NetworkError from "../src/components/NetworkError";
import type { Video } from "../src/services/ytService";
import VideoDetailsCard from "../src/components/VideoDetailsCard";
import { loadFeed } from "../src/storage/feed";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useFocusEffect } from "expo-router";
import ThumbnailCard from "../src/components/ThumbnailCard";
import { Colors } from "../src/colors";
import { useColorScheme } from "react-native";

export default function Player() {
  // useKeepAwake();
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  const { video } = useLocalSearchParams();
  let parsedVideo: Video;
  try {
    parsedVideo = JSON.parse(video as string);
  } catch (err) {
    throw new Error("failed to parse video, malformed string");
  }

  const [videos, setVideos] = useState<Video[]>([]);

  const [error, setError] = useState("");

  const [isOffline, setIsOffline] = useState(false);

  //network handler
  const [playerKey, setPlayerKey] = useState(0);
  const networkState = useNetworkState();
  useEffect(() => {
    setIsOffline(networkState.isInternetReachable === false);
  }, [networkState.isInternetReachable]);

  async function retryConnection() {
    setError("");
    setPlayerKey((prev) => prev + 1);
  }

  useFocusEffect(
    useCallback(() => {
      async function fetchCachedVideos() {
        const state = await getNetworkStateAsync();
        setIsOffline(state.isInternetReachable === false);
        if (state.isInternetReachable === false) return;

        const cachedVideos = await loadFeed();
        // console.log(cachedVideos);
        if (cachedVideos) setVideos(cachedVideos.videos);
      }
      fetchCachedVideos();
    }, []),
  );

  //filter videos from same channel
  const filteredVideos = useMemo(() => {
    const vidList = videos.filter((video) => {
      const channelMatch =
        video.channelId === parsedVideo.channelId &&
        video.id !== parsedVideo.id;
      return channelMatch;
    });
    // console.log(vidList);
    return vidList;
  }, [parsedVideo.channelId, videos, parsedVideo.id]);

  //show filtered videos from that channel
  const renderVideoItem = useCallback(({ item }: { item: Video }) => {
    // console.log(item.channelTitle);
    return <ThumbnailCard video={item} />;
  }, []);

  if (isOffline) {
    return <NetworkError retry={retryConnection} error={error} />;
  }

  return (
    <PageView>
      <YoutubePlayer
        key={playerKey}
        height={270}
        play={false}
        videoId={parsedVideo.id}
        forceAndroidAutoplay={false}
        initialPlayerParams={{
          autoplay: false,
          controls: true,
        }}
        onFullScreenChange={async (isFullscreen: boolean) => {
          try {
            if (isFullscreen) {
              await ScreenOrientation.lockAsync(
                ScreenOrientation.OrientationLock.LANDSCAPE,
              );
            } else {
              await ScreenOrientation.lockAsync(
                ScreenOrientation.OrientationLock.PORTRAIT_UP,
              );
            }
          } catch (err) {
            console.log("Problems with screen orientation: ", err);
          }
        }}
        onError={(error: string) => {
          console.log("YouTube player error:", error);
        }}
      />
      <VideoDetailsCard video={parsedVideo} />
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
    fontSize: 18,
    fontWeight: "500",
    marginVertical: 8,
    marginHorizontal: 20,
  },
});
