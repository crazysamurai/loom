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

export type PlayerMode = "idle" | "full" | "mini";

type PlaybackValue = {
  activeVideo: Video | null;
  mode: PlayerMode;
  openVideo: (video: Video) => void;
  scheduleMinimize: () => void;
  minimizeAndLeave: () => void;
  expand: () => void;
  closeVideo: () => void;
};

const PlaybackContext = createContext<PlaybackValue | null>(null);

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  const [mode, setMode] = useState<PlayerMode>("idle");
  const activeVideoRef = useRef<Video | null>(null);
  const pathname = usePathname();
  const lastScreenRef = useRef<string>("/feed");

  useEffect(() => {
    if (pathname && pathname !== "/player") {
      lastScreenRef.current = pathname;
    }
  }, [pathname]);

  const openVideo = useCallback((video: Video) => {
    if (activeVideoRef.current?.id !== video.id) {
      activeVideoRef.current = video;
      setActiveVideo(video);
    }
    setMode("full");
  }, []);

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
      router.push({
        pathname: "/player",
        params: { video: JSON.stringify(video) },
      });
    }
  }, [pathname]);

  const closeVideo = useCallback(() => {
    activeVideoRef.current = null;
    setActiveVideo(null);
    setMode("idle");
  }, []);

  const value = useMemo(
    () => ({
      activeVideo,
      mode,
      openVideo,
      scheduleMinimize,
      minimizeAndLeave,
      expand,
      closeVideo,
    }),
    [
      activeVideo,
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
