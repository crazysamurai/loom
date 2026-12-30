import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { getNetworkStateAsync, useNetworkState } from "expo-network";
import { loadChannels } from "../storage/channels";
import { loadFeed, saveFeed, touchFeed } from "../storage/feed";
import { fetchFeed } from "./refresh";
import { fetchUploadsPage } from "../channel/fetchUploadsPage";
import { FeedController, type FeedState } from "./controller";

const INITIAL_STATE: FeedState = {
  screen: "loading",
  channels: [],
  videos: [],
  refreshing: false,
  banner: null,
  unseenCount: 0,
  revision: 0,
};

export function useFeedController(getVideosPerChannel: () => number) {
  const videosPerChannelRef = useRef(getVideosPerChannel);
  videosPerChannelRef.current = getVideosPerChannel;

  const controllerRef = useRef<FeedController | null>(null);
  const [state, setState] = useState<FeedState>(INITIAL_STATE);

  if (controllerRef.current === null) {
    controllerRef.current = new FeedController({
      loadChannels,
      loadFeed,
      saveFeed,
      touchFeed,
      fetchFeed: (channels, limit) =>
        fetchFeed(channels, limit, fetchUploadsPage),
      videosPerChannel: () => videosPerChannelRef.current(),
      isOnline: async () =>
        (await getNetworkStateAsync()).isInternetReachable !== false,
      onChange: setState,
    });
  }
  const controller = controllerRef.current;

  useFocusEffect(
    useCallback(() => {
      void controller.focus();
      return () => controller.blur();
    }, [controller]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      void controller.appStateChanged(nextState === "active");
    });
    return () => subscription.remove();
  }, [controller]);

  const networkState = useNetworkState();
  useEffect(() => {
    if (networkState.isInternetReachable === false) {
      void controller.networkChanged(false);
    } else if (networkState.isInternetReachable === true) {
      void controller.networkChanged(true);
    }
  }, [controller, networkState.isInternetReachable]);

  const retry = useCallback(() => {
    void controller.retryScreen();
  }, [controller]);

  const pullToRefresh = useCallback(() => {
    void controller.pullToRefresh();
  }, [controller]);

  const tapBanner = useCallback(() => {
    void controller.tapBanner();
  }, [controller]);

  return { state, retry, pullToRefresh, tapBanner };
}
