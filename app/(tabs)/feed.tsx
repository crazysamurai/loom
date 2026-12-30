import { FlatList } from "react-native";
import ChannelFeedSection from "../../src/components/ChannelFeedSection";
import { groupFeedByChannel, type ChannelFeed } from "../../src/feed/group";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import type { Channel } from "../../src/storage/channels";
import FeedFilters from "../../src/components/FeedFilters";
import PageView from "../../src/components/PageView";
import { useSettings } from "../../src/settings/context";
import LoadingSpinner from "../../src/components/LoadingSpinner";
import NetworkError from "../../src/components/NetworkError";
import FeedLoadError from "../../src/components/FeedLoadError";
import FeedBanner from "../../src/components/FeedBanner";
import { useFeedController } from "../../src/feed/useFeedController";

export default function feed() {
  const { preferences } = useSettings();
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  const { state, retry, pullToRefresh, tapBanner } = useFeedController(
    () => preferencesRef.current.videosPerChannel,
  );

  const [filtersOpen, setFiltersOpen] = useState(false);

  const [maxDuration, setMaxDuration] = useState(preferences.defaultDuration);

  useEffect(() => {
    setMaxDuration((current) => Math.min(current, preferences.maximumDuration));
  }, [preferences.maximumDuration]);

  const [selectedChannelId, setSelectedChannelId] = useState<number | null>(
    null,
  );

  useEffect(() => {
    if (
      selectedChannelId !== null &&
      !state.channels.some((channel) => channel.id === selectedChannelId)
    ) {
      setSelectedChannelId(null);
    }
  }, [state.channels, selectedChannelId]);

  //filter out videos based on duration slider and channel filter
  const filteredVideos = useMemo(() => {
    return state.videos.filter((video) => {
      const durationMatch = video.durationSeconds <= maxDuration * 60;

      const channelMatch =
        selectedChannelId === null || video.channelId === selectedChannelId;

      return durationMatch && channelMatch;
    });
  }, [maxDuration, selectedChannelId, state.videos]);

  const channelFeeds = useMemo(
    () => groupFeedByChannel(filteredVideos, state.channels),
    [filteredVideos, state.channels],
  );
  const carouselKey = `${state.revision}:${maxDuration}:${selectedChannelId}`;
  const carouselOffsets = useMemo(
    () => new Map<Channel["id"], number>(),
    [carouselKey],
  );

  const renderChannelItem = useCallback(({ item }: { item: ChannelFeed }) => {
    return <ChannelFeedSection key={carouselKey} group={item} offsets={carouselOffsets} />;
  }, [carouselKey, carouselOffsets]);

  const filters = (
    <FeedFilters
      open={filtersOpen}
      onToggle={() => setFiltersOpen((open) => !open)}
      maxDuration={maxDuration}
      setMaxDuration={setMaxDuration}
      channels={state.channels}
      selectedChannelId={selectedChannelId}
      setSelectedChannelId={setSelectedChannelId}
    />
  );

  if (state.screen === "offline") {
    return <NetworkError retry={retry} error="" />;
  }

  if (state.screen === "error") {
    return <FeedLoadError retry={retry} />;
  }

  if (state.screen === "loading") {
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
        refreshing={state.refreshing}
        onRefresh={pullToRefresh}
      />
      {state.banner ? (
        <FeedBanner
          banner={state.banner}
          unseenCount={state.unseenCount}
          onPress={tapBanner}
        />
      ) : null}
    </PageView>
  );
}
