import { useCallback, useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import LoadingSpinner from "../components/LoadingSpinner";
import PageView from "../components/PageView";
import ThumbnailCard from "../components/ThumbnailCard";
import { glassColor } from "../glassColor";
import type { Video } from "../services/ytService";
import { useTheme } from "../settings/context";
import ChannelHeader from "./ChannelHeader";
import ChannelMembershipButton from "./ChannelMembershipButton";
import ChannelTabs, { type ChannelTab } from "./ChannelTabs";
import PlaylistCard from "./PlaylistCard";
import { mergePlaylistPages } from "./channelPlaylistList";
import { mergeVideoPages } from "./channelVideoList";
import {
  fetchChannelDetails,
  type ChannelDetails,
} from "./fetchChannelDetails";
import {
  fetchChannelPlaylistsPage,
  type ChannelPlaylist,
} from "./fetchChannelPlaylistsPage";
import { PAGE_SIZE } from "./pageSize";
import { fetchUploadsPage } from "./fetchUploadsPage";

type Props = {
  channelId?: string;
  onBack: () => void;
};

type ListRow =
  | { kind: "video"; video: Video }
  | { kind: "playlist"; playlist: ChannelPlaylist };

function BackButton({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={onPress}
      style={({ pressed }) => [
        styles.backButton,
        {
          borderColor: theme.border,
          backgroundColor: glassColor(theme.tabBar),
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <MaterialIcons name="arrow-back" size={22} color={theme.text} />
    </Pressable>
  );
}

function RetryButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.retryButton,
        {
          borderColor: theme.border,
          backgroundColor: glassColor(
            pressed ? theme.surfaceMuted : theme.tabBar,
          ),
        },
      ]}
    >
      <Text style={[styles.retryLabel, { color: theme.text }]}>{label}</Text>
    </Pressable>
  );
}

