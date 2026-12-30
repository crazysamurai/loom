import {
  View,
  StyleSheet,
  FlatList,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useNetworkState, getNetworkStateAsync } from "expo-network";
import PageView from "../../src/components/PageView";
import NetworkError from "../../src/components/NetworkError";
import type { Video } from "../../src/services/ytService";
import VideoDetails from "../../src/components/VideoDetails";
import { loadFeed } from "../../src/storage/feed";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import ThumbnailCard from "../../src/components/ThumbnailCard";
import { interfaceText } from "../../src/typography";
import { useTheme } from "../../src/settings/context";
import { usePlayback } from "../../src/player/PlaybackProvider";
import { usePortraitVideoHeight } from "../../src/player/PlayerLayout";
import { parsePlaylistContext } from "../../src/player/playlistContext";
import { fetchPlaylistItemsPage } from "../../src/channel/fetchPlaylistItemsPage";
import { mergePlaylistVideoPages } from "../../src/channel/channelVideoList";
import { PAGE_SIZE } from "../../src/channel/pageSize";
import { glassColor } from "../../src/glassColor";

export default function Player() {
  const theme = useTheme();
  const { openVideo, scheduleMinimize } = usePlayback();
  const portraitVideoHeight = usePortraitVideoHeight();

  const { video, playlistId, playlistTitle } = useLocalSearchParams();
  const parsedVideo = useMemo<Video>(() => {
    try {
      return JSON.parse(video as string);
    } catch {
      throw new Error("failed to parse video, malformed string");
    }
  }, [video]);
  const parsedPlaylist = useMemo(
    () => parsePlaylistContext(playlistId, playlistTitle),
    [playlistId, playlistTitle],
  );

  const [currentVideo, setCurrentVideo] = useState<Video>(parsedVideo);
  const currentVideoRef = useRef(currentVideo);
  currentVideoRef.current = currentVideo;

  useEffect(() => {
    currentVideoRef.current = parsedVideo;
    setCurrentVideo(parsedVideo);
  }, [parsedVideo]);

  useFocusEffect(
    useCallback(() => {
      openVideo(currentVideoRef.current, parsedPlaylist);
      return () => {
        scheduleMinimize();
      };
    }, [openVideo, parsedPlaylist, parsedVideo, scheduleMinimize]),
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

  const [playlistVideos, setPlaylistVideos] = useState<Video[]>([]);
  const [playlistNextPageToken, setPlaylistNextPageToken] = useState<
    string | null
  >(null);
  const [playlistLoading, setPlaylistLoading] = useState(false);
  const [playlistError, setPlaylistError] = useState("");
  const [playlistLoadingMore, setPlaylistLoadingMore] = useState(false);
  const [playlistLoadMoreError, setPlaylistLoadMoreError] = useState("");
  const [playlistLoadVersion, setPlaylistLoadVersion] = useState(0);

  const playlistRequestIdRef = useRef(0);
  const playlistNextPageTokenRef = useRef<string | null>(null);
  const playlistLoadingMoreRef = useRef(false);
  const playlistLoadMoreFailedRef = useRef(false);

  useEffect(() => {
    const requestId = playlistRequestIdRef.current + 1;
    playlistRequestIdRef.current = requestId;
    playlistLoadingMoreRef.current = false;
    playlistLoadMoreFailedRef.current = false;
    playlistNextPageTokenRef.current = null;

    if (!parsedPlaylist) {
      setPlaylistVideos([]);
      setPlaylistNextPageToken(null);
      setPlaylistLoading(false);
      setPlaylistError("");
      setPlaylistLoadingMore(false);
      setPlaylistLoadMoreError("");
      return;
    }

    let active = true;
    setPlaylistVideos([]);
    setPlaylistNextPageToken(null);
    setPlaylistLoading(true);
    setPlaylistError("");
    setPlaylistLoadingMore(false);
    setPlaylistLoadMoreError("");

    async function loadPlaylist() {
      try {
        const page = await fetchPlaylistItemsPage(
          parsedPlaylist!.id,
          { image: parsedVideo.avatar, handle: parsedVideo.channelHandle },
          { limit: PAGE_SIZE },
        );
        if (!active || requestId !== playlistRequestIdRef.current) return;
        setPlaylistVideos(page.videos);
        playlistNextPageTokenRef.current = page.nextPageToken;
        setPlaylistNextPageToken(page.nextPageToken);
      } catch {
        if (!active || requestId !== playlistRequestIdRef.current) return;
        setPlaylistError("Could not load playlist videos");
      } finally {
        if (active && requestId === playlistRequestIdRef.current) {
          setPlaylistLoading(false);
        }
      }
    }

    void loadPlaylist();
    return () => {
      active = false;
      if (playlistRequestIdRef.current === requestId) {
        playlistRequestIdRef.current += 1;
      }
    };
  }, [
    parsedPlaylist?.id,
    parsedVideo.avatar,
    parsedVideo.channelHandle,
    playlistLoadVersion,
  ]);

  const loadMorePlaylist = useCallback(async () => {
    if (!parsedPlaylist || playlistLoadingMoreRef.current) return;
    const token = playlistNextPageTokenRef.current;
    if (!token) return;

    const requestId = playlistRequestIdRef.current;
    playlistLoadingMoreRef.current = true;
    playlistLoadMoreFailedRef.current = false;
    setPlaylistLoadingMore(true);
    setPlaylistLoadMoreError("");

    try {
      const page = await fetchPlaylistItemsPage(
        parsedPlaylist.id,
        {
          image: currentVideoRef.current.avatar,
          handle: currentVideoRef.current.channelHandle,
        },
        { limit: PAGE_SIZE, pageToken: token },
      );
      if (requestId !== playlistRequestIdRef.current) return;
      setPlaylistVideos((current) =>
        mergePlaylistVideoPages(current, page.videos),
      );
      const nextToken =
        page.nextPageToken && page.nextPageToken !== token
          ? page.nextPageToken
          : null;
      playlistNextPageTokenRef.current = nextToken;
      setPlaylistNextPageToken(nextToken);
    } catch {
      if (requestId === playlistRequestIdRef.current) {
        playlistLoadMoreFailedRef.current = true;
        setPlaylistLoadMoreError("Could not load more playlist videos");
      }
    } finally {
      if (requestId === playlistRequestIdRef.current) {
        playlistLoadingMoreRef.current = false;
        setPlaylistLoadingMore(false);
      }
    }
  }, [parsedPlaylist?.id]);

  const handlePlaylistEndReached = useCallback(() => {
    if (
      playlistLoadMoreFailedRef.current ||
      !playlistNextPageToken ||
      playlistLoading
    ) {
      return;
    }
    void loadMorePlaylist();
  }, [loadMorePlaylist, playlistLoading, playlistNextPageToken]);

  const switchVideo = useCallback(
    (nextVideo: Video) => {
      if (nextVideo.id === currentVideoRef.current.id) return;
      setCurrentVideo(nextVideo);
      openVideo(nextVideo, parsedPlaylist);
    },
    [openVideo, parsedPlaylist],
  );

  // Filter videos from the same channel.
  const filteredVideos = useMemo(() => {
    return videos.filter((candidate) => {
      const channelMatch =
        candidate.channelId === currentVideo.channelId &&
        candidate.id !== currentVideo.id;
      return channelMatch;
    });
  }, [currentVideo.channelId, currentVideo.id, videos]);

  const playlistMode = parsedPlaylist !== null;
  const listData = playlistMode ? playlistVideos : filteredVideos;

  const renderVideoItem = useCallback(
    ({ item }: { item: Video }) => {
      return (
        <View style={styles.relatedCard}>
          {playlistMode ? (
            <ThumbnailCard
              video={item}
              flush
              nowPlaying={item.id === currentVideo.id}
              onPress={switchVideo}
            />
          ) : (
            <ThumbnailCard video={item} flush />
          )}
        </View>
      );
    },
    [currentVideo.id, playlistMode, switchVideo],
  );

  let footer: React.ReactElement | null = null;
  if (playlistMode) {
    if (playlistLoading) {
      footer = (
        <View style={styles.footer}>
          <ActivityIndicator
            accessibilityRole="progressbar"
            accessibilityLabel="Loading playlist videos"
            color={theme.accent}
          />
        </View>
      );
    } else if (playlistError) {
      footer = (
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            {playlistError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPlaylistLoadVersion((version) => version + 1)}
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
            <Text style={[styles.retryLabel, { color: theme.text }]}>
              Try again
            </Text>
          </Pressable>
        </View>
      );
    } else if (playlistVideos.length === 0) {
      footer = (
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            No videos in this playlist
          </Text>
        </View>
      );
    } else if (playlistLoadingMore) {
      footer = (
        <View style={styles.footer}>
          <ActivityIndicator
            accessibilityRole="progressbar"
            accessibilityLabel="Loading more playlist videos"
            color={theme.accent}
          />
        </View>
      );
    } else if (playlistLoadMoreError) {
      footer = (
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            {playlistLoadMoreError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadMorePlaylist()}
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
            <Text style={[styles.retryLabel, { color: theme.text }]}>
              Try again
            </Text>
          </Pressable>
        </View>
      );
    }
  }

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
      <VideoDetails video={currentVideo} />
      <View style={{ flex: 1 }}>
        <FlatList
          data={listData}
          contentContainerStyle={{
            paddingBottom: 75,
          }}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <Text style={[styles.label, { color: theme.title }]}>
              {playlistMode
                ? `Playlist - ${parsedPlaylist.title}`
                : `Recent videos from ${currentVideo.channelTitle}`}
            </Text>
          }
          ListFooterComponent={footer}
          renderItem={renderVideoItem}
          onEndReached={playlistMode ? handlePlaylistEndReached : undefined}
          onEndReachedThreshold={0.8}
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
});
