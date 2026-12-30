import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useEvent } from "expo";
import type { File } from "expo-file-system";
import * as ScreenOrientation from "expo-screen-orientation";
import {
  useVideoPlayer,
  VideoView,
  type VideoMetadata,
  type VideoPlayer,
} from "expo-video";
import {
  type ComponentProps,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettings, useTheme } from "../settings/context";
import { Colors } from "../colors";
import { removeManifestFile, writeManifestFile } from "./files";
import { isYouTubeBotCheckError } from "./errors";
import { coverScale } from "./fit";
import { selectDefaultQuality, selectFormats } from "./formats";
import { buildDashManifest } from "./manifest";
import { usePlayerChrome } from "./PlayerChrome";
import { usePlayback } from "./PlaybackProvider";
import { usePortraitVideoHeight } from "./PlayerLayout";
import { bufferedProgress, timeToProgress } from "./progress";
import type { Video } from "../services/ytService";
import type { FormatSelection, QualityOption } from "./types";
import { extractStreams, type ExtractedStreams } from "./youtube";

const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const OVERLAY_HIDE_DELAY_MS = 3_000;
const DOUBLE_TAP_WINDOW_MS = 300;
const SKIP_SECONDS = 10;
const SKIP_FEEDBACK_MS = 800;
const NOTICE_DURATION_MS = 4_000;
const PINCH_FILL_SCALE = 1.15;
const PINCH_ORIGINAL_SCALE = 0.85;

type IconName = ComponentProps<typeof MaterialIcons>["name"];

const MINI_WIDTH = 230;
const MINI_HEIGHT = (MINI_WIDTH * 9) / 16;
const TAB_BAR_HEIGHT = 58;
const MINI_MARGIN = 12;

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const notificationMetadata = (
  video: Video | null,
): VideoMetadata | undefined =>
  video
    ? {
        title: video.title,
        artist: video.channelTitle,
        artwork: video.thumbnail,
      }
    : undefined;

const touchDistance = (
  touches: GestureResponderEvent["nativeEvent"]["touches"],
) => {
  if (touches.length < 2) return 0;
  const [first, second] = touches;
  return Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY);
};

