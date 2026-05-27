import { FlatList, StyleSheet, View } from "react-native";
import ThumbnailCard from "../src/components/ThumbnailCard";
import { useState, useEffect, useMemo, useCallback } from "react";
import type { Channel } from "../src/storage/channels";
import { loadChannels } from "../src/storage/channels";
import { type Video, fetchUploads } from "../src/services/ytService";
import { loadFeed, saveFeed } from "../src/storage/feed";
import CustomSlider from "../src/components/CustomSlider";
import ChannelFilter from "../src/components/ChannelFilter";
import PageView from "../src/components/PageView";
import { Colors } from "../src/colors";
import { useColorScheme } from "react-native";
import ThumbnailCardSkeleton from "../src/components/ThumbnailCardSkeleton";
import FilterCardSkeleton from "../src/components/FilterCardSkeleton";
import { useWindowDimensions } from "react-native";

const FILTER_CARD_HEIGHT = 220;
const THUMBNAIL_SKELETON_HEIGHT = 360;
const TAB_BAR_OFFSET = 75;

export default function feed() {
  //theme
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  const [channels, setChannels] = useState<Channel[]>([]);

  const [videos, setVideos] = useState<Video[]>([]);

  const [loading, setLoading] = useState(false);

  const [maxDuration, setMaxDuration] = useState(20);

  const [selectedChannelId, setSelectedChannelId] = useState<number | null>(null);

  //calculate the number of ThumbnailCardSkeletons required
  const { height } = useWindowDimensions();
  const skeletonCount = Math.ceil(
    (height - FILTER_CARD_HEIGHT - TAB_BAR_OFFSET) / THUMBNAIL_SKELETON_HEIGHT,
  );

  //filter out videos based on duration slider and channel filter
  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      const durationMatch = video.durationSeconds <= maxDuration * 60;

      const channelMatch = selectedChannelId === null || video.channelId === selectedChannelId;

      return durationMatch && channelMatch;
    });
  }, [maxDuration, selectedChannelId, videos]);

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
      allVideos = allVideos.filter((video) => video.durationSeconds > 180);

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

  const renderVideoItem = useCallback(({ item }: { item: Video }) => {
    return <ThumbnailCard video={item} />;
  }, []);

  // console.log(JSON.stringify(videos, null, 2));
  if (loading) {
    return (
      <PageView>
        <FilterCardSkeleton />

        {Array.from({ length: Math.max(1, skeletonCount + 1) }).map((_, index) => (
          <ThumbnailCardSkeleton key={index} /> // +1 to avoid empty space in case of tall screens
        ))}
      </PageView>
    );
  }

  return (
    <PageView>
      <FlatList
        data={filteredVideos}
        contentContainerStyle={{
          paddingBottom: 75,
        }}
        keyExtractor={(item) => item.id}
        renderItem={renderVideoItem}
        ListHeaderComponent={
          <View
            style={[
              styles.filterCard,
              { borderColor: theme.border, backgroundColor: theme.surface },
            ]}
          >
            <CustomSlider maxDuration={maxDuration} setMaxDuration={setMaxDuration} />
            <ChannelFilter
              channels={channels}
              selectedChannelId={selectedChannelId}
              setSelectedChannelId={setSelectedChannelId}
            />
          </View>
        }
        refreshing={loading}
        onRefresh={refreshVideos}
      />
    </PageView>
  );
}

const styles = StyleSheet.create({
  filterCard: {
    borderWidth: 4,
    borderRadius: 12,
    minHeight: 200,
    justifyContent: "center",
    marginHorizontal: 20,
    marginVertical: 10,
  },
});
