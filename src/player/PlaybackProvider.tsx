import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { router, usePathname } from "expo-router";
import type { Video } from "../services/ytService";
import {
  samePlaylistContext,
  type PlaylistContext,
} from "./playlistContext";

export type { PlaylistContext };

export type PlayerMode = "idle" | "full" | "mini";

type PlaybackValue = {
  activeVideo: Video | null;
  playlistContext: PlaylistContext | null;
  mode: PlayerMode;
  openVideo: (video: Video, playlist?: PlaylistContext | null) => void;
  scheduleMinimize: () => void;
  minimizeAndLeave: () => void;
  expand: () => void;
  closeVideo: () => void;
};

const PlaybackContext = createContext<PlaybackValue | null>(null);

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  const [playlistContext, setPlaylistContext] =
    useState<PlaylistContext | null>(null);
  const [mode, setMode] = useState<PlayerMode>("idle");
  const activeVideoRef = useRef<Video | null>(null);
  const playlistContextRef = useRef<PlaylistContext | null>(null);
  const pathname = usePathname();
  const lastScreenRef = useRef<string>("/feed");

  useEffect(() => {
    if (pathname && pathname !== "/player") {
      lastScreenRef.current = pathname;
    }
  }, [pathname]);

  const openVideo = useCallback(
    (video: Video, playlist?: PlaylistContext | null) => {
      const nextPlaylist = playlist ?? null;
      if (activeVideoRef.current?.id !== video.id) {
        activeVideoRef.current = video;
        setActiveVideo(video);
      }
      if (!samePlaylistContext(playlistContextRef.current, nextPlaylist)) {
        playlistContextRef.current = nextPlaylist;
        setPlaylistContext(nextPlaylist);
      }
      setMode("full");
    },
    [],
  );

  const scheduleMinimize = useCallback(() => {
    if (!activeVideoRef.current) return;
    setMode((current) => (current === "full" ? "mini" : current));
  }, []);

  const minimizeAndLeave = useCallback(() => {
    if (!activeVideoRef.current) return;
    setMode("mini");
    if (pathname === "/player") {
      router.replace(
        lastScreenRef.current as Parameters<typeof router.replace>[0],
      );
    }
  }, [pathname]);

  const expand = useCallback(() => {
    const video = activeVideoRef.current;
    if (!video) return;
    setMode("full");
    if (pathname !== "/player") {
      const playlist = playlistContextRef.current;
      router.push({
        pathname: "/player",
        params: {
          video: JSON.stringify(video),
          ...(playlist
            ? { playlistId: playlist.id, playlistTitle: playlist.title }
            : {}),
        },
      });
    }
  }, [pathname]);

  const closeVideo = useCallback(() => {
    activeVideoRef.current = null;
    playlistContextRef.current = null;
    setActiveVideo(null);
    setPlaylistContext(null);
    setMode("idle");
  }, []);

  const value = useMemo(
    () => ({
      activeVideo,
      playlistContext,
      mode,
      openVideo,
      scheduleMinimize,
      minimizeAndLeave,
      expand,
      closeVideo,
    }),
    [
      activeVideo,
      playlistContext,
      closeVideo,
      expand,
      minimizeAndLeave,
      mode,
      openVideo,
      scheduleMinimize,
    ],
  );

  return (
    <PlaybackContext.Provider value={value}>
      {children}
    </PlaybackContext.Provider>
  );
}

export function usePlayback() {
  const value = useContext(PlaybackContext);
  if (!value) {
    throw new Error("usePlayback must be used inside PlaybackProvider");
  }
  return value;
}
