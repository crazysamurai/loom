import { FlatList, StyleSheet, View } from "react-native";
import ThumbnailCard from "../src/components/ThumbnailCard";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import type { Channel } from "../src/storage/channels";
import { loadChannels } from "../src/storage/channels";
import { type Video, fetchUploads } from "../src/services/ytService";
import { loadFeed, saveFeed } from "../src/storage/feed";
import { refreshFeed } from "../src/feed/refresh";
import CustomSlider from "../src/components/CustomSlider";
import ChannelFilter from "../src/components/ChannelFilter";
import PageView from "../src/components/PageView";
import { useSettings, useTheme } from "../src/settings/context";
import ThumbnailCardSkeleton from "../src/components/ThumbnailCardSkeleton";
import FilterCardSkeleton from "../src/components/FilterCardSkeleton";
import { useWindowDimensions } from "react-native";
import { useFocusEffect } from "expo-router";
import { useNetworkState, getNetworkStateAsync } from "expo-network";
import NetworkError from "../src/components/NetworkError";
import { shouldReloadAfterReconnect } from "../src/feed/reconnect";

const FILTER_CARD_HEIGHT = 220;
const THUMBNAIL_SKELETON_HEIGHT = 360;
const TAB_BAR_OFFSET = 75;

export default function feed() {
  //theme
  const theme = useTheme();
  const { preferences } = useSettings();

  const [channels, setChannels] = useState<Channel[]>([]);

  const [videos, setVideos] = useState<Video[]>([]);

  const [loading, setLoading] = useState(false);

  const [maxDuration, setMaxDuration] = useState(preferences.defaultDuration);
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  useEffect(() => {
    setMaxDuration((current) => Math.min(current, preferences.maximumDuration));
  }, [preferences.maximumDuration]);

  const [selectedChannelId, setSelectedChannelId] = useState<number | null>(
    null,
  );

  const [error, setError] = useState("");

  const [isOffline, setIsOffline] = useState(false);

  //network handling
  const networkState = useNetworkState();
  useEffect(() => {
    setIsOffline(networkState.isInternetReachable === false);
  }, [networkState.isInternetReachable]);

  const prevOfflineRef = useRef(isOffline);
  useEffect(() => {
    const wasOffline = prevOfflineRef.current;
    prevOfflineRef.current = isOffline;
    if (
      shouldReloadAfterReconnect(
        wasOffline,
        isOffline,
        isFirstFocus.current,
      )
    ) {
      loadFeedData();
    }
  }, [isOffline]);

  async function retryConnection() {
    setError("");
    try {
      await loadFeedData();
      setIsOffline(false);
    } catch (err) {
      setError("Could not reach the server");
      return;
    }
  }

  //calculate the number of ThumbnailCardSkeletons required
  const { height } = useWindowDimensions();
  const skeletonCount = Math.ceil(
    (height - FILTER_CARD_HEIGHT - TAB_BAR_OFFSET) / THUMBNAIL_SKELETON_HEIGHT,
  );

  //filter out videos based on duration slider and channel filter
  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      const durationMatch = video.durationSeconds <= maxDuration * 60;

      const channelMatch =
        selectedChannelId === null || video.channelId === selectedChannelId;

      return durationMatch && channelMatch;
    });
  }, [maxDuration, selectedChannelId, videos]);

  const channelsSnapshotRef = useRef("");
  const isFirstFocus = useRef(true);

  const selectedChannelIdRef = useRef(selectedChannelId);
  selectedChannelIdRef.current = selectedChannelId;

  useFocusEffect(
    useCallback(() => {
      async function handleFocus() {
        const state = await getNetworkStateAsync();
        setIsOffline(state.isInternetReachable === false);
        if (state.isInternetReachable === false) return;
        await loadFeedData();
      }
      handleFocus();
    }, []),
  );

  async function loadFeedData() {
    let savedChannels: Channel[];
    try {
      savedChannels = await loadChannels();
    } catch (err) {
      console.log(err);
      return;
    }

    let selectedChannelPresent = false;
    for (let channel of savedChannels) {
      if (channel.id === selectedChannelIdRef.current) {
        selectedChannelPresent = true;
        break;
      }
    }
    if (!selectedChannelPresent) setSelectedChannelId(null);

    const snapshot = savedChannels
      .map((c: Channel) => c.id)
      .sort()
      .join(",");
    const channelsChanged = snapshot !== channelsSnapshotRef.current;
    channelsSnapshotRef.current = snapshot;
    setChannels(savedChannels);

    if (isFirstFocus.current) {
      isFirstFocus.current = false;
      if (savedChannels.length > 0) await fetchCachedVideos(savedChannels);
    } else if (channelsChanged) {
      await refreshVideos(savedChannels);
    } else if (savedChannels.length > 0) {
      await fetchCachedVideos(savedChannels);
    }
  }

  async function fetchCachedVideos(channelsToCheck?: Channel[]) {
    const activeChannels = channelsToCheck ?? channels;
    if (activeChannels.length === 0) return;
    const FIFTEEN_MIN = 15 * 60 * 1000;
    let cachedFeed;
    try {
      cachedFeed = await loadFeed();
    } catch (err) {
      console.log("failed to load feed, will try to refreshVideos instead");
    }
    if (cachedFeed && Date.now() - cachedFeed.timestamp < FIFTEEN_MIN) {
      setVideos(cachedFeed.videos);
      console.log("CACHE FETCH");
      return;
    } else await refreshVideos(activeChannels);
  }

  //fetch feed
  async function refreshVideos(channelsToFetch?: Channel[]) {
    const activeChannels = channelsToFetch ?? channels;
    // if (activeChannels.length === 0) return; //removed cause of case where feed won't update when channel list is empty

    //fetch new feed from yt if current one is older than 15 min
    setLoading(true);
    try {
      const allVideos = await refreshFeed(
        activeChannels,
        preferencesRef.current.videosPerChannel,
        fetchUploads,
        saveFeed,
      );
      console.log("FRESH FETCH");
      setVideos(allVideos);
    } catch (err) {
      console.log(`Failed to refresh Videos: `, err);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  const renderVideoItem = useCallback(({ item }: { item: Video }) => {
    return <ThumbnailCard video={item} />;
  }, []);

  // console.log(JSON.stringify(videos, null, 2));

  if (isOffline) {
    return <NetworkError retry={retryConnection} error={error} />;
  }

  if (loading) {
    return (
      <PageView>
        <FilterCardSkeleton />

        {Array.from({ length: Math.max(1, skeletonCount + 1) }).map(
          (_, index) => (
            <ThumbnailCardSkeleton key={index} /> // +1 to avoid empty space in case of tall screens
          ),
        )}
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
            <CustomSlider
              maxDuration={maxDuration}
              setMaxDuration={setMaxDuration}
            />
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
