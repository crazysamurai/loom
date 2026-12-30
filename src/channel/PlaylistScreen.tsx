import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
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
import PlaylistHeader from "./PlaylistHeader";
import { mergePlaylistVideoPages } from "./channelVideoList";
import {
  fetchPlaylistDetails,
  type PlaylistDetails,
} from "./fetchPlaylistDetails";
import { fetchPlaylistItemsPage } from "./fetchPlaylistItemsPage";
import { PAGE_SIZE } from "./pageSize";

type Props = {
  playlistId?: string;
  onBack: () => void;
};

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

export default function PlaylistScreen({ playlistId, onBack }: Props) {
  const theme = useTheme();
  const [playlist, setPlaylist] = useState<PlaylistDetails | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [playlistError, setPlaylistError] = useState("");
  const [listError, setListError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");
  const [loadVersion, setLoadVersion] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const requestIdRef = useRef(0);
  const playlistRef = useRef<PlaylistDetails | null>(null);
  const nextPageTokenRef = useRef<string | null>(null);
  const loadingMoreRef = useRef(false);
  const loadMoreFailedRef = useRef(false);
  const refreshingRef = useRef(false);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    let active = true;

    playlistRef.current = null;
    nextPageTokenRef.current = null;
    loadingMoreRef.current = false;
    loadMoreFailedRef.current = false;
    refreshingRef.current = false;

    setPlaylist(null);
    setVideos([]);
    setNextPageToken(null);
    setInitialLoading(true);
    setPlaylistError("");
    setListError("");
    setLoadingMore(false);
    setLoadMoreError("");
    setRefreshing(false);

    async function load() {
      if (!playlistId) {
        if (active) {
          setPlaylistError("Playlist not found");
          setInitialLoading(false);
        }
        return;
      }

      try {
        const details = await fetchPlaylistDetails(playlistId);
        if (!active || requestId !== requestIdRef.current) return;

        playlistRef.current = details;
        setPlaylist(details);

        try {
          const page = await fetchPlaylistItemsPage(
            details.id,
            { image: details.channelImage, handle: details.channelHandle },
            { limit: PAGE_SIZE },
          );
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
        setPlaylistError("Could not load playlist");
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
    };
  }, [playlistId, loadVersion]);

  const refresh = useCallback(async () => {
    if (!playlistId || refreshingRef.current) return;

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    refreshingRef.current = true;
    loadingMoreRef.current = false;
    loadMoreFailedRef.current = false;
    setRefreshing(true);
    setLoadingMore(false);
    setLoadMoreError("");

    try {
      const details = await fetchPlaylistDetails(playlistId);
      if (requestId !== requestIdRef.current) return;

      playlistRef.current = details;
      setPlaylist(details);

      const page = await fetchPlaylistItemsPage(
        details.id,
        { image: details.channelImage, handle: details.channelHandle },
        { limit: PAGE_SIZE },
      );
      if (requestId !== requestIdRef.current) return;

      setVideos(page.videos);
      nextPageTokenRef.current = page.nextPageToken;
      setNextPageToken(page.nextPageToken);
      setPlaylistError("");
      setListError("");
    } catch {
      if (requestId === requestIdRef.current) {
        setListError("Could not refresh playlist");
      }
    } finally {
      if (requestId === requestIdRef.current) {
        refreshingRef.current = false;
        setRefreshing(false);
      }
    }
  }, [playlistId]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current) return;
    const token = nextPageTokenRef.current;
    const activePlaylist = playlistRef.current;
    if (!token || !activePlaylist) return;

    const requestId = requestIdRef.current;
    loadingMoreRef.current = true;
    loadMoreFailedRef.current = false;
    setLoadingMore(true);
    setLoadMoreError("");

    try {
      const page = await fetchPlaylistItemsPage(
        activePlaylist.id,
        {
          image: activePlaylist.channelImage,
          handle: activePlaylist.channelHandle,
        },
        { limit: PAGE_SIZE, pageToken: token },
      );
      if (requestId !== requestIdRef.current) return;

      setVideos((current) => mergePlaylistVideoPages(current, page.videos));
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

  const handleEndReached = useCallback(() => {
    if (loadMoreFailedRef.current || !nextPageToken) return;
    void loadMore();
  }, [loadMore, nextPageToken]);

  const renderVideoItem = useCallback(
    ({ item }: { item: Video }) =>
      playlist ? (
        <ThumbnailCard
          video={item}
          playlist={{ id: playlist.id, title: playlist.title }}
        />
      ) : null,
    [playlist],
  );

  const retry = () => setLoadVersion((version) => version + 1);

  if (!playlist) {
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
              {playlistError || "Could not load playlist"}
            </Text>
            <RetryButton label="Try again" onPress={retry} />
          </View>
        )}
      </PageView>
    );
  }

  let footer: React.ReactElement | null = null;
  if (loadingMore) {
    footer = (
      <View style={styles.footer}>
        <ActivityIndicator
          accessibilityRole="progressbar"
          accessibilityLabel="Loading more videos"
          color={theme.accent}
        />
      </View>
    );
  } else if (loadMoreError) {
    footer = (
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.textMuted }]}>
          {loadMoreError}
        </Text>
        <RetryButton label="Try again" onPress={() => void loadMore()} />
      </View>
    );
  } else if (videos.length === 0) {
    if (initialLoading) {
      footer = (
        <View style={styles.listState}>
          <ActivityIndicator
            accessibilityRole="progressbar"
            accessibilityLabel="Loading videos"
            color={theme.accent}
          />
        </View>
      );
    } else if (listError) {
      footer = (
        <View style={styles.listState}>
          <Text style={[styles.stateText, { color: theme.text }]}>
            {listError}
          </Text>
          <RetryButton label="Try again" onPress={retry} />
        </View>
      );
    } else {
      footer = (
        <View style={styles.listState}>
          <Text style={[styles.stateText, { color: theme.text }]}>
            No videos in this playlist
          </Text>
        </View>
      );
    }
  }

  return (
    <PageView style={styles.page}>
      <FlatList
        style={styles.page}
        data={videos}
        keyExtractor={(item) => item.id}
        renderItem={renderVideoItem}
        ListHeaderComponent={
          <PlaylistHeader playlist={playlist} onBack={onBack} />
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