export default function ChannelScreen({ channelId, onBack }: Props) {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState<ChannelTab>("videos");
  const [channel, setChannel] = useState<ChannelDetails | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [channelError, setChannelError] = useState("");
  const [listError, setListError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");
  const [loadVersion, setLoadVersion] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [playlists, setPlaylists] = useState<ChannelPlaylist[]>([]);
  const [playlistsNextPageToken, setPlaylistsNextPageToken] = useState<
    string | null
  >(null);
  const [playlistsInitialLoading, setPlaylistsInitialLoading] =
    useState(false);
  const [playlistsError, setPlaylistsError] = useState("");
  const [playlistsLoadingMore, setPlaylistsLoadingMore] = useState(false);
  const [playlistsLoadMoreError, setPlaylistsLoadMoreError] = useState("");

  const requestIdRef = useRef(0);
  const channelRef = useRef<ChannelDetails | null>(null);
  const nextPageTokenRef = useRef<string | null>(null);
  const loadingMoreRef = useRef(false);
  const loadMoreFailedRef = useRef(false);
  const refreshingRef = useRef(false);

  const playlistsRequestIdRef = useRef(0);
  const playlistsNextPageTokenRef = useRef<string | null>(null);
  const playlistsRequestedRef = useRef(false);
  const playlistsLoadingMoreRef = useRef(false);
  const playlistsLoadMoreFailedRef = useRef(false);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const playlistsRequestId = playlistsRequestIdRef.current + 1;
    playlistsRequestIdRef.current = playlistsRequestId;
    let active = true;

    channelRef.current = null;
    nextPageTokenRef.current = null;
    loadingMoreRef.current = false;
    loadMoreFailedRef.current = false;
    refreshingRef.current = false;
    playlistsNextPageTokenRef.current = null;
    playlistsRequestedRef.current = false;
    playlistsLoadingMoreRef.current = false;
    playlistsLoadMoreFailedRef.current = false;

    setActiveTab("videos");
    setChannel(null);
    setVideos([]);
    setNextPageToken(null);
    setInitialLoading(true);
    setChannelError("");
    setListError("");
    setLoadingMore(false);
    setLoadMoreError("");
    setRefreshing(false);
    setPlaylists([]);
    setPlaylistsNextPageToken(null);
    setPlaylistsInitialLoading(false);
    setPlaylistsError("");
    setPlaylistsLoadingMore(false);
    setPlaylistsLoadMoreError("");

    async function load() {
      if (!channelId) {
        if (active) {
          setChannelError("Channel not found");
          setInitialLoading(false);
        }
        return;
      }

      try {
        const details = await fetchChannelDetails({ channelId });
        if (!active || requestId !== requestIdRef.current) return;

        channelRef.current = details;
        setChannel(details);

        try {
          const page = await fetchUploadsPage(details, PAGE_SIZE);
          if (!active || requestId !== requestIdRef.current) return;
          setVideos(page.videos);
          nextPageTokenRef.current = page.nextPageToken;
          setNextPageToken(page.nextPageToken);
        } catch {
          if (!active || requestId !== requestIdRef.current) return;
          setListError("Could not load videos");
        }
      } catch {
        if (!active || requestId !== requestIdRef.current) return;
        setChannelError("Could not load channel");
      } finally {
        if (active && requestId === requestIdRef.current) {
          setInitialLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
      if (requestIdRef.current === requestId) {
        requestIdRef.current += 1;
      }
      if (playlistsRequestIdRef.current === playlistsRequestId) {
        playlistsRequestIdRef.current += 1;
      }
    };
  }, [channelId, loadVersion]);

  const loadPlaylistsFirstPage = useCallback(async (activeChannelId: string) => {
    const requestId = playlistsRequestIdRef.current + 1;
    playlistsRequestIdRef.current = requestId;
    playlistsLoadingMoreRef.current = false;
    playlistsLoadMoreFailedRef.current = false;
    setPlaylistsInitialLoading(true);
    setPlaylistsError("");
    setPlaylistsLoadingMore(false);
    setPlaylistsLoadMoreError("");

    try {
      const page = await fetchChannelPlaylistsPage(activeChannelId, PAGE_SIZE);
      if (requestId !== playlistsRequestIdRef.current) return;
      setPlaylists(page.playlists);
      playlistsNextPageTokenRef.current = page.nextPageToken;
      setPlaylistsNextPageToken(page.nextPageToken);
    } catch {
      if (requestId !== playlistsRequestIdRef.current) return;
      setPlaylistsError("Could not load playlists");
    } finally {
      if (requestId === playlistsRequestIdRef.current) {
        setPlaylistsInitialLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (activeTab !== "playlists" || !channel) return;
    if (playlistsRequestedRef.current) return;
    playlistsRequestedRef.current = true;
    void loadPlaylistsFirstPage(channel.id);
  }, [activeTab, channel, loadPlaylistsFirstPage]);

  const refresh = useCallback(async () => {
    if (!channelId || refreshingRef.current) return;

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    refreshingRef.current = true;
    setRefreshing(true);

    if (activeTab === "videos") {
      loadingMoreRef.current = false;
      loadMoreFailedRef.current = false;
      setLoadingMore(false);
      setLoadMoreError("");

      try {
        const details = await fetchChannelDetails({ channelId });
        if (requestId !== requestIdRef.current) return;

        channelRef.current = details;
        setChannel(details);

        const page = await fetchUploadsPage(details, PAGE_SIZE);
        if (requestId !== requestIdRef.current) return;

        setVideos(page.videos);
        nextPageTokenRef.current = page.nextPageToken;
        setNextPageToken(page.nextPageToken);
        setChannelError("");
        setListError("");
      } catch {
        if (requestId === requestIdRef.current) {
          setListError("Could not refresh channel");
        }
      } finally {
        if (requestId === requestIdRef.current) {
          refreshingRef.current = false;
          setRefreshing(false);
        }
      }
      return;
    }

    const playlistsRequestId = playlistsRequestIdRef.current + 1;
    playlistsRequestIdRef.current = playlistsRequestId;
    playlistsLoadingMoreRef.current = false;
    playlistsLoadMoreFailedRef.current = false;
    setPlaylistsLoadingMore(false);
    setPlaylistsLoadMoreError("");

    try {
      const details = await fetchChannelDetails({ channelId });
      if (
        requestId !== requestIdRef.current ||
        playlistsRequestId !== playlistsRequestIdRef.current
      ) {
        return;
      }

      channelRef.current = details;
      setChannel(details);

      const page = await fetchChannelPlaylistsPage(details.id, PAGE_SIZE);
      if (
        requestId !== requestIdRef.current ||
        playlistsRequestId !== playlistsRequestIdRef.current
      ) {
        return;
      }

      playlistsRequestedRef.current = true;
      setPlaylists(page.playlists);
      playlistsNextPageTokenRef.current = page.nextPageToken;
      setPlaylistsNextPageToken(page.nextPageToken);
      setPlaylistsError("");
      setChannelError("");
      setListError("");
    } catch {
      if (
        requestId === requestIdRef.current &&
        playlistsRequestId === playlistsRequestIdRef.current
      ) {
        setPlaylistsError("Could not refresh playlists");
      }
    } finally {
      if (
        requestId === requestIdRef.current &&
        playlistsRequestId === playlistsRequestIdRef.current
      ) {
        setPlaylistsInitialLoading(false);
        refreshingRef.current = false;
        setRefreshing(false);
      }
    }
  }, [channelId, activeTab]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current) return;
    const token = nextPageTokenRef.current;
    const activeChannel = channelRef.current;
    if (!token || !activeChannel) return;

    const requestId = requestIdRef.current;
    loadingMoreRef.current = true;
    loadMoreFailedRef.current = false;
    setLoadingMore(true);
    setLoadMoreError("");

    try {
      const page = await fetchUploadsPage(activeChannel, PAGE_SIZE, token);
      if (requestId !== requestIdRef.current) return;

      setVideos((current) => mergeVideoPages(current, page.videos));
      const nextToken =
        page.nextPageToken && page.nextPageToken !== token
          ? page.nextPageToken
          : null;
      nextPageTokenRef.current = nextToken;
      setNextPageToken(nextToken);
    } catch {
      if (requestId === requestIdRef.current) {
        loadMoreFailedRef.current = true;
        setLoadMoreError("Could not load more videos");
      }
    } finally {
      if (requestId === requestIdRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, []);

  const loadMorePlaylists = useCallback(async () => {
    if (playlistsLoadingMoreRef.current) return;
    const token = playlistsNextPageTokenRef.current;
    const activeChannel = channelRef.current;
    if (!token || !activeChannel) return;

    const requestId = playlistsRequestIdRef.current;
    playlistsLoadingMoreRef.current = true;
    playlistsLoadMoreFailedRef.current = false;
    setPlaylistsLoadingMore(true);
    setPlaylistsLoadMoreError("");

    try {
      const page = await fetchChannelPlaylistsPage(
        activeChannel.id,
        PAGE_SIZE,
        token,
      );
      if (requestId !== playlistsRequestIdRef.current) return;

      setPlaylists((current) => mergePlaylistPages(current, page.playlists));
      const nextToken =
        page.nextPageToken && page.nextPageToken !== token
          ? page.nextPageToken
          : null;
      playlistsNextPageTokenRef.current = nextToken;
      setPlaylistsNextPageToken(nextToken);
    } catch {
      if (requestId === playlistsRequestIdRef.current) {
        playlistsLoadMoreFailedRef.current = true;
        setPlaylistsLoadMoreError("Could not load more playlists");
      }
    } finally {
      if (requestId === playlistsRequestIdRef.current) {
        playlistsLoadingMoreRef.current = false;
        setPlaylistsLoadingMore(false);
      }
    }
  }, []);

  const handleEndReached = useCallback(() => {
    if (activeTab === "videos") {
      if (loadMoreFailedRef.current || !nextPageToken) return;
      void loadMore();
    } else {
      if (playlistsLoadMoreFailedRef.current || !playlistsNextPageToken) return;
      void loadMorePlaylists();
    }
  }, [
    activeTab,
    loadMore,
    loadMorePlaylists,
    nextPageToken,
    playlistsNextPageToken,
  ]);

  const handleTabChange = useCallback((tab: ChannelTab) => {
    setActiveTab(tab);
    if (
      tab === "playlists" &&
      channelRef.current &&
      !playlistsRequestedRef.current
    ) {
      setPlaylistsInitialLoading(true);
    }
  }, []);

  const openPlaylist = useCallback((playlist: ChannelPlaylist) => {
    router.push({
      pathname: "/playlist",
      params: { playlistId: playlist.id },
    });
  }, []);

  const rows: ListRow[] =
    activeTab === "videos"
      ? videos.map((video) => ({ kind: "video", video }))
      : playlists.map((playlist) => ({ kind: "playlist", playlist }));

  const renderItem = useCallback(
    ({ item }: { item: ListRow }) => {
      if (item.kind === "video") {
        return <ThumbnailCard video={item.video} />;
      }
      return (
        <PlaylistCard
          playlist={item.playlist}
          onPress={() => openPlaylist(item.playlist)}
        />
      );
    },
    [openPlaylist],
  );

  const retry = () => setLoadVersion((version) => version + 1);

  if (!channel) {
    return (
      <PageView style={styles.page}>
        <View style={styles.topBar}>
          <BackButton onPress={onBack} />
        </View>
        {initialLoading ? (
          <LoadingSpinner />
        ) : (
          <View style={styles.state}>
            <Text style={[styles.stateText, { color: theme.text }]}>
              {channelError || "Could not load channel"}
            </Text>
            <RetryButton label="Try again" onPress={retry} />
          </View>
        )}
      </PageView>
    );
  }

  const loadedChannelId = channel.id;

  function emptyVideosState(message: string, retryAction = retry) {
    return (
      <View style={styles.listState}>
        <Text style={[styles.stateText, { color: theme.text }]}>
          {message}
        </Text>
        <RetryButton label="Try again" onPress={retryAction} />
      </View>
    );
  }

  function videosFooter() {
    if (loadingMore) {
      return (
        <View style={styles.footer}>
          <ActivityIndicator
            accessibilityRole="progressbar"
            accessibilityLabel="Loading more videos"
            color={theme.accent}
          />
        </View>
      );
    }
    if (loadMoreError) {
      return (
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            {loadMoreError}
          </Text>
          <RetryButton
            label="Try again"
            onPress={() => void loadMore()}
          />
        </View>
      );
    }
    if (videos.length === 0) {
      if (initialLoading) {
        return (
          <View style={styles.listState}>
            <ActivityIndicator
              accessibilityRole="progressbar"
              accessibilityLabel="Loading videos"
              color={theme.accent}
            />
          </View>
        );
      }
      if (listError) {
        return emptyVideosState(listError);
      }
      return (
        <View style={styles.listState}>
          <Text style={[styles.stateText, { color: theme.text }]}>
            No videos yet
          </Text>
        </View>
      );
    }
    return null;
  }

  function playlistsFooter() {
    if (playlistsLoadingMore) {
      return (
        <View style={styles.footer}>
          <ActivityIndicator
            accessibilityRole="progressbar"
            accessibilityLabel="Loading more playlists"
            color={theme.accent}
          />
        </View>
      );
    }
    if (playlistsLoadMoreError) {
      return (
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            {playlistsLoadMoreError}
          </Text>
          <RetryButton
            label="Try again"
            onPress={() => void loadMorePlaylists()}
          />
        </View>
      );
    }
    if (playlists.length === 0) {
      if (playlistsInitialLoading) {
        return (
          <View style={styles.listState}>
            <ActivityIndicator
              accessibilityRole="progressbar"
              accessibilityLabel="Loading playlists"
              color={theme.accent}
            />
          </View>
        );
      }
      if (playlistsError) {
        return emptyVideosState(playlistsError, () =>
          void loadPlaylistsFirstPage(loadedChannelId),
        );
      }
      return (
        <View style={styles.listState}>
          <Text style={[styles.stateText, { color: theme.text }]}>
            No playlists yet
          </Text>
        </View>
      );
    }
    return null;
  }

  const footer = activeTab === "videos" ? videosFooter() : playlistsFooter();

  return (
    <PageView style={styles.page}>
      <SectionList
        style={styles.page}
        sections={[{ key: activeTab, data: rows }]}
        keyExtractor={(item) =>
          item.kind === "video"
            ? `video-${item.video.id}`
            : `playlist-${item.playlist.id}`
        }
        renderItem={renderItem}
        renderSectionHeader={() => (
          <ChannelTabs activeTab={activeTab} onChange={handleTabChange} />
        )}
        stickySectionHeadersEnabled
        ListHeaderComponent={
          <ChannelHeader channel={channel} onBack={onBack}>
            <ChannelMembershipButton details={channel} />
          </ChannelHeader>
        }
        ListFooterComponent={footer}
        refreshing={refreshing}
        onRefresh={() => void refresh()}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.8}
        contentContainerStyle={styles.content}
      />
    </PageView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    gap: 12,
  },
  listState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 48,
    gap: 12,
  },
  stateText: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  retryButton: {
    minHeight: 40,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  retryLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  footer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    paddingHorizontal: 20,
    gap: 10,
  },
  footerText: {
    fontSize: 14,
    textAlign: "center",
  },
  content: {
    paddingBottom: 32,
  },
});
