import { FlatList } from "react-native";
import ChannelFeedSection from "../src/components/ChannelFeedSection";
import { groupFeedByChannel, type ChannelFeed } from "../src/feed/group";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import type { Channel } from "../src/storage/channels";
import { loadChannels } from "../src/storage/channels";
import { type Video, fetchUploads } from "../src/services/ytService";
import { loadFeed, saveFeed } from "../src/storage/feed";
import { refreshFeed } from "../src/feed/refresh";
import FeedFilters from "../src/components/FeedFilters";
import PageView from "../src/components/PageView";
import { useSettings } from "../src/settings/context";
import LoadingSpinner from "../src/components/LoadingSpinner";
import { useFocusEffect } from "expo-router";
import { useNetworkState, getNetworkStateAsync } from "expo-network";
import NetworkError from "../src/components/NetworkError";

export default function feed() {
  const { preferences } = useSettings();

  const [channels, setChannels] = useState<Channel[]>([]);

  const [videos, setVideos] = useState<Video[]>([]);

  const [loading, setLoading] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  async function retryConnection() {
    setError("");
    try {
      await refreshVideos();
      setIsOffline(false);
    } catch (err) {
      setError("Could not reach the server");
      return;
    }
  }

  //filter out videos based on duration slider and channel filter
  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      const durationMatch = video.durationSeconds <= maxDuration * 60;

      const channelMatch =
        selectedChannelId === null || video.channelId === selectedChannelId;

      return durationMatch && channelMatch;
    });
  }, [maxDuration, selectedChannelId, videos]);

  const channelFeeds = useMemo(
    () => groupFeedByChannel(filteredVideos, channels),
    [filteredVideos, channels],
  );
  const carouselKey = `${refreshVersion}:${maxDuration}:${selectedChannelId}`;
  const carouselOffsets = useMemo(
    () => new Map<Channel["id"], number>(),
    [carouselKey],
  );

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
      handleFocus();
    }, []),
  );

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
      setRefreshVersion((version) => version + 1);
    } catch (err) {
      console.log(`Failed to refresh Videos: `, err);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  const renderChannelItem = useCallback(({ item }: { item: ChannelFeed }) => {
    return <ChannelFeedSection key={carouselKey} group={item} offsets={carouselOffsets} />;
  }, [carouselKey, carouselOffsets]);

  const filters = (
    <FeedFilters
      open={filtersOpen}
      onToggle={() => setFiltersOpen((open) => !open)}
      maxDuration={maxDuration}
      setMaxDuration={setMaxDuration}
      channels={channels}
      selectedChannelId={selectedChannelId}
      setSelectedChannelId={setSelectedChannelId}
    />
  );

  // console.log(JSON.stringify(videos, null, 2));

  if (isOffline) {
    return <NetworkError retry={retryConnection} error={error} />;
  }

  if (loading && videos.length === 0) {
    return (
      <PageView>
        {filters}

        <LoadingSpinner />
      </PageView>
    );
  }

  return (
    <PageView>
      <FlatList
        data={channelFeeds}
        contentContainerStyle={{
          paddingBottom: 75,
        }}
        keyExtractor={(item) => String(item.channel.id)}
        renderItem={renderChannelItem}
        ListHeaderComponent={filters}
        refreshing={loading}
        onRefresh={() => {
          void refreshVideos().catch(() => setError("Could not reach the server"));
        }}
      />
    </PageView>
  );
}
