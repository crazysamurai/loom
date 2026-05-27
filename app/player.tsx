import { View, StyleSheet, FlatList, Text } from "react-native";
import YoutubePlayer from "react-native-youtube-iframe";
import { useLocalSearchParams } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import PageView from "../src/components/PageView";
import type { Video } from "../src/services/ytService";
import VideoDetailsCard from "../src/components/VideoDetailsCard";
import { loadFeed } from "../src/storage/feed";
import { useEffect, useState, useMemo, useCallback } from "react";
import ThumbnailCard from "../src/components/ThumbnailCard";
import { Colors } from "../src/colors";
import { useColorScheme } from "react-native";

export default function Player() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  const { video } = useLocalSearchParams();
  const parsedVideo: Video = JSON.parse(video as string);

  const [videos, setVideos] = useState<Video[]>([]);

  useEffect(() => {
    async function fetchCachedVideos() {
      const cachedVideos = await loadFeed();
      if (cachedVideos) setVideos(cachedVideos.videos);
    }
    fetchCachedVideos();
  }, []);

  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      const channelMatch = video.channelId === parsedVideo.channelId && video.id !== parsedVideo.id;
      return channelMatch;
    });
  }, [parsedVideo.channelId, videos, parsedVideo.id]);
  const renderVideoItem = useCallback(({ item }: { item: Video }) => {
    return <ThumbnailCard video={item} />;
  }, []);

  return (
    <PageView>
      <YoutubePlayer
        height={270}
        play={false}
        videoId={parsedVideo.id}
        forceAndroidAutoplay={false}
        initialPlayerParams={{
          autoplay: false,
          controls: true,
        }}
        onFullScreenChange={async (isFullscreen: boolean) => {
          if (isFullscreen) {
            await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
          } else {
            await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
          }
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