const formatClock = (seconds: number) => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const total = Math.floor(safe);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainder = total % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${remainder
      .toString()
      .padStart(2, "0")}`;
  }
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
};

function waitForSourceLoad(player: VideoPlayer, timeoutMs = 25_000) {
  return new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (action: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      sourceSubscription.remove();
      statusSubscription.remove();
      action();
    };
    const timer = setTimeout(() => {
      finish(() =>
        reject(new Error("Timed out waiting for the video to load.")),
      );
    }, timeoutMs);
    const sourceSubscription = player.addListener("sourceLoad", () => {
      finish(resolve);
    });
    const statusSubscription = player.addListener(
      "statusChange",
      ({ status, error }) => {
        if (status === "error") {
          finish(() =>
            reject(new Error(error?.message ?? "The video player failed.")),
          );
        } else if (status === "readyToPlay") {
          finish(resolve);
        }
      },
    );
  });
}

function IconButton({
  name,
  label,
  onPress,
  disabled = false,
  active = false,
  compact = false,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      hitSlop={compact ? 4 : 8}
      onPress={onPress}
      style={({ pressed }) => [
        compact ? styles.iconButtonCompact : styles.iconButton,
        active && styles.iconButtonActive,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <MaterialIcons name={name} size={compact ? 18 : 24} color="#fff" />
    </Pressable>
  );
}

export default function NativeVideoPlayer() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const portraitVideoHeight = usePortraitVideoHeight();
  const { activeVideo, mode, minimizeAndLeave, expand, closeVideo } =
    usePlayback();
  const videoId = activeVideo?.id ?? "";
  const isMini = mode === "mini";
  const {
    fullscreen,
    fitMode,
    enterFullscreen,
    exitFullscreen: exitFullscreenFromChrome,
    setFitMode,
  } = usePlayerChrome();
  const { preferences, updatePreferences } = useSettings();
  const dataSaver = preferences.dataSaver;

  const insetsForFullscreen = fullscreen
    ? insets
    : { top: 0, right: 0, bottom: 0, left: 0 };

  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [streams, setStreams] = useState<ExtractedStreams | null>(null);
  const [selection, setSelection] = useState<FormatSelection | null>(null);
  const [selectedItag, setSelectedItag] = useState<number | null>(null);
  const [switching, setSwitching] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [savingDataSaver, setSavingDataSaver] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [skipFeedback, setSkipFeedback] = useState<{
    delta: number;
    id: number;
  } | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const [interaction, setInteraction] = useState(0);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  const player = useVideoPlayer(null, (instance) => {
    instance.loop = false;
    instance.staysActiveInBackground = true;
    instance.showNowPlayingNotification = true;
    instance.keepScreenOnWhilePlaying = true;
    instance.timeUpdateEventInterval = 0.25;
  });

  const playingEvent = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });
  const statusEvent = useEvent(player, "statusChange", {
    status: player.status,
  });
  const timeEvent = useEvent(player, "timeUpdate", {
    currentTime: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });

  const filesRef = useRef(new Set<File>());
  const activeFileRef = useRef<File | null>(null);
  const runIdRef = useRef(0);
  const mountedRef = useRef(true);
  const switchingRef = useRef(false);
  const scrubbingRef = useRef(false);
  const scrubTimeRef = useRef<number | null>(null);
  const dataSaverRef = useRef(dataSaver);
  const videoWidthRef = useRef(0);
  const trackWidthRef = useRef(0);
  const trackPageXRef = useRef(0);
  const lastTapRef = useRef<number | null>(null);
  const feedbackIdRef = useRef(0);
  const pinchStartDistanceRef = useRef<number | null>(null);
  const fitModeRef = useRef(fitMode);

  useEffect(() => {
    dataSaverRef.current = dataSaver;
  }, [dataSaver]);

  useEffect(() => {
    fitModeRef.current = fitMode;
  }, [fitMode]);

  useEffect(() => {
    if (!fullscreen) pinchStartDistanceRef.current = null;
  }, [fullscreen]);

  useEffect(() => {
    if (!scrubbingRef.current) setCurrentTime(timeEvent.currentTime);
  }, [timeEvent.currentTime]);

  const duration = streams?.media.durationSeconds ?? 0;
  const displayedTime =
    scrubbing && scrubTime !== null ? scrubTime : currentTime;
  const progress = timeToProgress(displayedTime, duration);
  const bufferedProgressValue = bufferedProgress(
    timeEvent.bufferedPosition,
    duration,
  );
  const videoError =
    phase === "ready" && statusEvent.status === "error"
      ? (statusEvent.error?.message ?? "Playback failed.")
      : null;
  const displayError = error ?? videoError;
  const isBotCheckError = isYouTubeBotCheckError(displayError);
  const canControlPlayback =
    phase === "ready" && !switching && !displayError && selectedItag !== null;
  const canScrub = canControlPlayback && duration > 0;
  const showSpinner =
    phase === "loading" ||
    switching ||
    (phase === "ready" && !displayError && statusEvent.status === "loading");
  const spinnerLabel =
    phase === "loading"
      ? "Loading video…"
      : switching
        ? "Switching quality…"
        : null;

  const bumpInteraction = useCallback(() => {
    setInteraction((value) => value + 1);
  }, []);

  const exitFullscreen = useCallback(() => {
    pinchStartDistanceRef.current = null;
    exitFullscreenFromChrome();
    setControlsVisible(true);
    bumpInteraction();
  }, [bumpInteraction, exitFullscreenFromChrome]);

  const enterFullscreenMode = () => {
    enterFullscreen();
    setControlsVisible(true);
    bumpInteraction();
  };

  const toggleFullscreen = () => {
    if (fullscreen) {
      exitFullscreen();
      return;
    }
    enterFullscreenMode();
  };

  const handlePinchTouchStart = (event: GestureResponderEvent) => {
    if (!fullscreen) return;
    const touches = event.nativeEvent.touches;
    if (touches.length >= 2) {
      pinchStartDistanceRef.current = touchDistance(touches);
    }
  };

  const handlePinchTouchMove = (event: GestureResponderEvent) => {
    if (!fullscreen) return;
    const touches = event.nativeEvent.touches;
    if (touches.length < 2) {
      pinchStartDistanceRef.current = null;
      return;
    }

    const distance = touchDistance(touches);
    const startDistance = pinchStartDistanceRef.current;
    if (startDistance === null || startDistance <= 0) {
      pinchStartDistanceRef.current = distance;
      return;
    }

    const scale = distance / startDistance;
    const nextMode =
      scale >= PINCH_FILL_SCALE
        ? "fill"
        : scale <= PINCH_ORIGINAL_SCALE
          ? "original"
          : null;
    if (!nextMode || nextMode === fitModeRef.current) return;

    fitModeRef.current = nextMode;
    setFitMode(nextMode);
    setControlsVisible(true);
    bumpInteraction();
  };

  const handlePinchTouchEnd = (event: GestureResponderEvent) => {
    if (event.nativeEvent.touches.length < 2) {
      pinchStartDistanceRef.current = null;
    }
  };

  const closeSettings = () => {
    setSettingsOpen(false);
    lastTapRef.current = null;
    bumpInteraction();
  };

  const openSettings = () => {
    setSettingsOpen(true);
    setControlsVisible(true);
    lastTapRef.current = null;
    bumpInteraction();
  };

  const skipBy = (delta: number) => {
    if (phase !== "ready" || switchingRef.current || duration <= 0) return;
    const target = Math.max(0, Math.min(duration, player.currentTime + delta));
    player.currentTime = target;
    setCurrentTime(target);
    feedbackIdRef.current += 1;
    setSkipFeedback({ delta, id: feedbackIdRef.current });
    bumpInteraction();
  };

  const handleVideoPress = (event: GestureResponderEvent) => {
    if (settingsOpen) {
      closeSettings();
      return;
    }

    const now = Date.now();
    const lastTap = lastTapRef.current;
    if (lastTap !== null && now - lastTap <= DOUBLE_TAP_WINDOW_MS) {
      lastTapRef.current = null;
      if (phase === "ready" && !switchingRef.current && duration > 0) {
        const forward =
          event.nativeEvent.locationX >= videoWidthRef.current / 2;
        skipBy(forward ? SKIP_SECONDS : -SKIP_SECONDS);
      }
      return;
    }

    lastTapRef.current = now;
    setControlsVisible((visible) => !visible);
    bumpInteraction();
  };

  const switchQuality = async (quality: QualityOption) => {
    if (
      !streams ||
      !selection ||
      switchingRef.current ||
      quality.itag === selectedItag
    ) {
      return;
    }

    const runId = runIdRef.current;
    switchingRef.current = true;
    setSwitching(true);
    setError(null);
    bumpInteraction();

    let file: File | null = null;
    let replacementAttempted = false;
    const resumeAt = player.currentTime;
    const wasPlaying = player.playing;
    const metadata = notificationMetadata(activeVideo);

    try {
      const [videoUrl, audioUrl] = await Promise.all([
        streams.resolveUrl(quality.format),
        streams.resolveUrl(selection.audio),
      ]);
      if (!mountedRef.current || runIdRef.current !== runId) return;

      const manifest = buildDashManifest({
        durationSeconds: streams.media.durationSeconds,
        video: { ...quality.format, url: videoUrl },
        audio: { ...selection.audio, url: audioUrl },
      });
      file = writeManifestFile(manifest, videoId);
      filesRef.current.add(file);

      if (wasPlaying) player.pause();
      replacementAttempted = true;
      await player.replaceAsync({
        uri: file.uri,
        contentType: "dash",
        metadata,
      });
      await waitForSourceLoad(player);
      if (!mountedRef.current || runIdRef.current !== runId) {
        filesRef.current.delete(file);
        removeManifestFile(file);
        return;
      }

      player.currentTime = resumeAt;
      setCurrentTime(resumeAt);
      if (wasPlaying) player.play();
      else player.pause();

      const previous = activeFileRef.current;
      activeFileRef.current = file;
      if (previous && previous !== file) {
        filesRef.current.delete(previous);
        removeManifestFile(previous);
      }
      setSelectedItag(quality.itag);
    } catch (switchError) {
      if (file) {
        filesRef.current.delete(file);
        removeManifestFile(file);
      }
      if (!mountedRef.current || runIdRef.current !== runId) return;

      const previousFile = activeFileRef.current;
      if (replacementAttempted && previousFile) {
        try {
          await player.replaceAsync({
            uri: previousFile.uri,
            contentType: "dash",
            metadata,
          });
          if (!mountedRef.current || runIdRef.current !== runId) return;
          await waitForSourceLoad(player, 15_000);
          if (!mountedRef.current || runIdRef.current !== runId) return;
          player.currentTime = resumeAt;
          setCurrentTime(resumeAt);
          if (wasPlaying) player.play();
          else player.pause();
          setNotice(`Quality switch failed: ${messageOf(switchError)}`);
        } catch {
          if (!mountedRef.current || runIdRef.current !== runId) return;
          setError(`Quality switch failed: ${messageOf(switchError)}`);
        }
      } else {
        if (wasPlaying && !player.playing) player.play();
        setNotice(`Quality switch failed: ${messageOf(switchError)}`);
      }
    } finally {
      if (runIdRef.current === runId) {
        switchingRef.current = false;
        if (mountedRef.current) setSwitching(false);
      }
    }
  };

  const selectQuality = (quality: QualityOption) => {
    if (switchingRef.current || savingDataSaver) return;
    setSettingsOpen(false);
    lastTapRef.current = null;
    bumpInteraction();
    void switchQuality(quality);
  };

  const handleDataSaverChange = async (next: boolean) => {
    if (
      savingDataSaver ||
      switchingRef.current ||
      next === dataSaverRef.current
    ) {
      return;
    }

    setSettingsError(null);
    const runId = runIdRef.current;
    const previous = dataSaverRef.current;
    dataSaverRef.current = next;
    setSavingDataSaver(true);
    bumpInteraction();

    const saveError = await updatePreferences({ dataSaver: next });
    if (!mountedRef.current) return;
    setSavingDataSaver(false);

    if (saveError) {
      dataSaverRef.current = previous;
      setSettingsError(saveError);
      return;
    }
    if (runIdRef.current !== runId) return;

    if (selection) {
      const target = selectDefaultQuality(selection.qualities, next);
      if (target && target.itag !== selectedItag) {
        await switchQuality(target);
      }
    }
  };

  const togglePlayback = () => {
    if (!canControlPlayback) return;
    if (playingEvent.isPlaying) player.pause();
    else player.play();
    bumpInteraction();
  };

  const retryPlayback = () => {
    setError(null);
    setAttempt((value) => value + 1);
  };

  const openInYouTube = () => {
    Linking.openURL(`https://www.youtube.com/watch?v=${videoId}`).catch(
      () => {},
    );
    bumpInteraction();
  };

  const timeFromPageX = (pageX: number) => {
    const width = trackWidthRef.current;
    if (width <= 0 || duration <= 0) return 0;
    const ratio = Math.max(
      0,
      Math.min(1, (pageX - trackPageXRef.current) / width),
    );
    return ratio * duration;
  };

  const finishScrub = (commitPageX?: number) => {
    if (!scrubbingRef.current) return;
    if (commitPageX !== undefined && duration > 0) {
      const target = Math.max(
        0,
        Math.min(duration, timeFromPageX(commitPageX)),
      );
      player.currentTime = target;
      setCurrentTime(target);
    }
    scrubbingRef.current = false;
    scrubTimeRef.current = null;
    setScrubTime(null);
    setScrubbing(false);
    bumpInteraction();
  };

  const handleScrubGrant = (event: GestureResponderEvent) => {
    if (!canScrub) return;
    const { pageX, locationX } = event.nativeEvent;
    trackPageXRef.current = pageX - locationX;
    scrubbingRef.current = true;
    setScrubbing(true);
    const time = timeFromPageX(pageX);
    scrubTimeRef.current = time;
    setScrubTime(time);
    lastTapRef.current = null;
    bumpInteraction();
  };

  const handleScrubMove = (event: GestureResponderEvent) => {
    if (!scrubbingRef.current) return;
    const time = timeFromPageX(event.nativeEvent.pageX);
    scrubTimeRef.current = time;
    setScrubTime(time);
  };

  const handleScrubRelease = (event: GestureResponderEvent) => {
    finishScrub(event.nativeEvent.pageX);
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
      const files = [...filesRef.current];
      filesRef.current.clear();
      activeFileRef.current = null;
      exitFullscreenFromChrome();
      ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP,
      ).catch(() => {});
      setTimeout(() => files.forEach(removeManifestFile), 1_000);
    };
  }, [exitFullscreenFromChrome]);

  useEffect(() => {
    const runId = ++runIdRef.current;
    let cancelled = false;
    let file: File | null = null;

    switchingRef.current = false;
    scrubbingRef.current = false;
    scrubTimeRef.current = null;
    lastTapRef.current = null;

    setSwitching(false);
    setScrubbing(false);
    setScrubTime(null);
    setSettingsOpen(false);
    setSettingsError(null);
    setSavingDataSaver(false);
    setSkipFeedback(null);
    setNotice(null);
    setCurrentTime(0);
    setStreams(null);
    setSelection(null);
    setSelectedItag(null);
    setError(null);
    setPhase("loading");
    setControlsVisible(true);
    bumpInteraction();

    player.pause();
    for (const trackedFile of filesRef.current) {
      removeManifestFile(trackedFile);
    }
    filesRef.current.clear();
    activeFileRef.current = null;

    if (!videoId) {
      player.showNowPlayingNotification = false;
      return;
    }

    if (!VIDEO_ID_PATTERN.test(videoId)) {
      setPhase("error");
      setError(`"${videoId}" is not a valid 11-character YouTube video ID.`);
      return;
    }

    const isCurrent = () =>
      !cancelled && mountedRef.current && runIdRef.current === runId;

    (async () => {
      try {
        const extracted = await extractStreams(videoId);
        if (!isCurrent()) return;

        const selectedFormats = selectFormats(extracted.media);
        const quality = selectDefaultQuality(
          selectedFormats.qualities,
          dataSaverRef.current,
        );
        if (!quality) throw new Error("No playable quality was found.");

        setStreams(extracted);
        setSelection(selectedFormats);

        const [videoUrl, audioUrl] = await Promise.all([
          extracted.resolveUrl(quality.format),
          extracted.resolveUrl(selectedFormats.audio),
        ]);
        if (!isCurrent()) return;

        const manifest = buildDashManifest({
          durationSeconds: extracted.media.durationSeconds,
          video: { ...quality.format, url: videoUrl },
          audio: { ...selectedFormats.audio, url: audioUrl },
        });
        file = writeManifestFile(manifest, videoId);
        filesRef.current.add(file);

        const metadata = notificationMetadata(activeVideo);
        await player.replaceAsync({
          uri: file.uri,
          contentType: "dash",
          metadata,
        });
        await waitForSourceLoad(player);
        if (!isCurrent()) {
          filesRef.current.delete(file);
          removeManifestFile(file);
          return;
        }

        activeFileRef.current = file;
        setSelectedItag(quality.itag);
        setPhase("ready");
        setCurrentTime(0);
        player.currentTime = 0;
        player.showNowPlayingNotification = true;
        player.play();
      } catch (loadError) {
        if (file) {
          filesRef.current.delete(file);
          removeManifestFile(file);
        }
        if (!isCurrent()) return;
        setPhase("error");
        setError(messageOf(loadError));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeVideo, attempt, bumpInteraction, player, videoId]);

  useEffect(() => {
    const target = fullscreen
      ? ScreenOrientation.OrientationLock.LANDSCAPE
      : ScreenOrientation.OrientationLock.PORTRAIT_UP;
    ScreenOrientation.lockAsync(target).catch(() => {});
  }, [fullscreen]);

  useEffect(() => {
    if (mode !== "full" && fullscreen) {
      exitFullscreenFromChrome();
    }
  }, [exitFullscreenFromChrome, fullscreen, mode]);

  useEffect(() => {
    if (mode === "full") {
      setControlsVisible(true);
      bumpInteraction();
    } else if (mode === "mini") {
      setSettingsOpen(false);
      scrubbingRef.current = false;
      scrubTimeRef.current = null;
      setScrubbing(false);
      setScrubTime(null);
    }
  }, [bumpInteraction, mode]);

  useEffect(() => {
    if (mode !== "mini") return;
    const subscription = player.addListener("playToEnd", () => {
      closeVideo();
    });
    return () => subscription.remove();
  }, [closeVideo, mode, player]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (settingsOpen) {
          closeSettings();
          return true;
        }
        if (fullscreen) {
          exitFullscreen();
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  }, [exitFullscreen, fullscreen, settingsOpen]);

  const hideBlocked =
    !controlsVisible ||
    settingsOpen ||
    scrubbing ||
    switching ||
    !playingEvent.isPlaying ||
    statusEvent.status === "loading" ||
    displayError !== null ||
    phase !== "ready";

  useEffect(() => {
    if (hideBlocked) return;
    const timer = setTimeout(() => {
      setControlsVisible(false);
    }, OVERLAY_HIDE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [hideBlocked, interaction]);

  useEffect(() => {
    if (!displayError) return;
    setSettingsOpen(false);
    scrubbingRef.current = false;
    scrubTimeRef.current = null;
    setScrubbing(false);
    setScrubTime(null);
  }, [displayError]);

  useEffect(() => {
    if (playingEvent.isPlaying || phase !== "ready" || displayError) return;
    setControlsVisible(true);
    setInteraction((value) => value + 1);
  }, [displayError, phase, playingEvent.isPlaying]);

  useEffect(() => {
    if (!skipFeedback) return;
    const timer = setTimeout(() => setSkipFeedback(null), SKIP_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [skipFeedback]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const thumbPosition =
    trackWidth > 0
      ? Math.max(0, Math.min(trackWidth - 12, progress * trackWidth - 6))
      : 0;
  const showControls = phase === "ready" && !displayError;
  const selectedQuality = selection?.qualities.find(
    (quality) => quality.itag === selectedItag,
  );
  const videoTrackSize = player.videoTrack?.size;
  const fillScale = coverScale(
    containerSize.width,
    containerSize.height,
    selectedQuality?.width ?? videoTrackSize?.width ?? 0,
    selectedQuality?.height ?? videoTrackSize?.height ?? 0,
  );

  if (!activeVideo) return null;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <View
        onTouchStart={handlePinchTouchStart}
        onTouchMove={handlePinchTouchMove}
        onTouchEnd={handlePinchTouchEnd}
        onTouchCancel={handlePinchTouchEnd}
        onLayout={(event: LayoutChangeEvent) => {
          const { width: layoutWidth, height: layoutHeight } =
            event.nativeEvent.layout;
          videoWidthRef.current = layoutWidth;
          setContainerSize((previous) =>
            previous.width === layoutWidth && previous.height === layoutHeight
              ? previous
              : { width: layoutWidth, height: layoutHeight },
          );
        }}
        style={[
          styles.container,
          fullscreen
            ? styles.fullscreenContainer
            : isMini
              ? styles.miniContainer
              : [styles.fullContainer, { height: portraitVideoHeight }],
        ]}
      >
        <VideoView
          style={[
            StyleSheet.absoluteFill,
            fullscreen && fitMode === "fill" && fillScale !== 1
              ? { transform: [{ scale: fillScale }] }
              : null,
          ]}
          player={player}
          nativeControls={false}
          surfaceType="textureView"
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture
          startsPictureInPictureAutomatically
          contentFit="contain"
        />

        {isMini ? (
          <>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={expand}
              accessibilityRole="button"
              accessibilityLabel="Expand video"
            />

            {showSpinner ? (
              <View pointerEvents="none" style={styles.miniOverlay}>
                <ActivityIndicator size="small" color="#fff" />
              </View>
            ) : null}

            {displayError ? (
              <View pointerEvents="none" style={styles.miniOverlay}>
                <MaterialIcons name="error-outline" size={24} color="#fff" />
              </View>
            ) : null}

            <View pointerEvents="box-none" style={styles.miniControls}>
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <Image
                  source={require("../../assets/player-shadow.png")}
                  resizeMode="stretch"
                  style={[styles.shadowImage, styles.flippedShadow]}
                />
              </View>
              <IconButton
                compact
                name={playingEvent.isPlaying ? "pause" : "play-arrow"}
                label={playingEvent.isPlaying ? "Pause" : "Play"}
                onPress={togglePlayback}
                disabled={!canControlPlayback}
              />
              <View style={styles.controlSpacer} />
              <IconButton
                compact
                name="close"
                label="Close mini player"
                onPress={closeVideo}
              />
            </View>
          </>
        ) : (
          <>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={handleVideoPress}
              accessible={false}
            />

            {showSpinner ? (
              <View pointerEvents="none" style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#fff" />
                {spinnerLabel ? (
                  <Text style={styles.loadingText}>{spinnerLabel}</Text>
                ) : null}
              </View>
            ) : null}

            {showControls && controlsVisible ? (
              <>
                <View
                  pointerEvents="none"
                  style={[
                    styles.topShadow,
                    { height: 112 + insetsForFullscreen.top },
                  ]}
                >
                  <Image
                    source={require("../../assets/player-shadow.png")}
                    resizeMode="stretch"
                    style={styles.shadowImage}
                  />
                  <Text
                    style={[
                      styles.videoTitle,
                      { color: Colors.dark.text },
                      {
                        marginTop: insetsForFullscreen.top + 8,
                        marginLeft: insetsForFullscreen.left + 12,
                        marginRight: insetsForFullscreen.right + 12,
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {activeVideo.title}
                  </Text>
                </View>
                <View
                  pointerEvents="none"
                  style={[
                    styles.bottomShadow,
                    { height: 112 + insetsForFullscreen.bottom },
                  ]}
                >
                  <Image
                    source={require("../../assets/player-shadow.png")}
                    resizeMode="stretch"
                    style={[styles.shadowImage, styles.flippedShadow]}
                  />
                </View>
              </>
            ) : null}

            {showControls &&
            controlsVisible &&
            !showSpinner &&
            !settingsOpen ? (
              <View pointerEvents="box-none" style={styles.centerControls}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={playingEvent.isPlaying ? "Pause" : "Play"}
                  accessibilityState={{ disabled: !canControlPlayback }}
                  disabled={!canControlPlayback}
                  onPress={togglePlayback}
                  style={({ pressed }) => [
                    styles.centerPlaybackButton,
                    !canControlPlayback && styles.disabled,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialIcons
                    name={playingEvent.isPlaying ? "pause" : "play-arrow"}
                    size={48}
                    color={Colors.dark.text}
                  />
                </Pressable>
              </View>
            ) : null}

            {showControls && controlsVisible ? (
              <View
                pointerEvents="box-none"
                style={[
                  styles.controlsLayer,
                  {
                    paddingBottom: insetsForFullscreen.bottom + 4,
                    paddingLeft: insetsForFullscreen.left + 12,
                    paddingRight: insetsForFullscreen.right + 12,
                  },
                ]}
              >
                <View
                  style={styles.seekArea}
                  onLayout={(event) => {
                    const nextWidth = event.nativeEvent.layout.width;
                    trackWidthRef.current = nextWidth;
                    setTrackWidth(nextWidth);
                  }}
                  onStartShouldSetResponder={() => canScrub}
                  onMoveShouldSetResponder={() => canScrub}
                  onResponderGrant={handleScrubGrant}
                  onResponderMove={handleScrubMove}
                  onResponderRelease={handleScrubRelease}
                  onResponderTerminate={() => finishScrub()}
                  onResponderTerminationRequest={() => false}
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel="Seek"
                  accessibilityValue={{
                    min: 0,
                    max: Math.round(duration),
                    now: Math.round(displayedTime),
                  }}
                  accessibilityActions={[
                    { name: "increment", label: "Forward 10 seconds" },
                    { name: "decrement", label: "Backward 10 seconds" },
                  ]}
                  onAccessibilityAction={(event) => {
                    if (event.nativeEvent.actionName === "increment") {
                      skipBy(SKIP_SECONDS);
                    } else if (event.nativeEvent.actionName === "decrement") {
                      skipBy(-SKIP_SECONDS);
                    }
                  }}
                >
                  <View style={styles.seekTrack}>
                    <View
                      style={[
                        styles.seekBuffered,
                        { width: bufferedProgressValue * trackWidth },
                      ]}
                    />
                    <View
                      style={[
                        styles.seekFill,
                        {
                          width: progress * trackWidth,
                          backgroundColor: theme.accent,
                        },
                      ]}
                    />
                  </View>
                  <View
                    pointerEvents="none"
                    style={[
                      styles.seekThumb,
                      {
                        left: thumbPosition,
                        backgroundColor: Colors.dark.accent,
                      },
                    ]}
                  />
                </View>

                <View style={styles.controlRow}>
                  <Text style={[styles.timeText, { color: Colors.dark.text }]}>
                    {formatClock(displayedTime)} / {formatClock(duration)}
                  </Text>
                  <View style={styles.controlSpacer} />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Video settings"
                    accessibilityState={{
                      disabled: switching || savingDataSaver,
                      selected: settingsOpen,
                    }}
                    disabled={switching || savingDataSaver}
                    hitSlop={8}
                    onPress={openSettings}
                    style={({ pressed }) => [
                      styles.iconButton,
                      settingsOpen && styles.iconButtonActive,
                      (switching || savingDataSaver) && styles.disabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.qualityButtonText,
                        { color: Colors.dark.text },
                      ]}
                    >
                      {selectedQuality?.label ?? "Auto"}
                    </Text>
                  </Pressable>
                  <IconButton
                    name="picture-in-picture-alt"
                    label="Minimize to mini player"
                    onPress={minimizeAndLeave}
                    disabled={!canControlPlayback}
                  />
                  <IconButton
                    name={fullscreen ? "fullscreen-exit" : "fullscreen"}
                    label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
                    onPress={toggleFullscreen}
                  />
                </View>
              </View>
            ) : null}

            {showControls && settingsOpen ? (
              <>
                <Pressable
                  style={[StyleSheet.absoluteFill, styles.settingsBackdrop]}
                  onPress={closeSettings}
                  accessible={false}
                />
                <View
                  style={[
                    styles.settingsPanel,
                    {
                      backgroundColor: theme.surface + "D9",
                      borderColor: theme.border,
                      top: insetsForFullscreen.top + 8,
                      bottom: insetsForFullscreen.bottom + 52,
                      right: insetsForFullscreen.right + 8,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.panelHeader,
                      { borderBottomColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.panelTitle, { color: theme.text }]}>
                      Video settings
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Close video settings"
                      hitSlop={8}
                      onPress={closeSettings}
                      style={({ pressed }) => [
                        styles.panelClose,
                        pressed && styles.pressed,
                      ]}
                    >
                      <MaterialIcons
                        name="close"
                        size={20}
                        color={theme.text}
                      />
                    </Pressable>
                  </View>
                  <ScrollView
                    accessibilityViewIsModal
                    style={styles.panelScroll}
                    contentContainerStyle={styles.panelContent}
                    showsVerticalScrollIndicator={false}
                  >
                    <View style={styles.settingRow}>
                      <View style={styles.settingText}>
                        <Text
                          style={[styles.settingLabel, { color: theme.text }]}
                        >
                          Data saver
                        </Text>
                        <Text
                          style={[
                            styles.settingHint,
                            { color: theme.textMuted },
                          ]}
                        >
                          Default {dataSaver ? "≤ 360p" : "≤ 1080p"}
                        </Text>
                      </View>
                      <Switch
                        accessibilityLabel="Data saver"
                        value={dataSaver}
                        onValueChange={(value) => {
                          void handleDataSaverChange(value);
                        }}
                        disabled={savingDataSaver || switching}
                        trackColor={{
                          false: theme.trackMax,
                          true: theme.accent,
                        }}
                        thumbColor={theme.surface}
                      />
                    </View>
                    {settingsError ? (
                      <Text style={[styles.panelError, { color: theme.error }]}>
                        {settingsError}
                      </Text>
                    ) : null}
                    <View
                      style={[
                        styles.panelDivider,
                        { backgroundColor: theme.border },
                      ]}
                    />
                    <Text
                      style={[
                        styles.qualityHeading,
                        { color: theme.textMuted },
                      ]}
                    >
                      Quality
                    </Text>
                    {selection?.qualities.map((quality) => {
                      const selected = quality.itag === selectedItag;
                      const disabled = switching || savingDataSaver;
                      return (
                        <Pressable
                          key={quality.itag}
                          accessibilityRole="button"
                          accessibilityLabel={`${quality.label} quality`}
                          accessibilityState={{ selected, disabled }}
                          disabled={disabled}
                          onPress={() => selectQuality(quality)}
                          style={({ pressed }) => [
                            styles.qualityOption,
                            selected && styles.qualityOptionSelected,
                            selected && {
                              borderColor: theme.accent,
                              backgroundColor: theme.surfaceMuted,
                            },
                            disabled && styles.disabled,
                            pressed && styles.pressed,
                          ]}
                        >
                          <Text
                            style={[
                              styles.qualityLabel,
                              selected && styles.qualityLabelSelected,
                              { color: selected ? theme.accent : theme.text },
                            ]}
                          >
                            {quality.label}
                          </Text>
                          {selected ? (
                            <MaterialIcons
                              name="check"
                              size={18}
                              color={theme.accent}
                            />
                          ) : null}
                        </Pressable>
                      );
                    })}
                    {switching ? (
                      <View style={styles.switchingRow}>
                        <ActivityIndicator size="small" color={theme.accent} />
                        <Text
                          style={[styles.switchingText, { color: theme.text }]}
                        >
                          Switching quality…
                        </Text>
                      </View>
                    ) : null}
                  </ScrollView>
                </View>
              </>
            ) : null}

            {skipFeedback ? (
              <View
                pointerEvents="none"
                style={[
                  styles.skipFeedback,
                  skipFeedback.delta < 0 ? { left: "16%" } : { right: "16%" },
                ]}
              >
                <Text style={styles.skipFeedbackText}>
                  {skipFeedback.delta > 0
                    ? `+${skipFeedback.delta}s`
                    : `${skipFeedback.delta}s`}
                </Text>
              </View>
            ) : null}

            {notice ? (
              <View
                pointerEvents="none"
                style={[styles.notice, { top: insetsForFullscreen.top + 8 }]}
              >
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            ) : null}

            {displayError ? (
              isBotCheckError ? (
                <View style={styles.errorOverlay}>
                  <ScrollView
                    style={styles.errorScroll}
                    contentContainerStyle={styles.errorContent}
                    showsVerticalScrollIndicator={false}
                  >
                    <MaterialIcons
                      name="error-outline"
                      size={32}
                      color="#fff"
                    />
                    <Text style={styles.errorTitle}>
                      YouTube blocked this video
                    </Text>
                    <Text style={styles.errorText}>
                      YouTube thinks this request might be coming from a bot, so
                      it wants you to sign in before playing. This is a YouTube
                      restriction, not a problem with waves.
                    </Text>
                    <View style={styles.errorTips}>
                      <Text style={styles.errorTipsTitle}>
                        Things you can try
                      </Text>
                      <Text style={styles.errorTip}>
                        • Turn on a VPN, or switch between Wi-Fi and mobile
                        data, to get a different IP address.
                      </Text>
                      <Text style={styles.errorTip}>
                        • After changing networks, tap Retry.
                      </Text>
                      <Text style={styles.errorTip}>
                        • Wait a few minutes and try again; these blocks can be
                        temporary.
                      </Text>
                      <Text style={styles.errorTip}>
                        • Open the video in the YouTube app or website instead.
                      </Text>
                    </View>
                    <View style={styles.errorActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Retry playback"
                        onPress={retryPlayback}
                        style={({ pressed }) => [
                          styles.retryButton,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={styles.retryLabel}>Retry</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Open in YouTube"
                        onPress={openInYouTube}
                        style={({ pressed }) => [
                          styles.secondaryButton,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={styles.retryLabel}>Open in YouTube</Text>
                      </Pressable>
                    </View>
                  </ScrollView>
                </View>
              ) : (
                <View style={[styles.errorOverlay, styles.errorCentered]}>
                  <MaterialIcons name="error-outline" size={32} color="#fff" />
                  <Text style={styles.errorText}>{displayError}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Retry playback"
                    onPress={retryPlayback}
                    style={({ pressed }) => [
                      styles.retryButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.retryLabel}>Retry</Text>
                  </Pressable>
                </View>
              )
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#000",
    overflow: "hidden",
  },
  fullContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  fullscreenContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
    elevation: 20,
  },
  miniContainer: {
    position: "absolute",
    right: MINI_MARGIN,
    bottom: TAB_BAR_HEIGHT + MINI_MARGIN,
    width: MINI_WIDTH,
    height: MINI_HEIGHT,
    zIndex: 30,
    elevation: 12,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  miniOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  miniControls: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 30,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 2,
    overflow: "hidden",
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.65,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  loadingText: {
    color: "#fff",
    fontSize: 13,
  },
  controlsLayer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 2,
  },
  topShadow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  bottomShadow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  shadowImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  flippedShadow: { transform: [{ scaleY: -1 }] },
  videoTitle: { color: "#fff", fontSize: 16, fontWeight: "600" },
  centerControls: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  centerPlaybackButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  seekArea: {
    height: 24,
    justifyContent: "center",
    marginBottom: 2,
  },
  seekTrack: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  seekBuffered: {
    position: "absolute",
    left: 0,
    top: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  seekFill: {
    position: "absolute",
    left: 0,
    top: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#fff",
  },
  seekThumb: {
    position: "absolute",
    top: 6,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#fff",
  },
  controlRow: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  controlSpacer: {
    flex: 1,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 2,
  },
  iconButtonCompact: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 2,
  },
  iconButtonActive: {
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  qualityButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  timeText: {
    color: "#fff",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  settingsBackdrop: {
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  settingsPanel: {
    position: "absolute",
    width: 230,
    maxWidth: "72%",
    borderRadius: 2,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    backgroundColor: "rgba(10,10,10,0.95)",
    overflow: "hidden",
  },
  panelHeader: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 12,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.18)",
  },
  panelTitle: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  panelClose: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  panelScroll: {
    flex: 1,
  },
  panelContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  settingText: {
    flex: 1,
    gap: 2,
  },
  settingLabel: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  settingHint: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 11,
  },
  panelError: {
    marginTop: 6,
    color: "#ff8791",
    fontSize: 11,
  },
  panelDivider: {
    height: 1,
    marginVertical: 8,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  qualityHeading: {
    marginBottom: 4,
    color: "rgba(255,255,255,0.65)",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  qualityOption: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "transparent",
  },
  qualityOptionSelected: {
    borderColor: "rgba(98,213,222,0.6)",
    backgroundColor: "rgba(8,119,125,0.3)",
  },
  qualityLabel: {
    color: "#fff",
    fontSize: 13,
  },
  qualityLabelSelected: {
    color: "#62D5DE",
    fontWeight: "600",
  },
  switchingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  switchingText: {
    color: "#fff",
    fontSize: 12,
  },
  skipFeedback: {
    position: "absolute",
    top: "42%",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.68)",
  },
  skipFeedbackText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  notice: {
    position: "absolute",
    left: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.78)",
  },
  noticeText: {
    color: "#fff",
    fontSize: 12,
    textAlign: "center",
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.88)",
  },
  errorCentered: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20,
  },
  errorScroll: {
    flex: 1,
  },
  errorContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  errorTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },
  errorText: {
    color: "#fff",
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
  },
  errorTips: {
    alignSelf: "stretch",
    maxWidth: 420,
    width: "100%",
    gap: 3,
    marginTop: 2,
  },
  errorTipsTitle: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 1,
  },
  errorTip: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 11,
    lineHeight: 15,
  },
  errorActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  retryButton: {
    marginTop: 2,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: "#62D5DE",
    backgroundColor: "#103235",
  },
  secondaryButton: {
    marginTop: 2,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  retryLabel: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
});
