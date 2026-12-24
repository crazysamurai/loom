import { useEvent, useEventListener } from "expo";
import type { File } from "expo-file-system";
import { useLocalSearchParams } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import { StatusBar } from "expo-status-bar";
import {
  isPictureInPictureSupported,
  useVideoPlayer,
  VideoView,
  type VideoPlayer,
  type VideoTrack,
} from "expo-video";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { removeManifestFile, writeManifestFile } from "../src/spike/files";
import { selectFormats } from "../src/spike/formats";
import { buildDashManifest } from "../src/spike/manifest";
import type {
  FormatSelection,
  QualityOption,
} from "../src/spike/types";
import {
  extractStreams,
  type ExtractedStreams,
} from "../src/spike/youtube";

const DEFAULT_VIDEO_ID = "aqz-KE-bpKQ";
const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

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
      finish(() => reject(new Error("Timed out waiting for the source to load.")));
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

const formatClock = (seconds: number) => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const minutes = Math.floor(safe / 60);
  const remainder = Math.floor(safe % 60);
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
};

export default function SpikeScreen() {
  const params = useLocalSearchParams<{ v?: string | string[] }>();
  const requestedId = Array.isArray(params.v) ? params.v[0] : params.v;
  const videoId = requestedId?.trim() || DEFAULT_VIDEO_ID;
  const validVideoId = VIDEO_ID_PATTERN.test(videoId);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const normalVideoHeight = Math.min((width * 9) / 16, height * 0.4);

  const [fill, setFill] = useState(false);
  const [phase, setPhase] = useState("starting");
  const [error, setError] = useState<string | null>(null);
  const [streams, setStreams] = useState<ExtractedStreams | null>(null);
  const [selection, setSelection] = useState<FormatSelection | null>(null);
  const [selectedItag, setSelectedItag] = useState<number | null>(null);
  const [selectedAudioItag, setSelectedAudioItag] = useState<number | null>(null);
  const [switching, setSwitching] = useState(false);
  const [inPictureInPicture, setInPictureInPicture] = useState(false);
  const [orientationError, setOrientationError] = useState<string | null>(null);
  const [actualTrack, setActualTrack] = useState<VideoTrack | null>(null);

  const videoRef = useRef<VideoView>(null);
  const filesRef = useRef(new Set<File>());
  const activeFileRef = useRef<File | null>(null);
  const runIdRef = useRef(0);
  const mountedRef = useRef(true);
  const switchingRef = useRef(false);

  const player = useVideoPlayer(null, (instance) => {
    instance.loop = false;
    instance.staysActiveInBackground = true;
    instance.showNowPlayingNotification = true;
    instance.timeUpdateEventInterval = 0.5;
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

  useEventListener(player, "sourceLoad", ({ availableVideoTracks }) => {
    console.info("[spike] source loaded", {
      tracks: availableVideoTracks.map((track) => ({
        width: track.size.width,
        height: track.size.height,
        bitrate: track.bitrate,
      })),
    });
    setActualTrack(availableVideoTracks[0] ?? null);
  });
  useEventListener(player, "statusChange", ({ status, oldStatus, error }) => {
    if (status === "error") {
      console.error("[spike] playback error", {
        oldStatus,
        message: error?.message,
        phase,
        videoId,
        selectedItag,
        currentTime: player.currentTime,
        playing: player.playing,
      });
    }
  });
  useEventListener(player, "videoTrackChange", ({ videoTrack }) => {
    setActualTrack(videoTrack);
  });

  const pipSupported = useMemo(() => {
    try {
      return isPictureInPictureSupported();
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
      const files = [...filesRef.current];
      filesRef.current.clear();
      activeFileRef.current = null;
      setTimeout(() => files.forEach(removeManifestFile), 1_000);
    };
  }, []);

  useEffect(() => {
    setOrientationError(null);
    const target = fill
      ? ScreenOrientation.OrientationLock.LANDSCAPE
      : ScreenOrientation.OrientationLock.PORTRAIT_UP;
    ScreenOrientation.lockAsync(target).catch((orientationFailure) => {
      if (mountedRef.current) {
        setOrientationError(messageOf(orientationFailure));
      }
    });
  }, [fill]);

  useEffect(() => {
    return () => {
      ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP,
      ).catch(() => {});
    };
  }, []);

  useEffect(() => {
    const runId = ++runIdRef.current;
    let cancelled = false;
    switchingRef.current = false;
    setSwitching(false);
    setStreams(null);
    setSelection(null);
    setSelectedItag(null);
    setActualTrack(null);
    setError(null);

    for (const file of filesRef.current) {
      removeManifestFile(file);
    }
    filesRef.current.clear();
    activeFileRef.current = null;

    if (!validVideoId) {
      setPhase("error");
      setError(`"${videoId}" is not an 11-character YouTube video ID.`);
      return;
    }

    const isCurrent = () =>
      !cancelled && mountedRef.current && runIdRef.current === runId;

    setPhase("extracting streams");
    (async () => {
      try {
        const extracted = await extractStreams(videoId);
        if (!isCurrent()) return;

        const selectedFormats = selectFormats(extracted.media);
        const quality = selectedFormats.qualities[0];
        if (!quality) throw new Error("No playable quality was found.");

        setStreams(extracted);
        setSelection(selectedFormats);
        setPhase("resolving stream URLs");

        const [videoUrl, audioUrl] = await Promise.all([
          extracted.resolveUrl(quality.format),
          extracted.resolveUrl(selectedFormats.audio),
        ]);
        if (!isCurrent()) return;

        setPhase("writing manifest");
        const manifest = buildDashManifest({
          durationSeconds: extracted.media.durationSeconds,
          video: { ...quality.format, url: videoUrl },
          audio: { ...selectedFormats.audio, url: audioUrl },
        });
        console.info("[spike] DASH ranges", {
          video: {
            itag: quality.itag,
            init: quality.format.initRange,
            index: quality.format.indexRange,
          },
          audio: {
            itag: selectedFormats.audio.itag,
            init: selectedFormats.audio.initRange,
            index: selectedFormats.audio.indexRange,
          },
        });
        const file = writeManifestFile(manifest, videoId);
        filesRef.current.add(file);

        setPhase("loading source");
        await player.replaceAsync({ uri: file.uri, contentType: "dash" });
        await waitForSourceLoad(player);
        if (!isCurrent()) {
          filesRef.current.delete(file);
          removeManifestFile(file);
          return;
        }

        activeFileRef.current = file;
        setSelectedItag(quality.itag);
        setSelectedAudioItag(selectedFormats.audio.itag);
        setPhase("ready");
        player.currentTime = 0;
        player.play();
      } catch (extractionError) {
        if (!isCurrent()) return;
        setPhase("error");
        setError(messageOf(extractionError));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [player, validVideoId, videoId]);

  const selectedQuality =
    selection?.qualities.find((quality) => quality.itag === selectedItag) ??
    null;

  const switchQuality = async (
    quality: QualityOption,
    audioFormat = selection?.audios.find((audio) => audio.itag === selectedAudioItag) ?? selection?.audio,
  ) => {
    if (
      !streams ||
      !selection ||
      !audioFormat ||
      switchingRef.current ||
      (quality.itag === selectedItag && audioFormat.itag === selectedAudioItag)
    ) {
      return;
    }

    const runId = runIdRef.current;
    switchingRef.current = true;
    setSwitching(true);
    setError(null);
    let file: File | null = null;

    try {
      setPhase("resolving new streams");
      const [videoUrl, audioUrl] = await Promise.all([
        streams.resolveUrl(quality.format),
        streams.resolveUrl(audioFormat),
      ]);
      if (!mountedRef.current || runIdRef.current !== runId) return;

      setPhase("rewriting manifest");
      const manifest = buildDashManifest({
        durationSeconds: streams.media.durationSeconds,
        video: { ...quality.format, url: videoUrl },
        audio: { ...audioFormat, url: audioUrl },
      });
      file = writeManifestFile(manifest, videoId);
      filesRef.current.add(file);

      const resumeAt = player.currentTime;
      const wasPlaying = player.playing;
      if (wasPlaying) player.pause();
      setActualTrack(null);
      setPhase("loading new streams");
      await player.replaceAsync({ uri: file.uri, contentType: "dash" });
      await waitForSourceLoad(player);
      if (!mountedRef.current || runIdRef.current !== runId) {
        filesRef.current.delete(file);
        removeManifestFile(file);
        return;
      }

      player.currentTime = resumeAt;
      if (wasPlaying) player.play();
      else player.pause();

      const previous = activeFileRef.current;
      activeFileRef.current = file;
      if (previous && previous !== file) {
        filesRef.current.delete(previous);
        removeManifestFile(previous);
      }
      setSelectedItag(quality.itag);
      setSelectedAudioItag(audioFormat.itag);
      console.info("[spike] selected streams", { videoItag: quality.itag, audioItag: audioFormat.itag });
      setPhase("ready");
    } catch (switchError) {
      if (file) {
        filesRef.current.delete(file);
        removeManifestFile(file);
      }
      if (mountedRef.current) {
        setPhase("error");
        setError(`Stream switch failed: ${messageOf(switchError)}`);
      }
    } finally {
      switchingRef.current = false;
      if (mountedRef.current) setSwitching(false);
    }
  };

  const startPictureInPicture = async () => {
    try {
      await videoRef.current?.startPictureInPicture();
    } catch (pipError) {
      setError(`Picture-in-Picture failed: ${messageOf(pipError)}`);
    }
  };

  const videoError =
    statusEvent.status === "error"
      ? statusEvent.error?.message ?? "The player entered an error state."
      : null;

  const controls = (
    <View style={styles.controls}>
      <View style={styles.controlRow}>
        <Pressable
          accessibilityRole="button"
          disabled={selectedItag === null || switching}
          style={[
            styles.button,
            (selectedItag === null || switching) && styles.buttonDisabled,
          ]}
          onPress={() => (playingEvent.isPlaying ? player.pause() : player.play())}
        >
          <Text style={styles.buttonText}>
            {playingEvent.isPlaying ? "Pause" : "Play"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={[
            styles.button,
            (!pipSupported || selectedItag === null || switching) &&
              styles.buttonDisabled,
          ]}
          disabled={!pipSupported || selectedItag === null || switching}
          onPress={startPictureInPicture}
        >
          <Text style={styles.buttonText}>
            {inPictureInPicture ? "In PiP" : "Picture-in-Picture"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={[styles.button, fill && styles.buttonActive]}
          onPress={() => setFill((current) => !current)}
        >
          <Text style={styles.buttonText}>
            {fill ? "Exit fill" : "Fill screen"}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.qualityRow}
      >
        {selection?.qualities.map((quality) => {
          const selected = quality.itag === selectedItag;
          return (
            <Pressable
              key={quality.itag}
              accessibilityRole="button"
              disabled={switching}
              style={[
                styles.qualityButton,
                selected && styles.qualityButtonSelected,
                switching && styles.buttonDisabled,
              ]}
              onPress={() => switchQuality(quality)}
            >
              <Text style={styles.qualityText}>
                {quality.label} · {quality.width}×{quality.height}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.qualityRow}>
        {selection?.audios.map((audio, index) => {
          const selected = audio.itag === selectedAudioItag;
          return (
            <Pressable key={audio.itag} accessibilityRole="button" disabled={switching}
              style={[styles.qualityButton, selected && styles.qualityButtonSelected, switching && styles.buttonDisabled]}
              onPress={() => selectedQuality && switchQuality(selectedQuality, audio)}>
              <Text style={styles.qualityText}>{audio.mimeType} · {Math.round(audio.bitrate / 1000)} kbps{index === 0 ? " (best)" : ""}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Text style={styles.caption}>
        {formatClock(timeEvent.currentTime)} /{" "}
        {formatClock(streams?.media.durationSeconds ?? 0)}
        {switching ? " · switching quality…" : ""}
      </Text>
    </View>
  );

  const diagnostics = (
    <View style={styles.diagnostics}>
      <Text selectable style={styles.diagnosticText}>
        phase: {phase}
        {"\n"}video: {videoId}
        {streams ? ` — ${streams.title}` : ""}
        {"\n"}client: {streams?.client ?? "—"}
        {"\n"}formats:{" "}
        {selection
          ? `${selection.qualities.length} video / ${selection.audios.length} audio`
          : "not resolved"}
        {"\n"}qualities:{" "}
        {selection
          ? selection.qualities.map((quality) => quality.label).join(", ")
          : "—"}
        {"\n"}selected:{" "}
        {selectedQuality
          ? `${selectedQuality.width}×${selectedQuality.height} (itag ${selectedQuality.itag})`
          : "—"}
        {"\n"}audio itag: {selectedAudioItag ?? "—"}
        {"\n"}actual track:{" "}
        {actualTrack
          ? `${actualTrack.size.width}×${actualTrack.size.height}, ${actualTrack.mimeType ?? "unknown codec"}, ${actualTrack.bitrate ?? "?"} bps, ${actualTrack.frameRate ?? "?"} fps`
          : "—"}
        {"\n"}player: {statusEvent.status} ·{" "}
        {playingEvent.isPlaying ? "playing" : "paused"}
        {"\n"}buffered to: {timeEvent.bufferedPosition < 0
          ? "unknown"
          : formatClock(timeEvent.bufferedPosition)}
        {"\n"}PiP:{" "}
        {pipSupported
          ? inPictureInPicture
            ? "active"
            : "ready"
          : "unsupported on this device/build"}{" "}
        · fill: {fill ? "on" : "off"}
        {"\n"}orientation: {orientationError ?? (fill ? "landscape" : "portrait")}
        {"\n"}error: {error ?? videoError ?? "none"}
      </Text>
    </View>
  );

  return (
    <View style={styles.root}>
      <StatusBar hidden={fill} />
      <View
        style={[
          styles.videoFrame,
          fill
            ? styles.videoFrameFill
            : { top: insets.top + 8, height: normalVideoHeight },
        ]}
      >
        <VideoView
          ref={videoRef}
          style={StyleSheet.absoluteFill}
          player={player}
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture
          contentFit={fill ? "cover" : "contain"}
          onPictureInPictureStart={() => setInPictureInPicture(true)}
          onPictureInPictureStop={() => setInPictureInPicture(false)}
        />
      </View>

      <View
        pointerEvents="box-none"
        style={[
          styles.uiLayer,
          fill
            ? {
                ...StyleSheet.absoluteFillObject,
                paddingTop: insets.top + 8,
                paddingBottom: insets.bottom + 8,
                paddingHorizontal: 12,
              }
            : {
                paddingTop: insets.top + 8 + normalVideoHeight + 12,
                paddingBottom: insets.bottom + 8,
                paddingHorizontal: 12,
              },
        ]}
      >
        {fill ? (
          <View style={styles.fillHeader}>
            <Pressable
              accessibilityRole="button"
              style={styles.exitFillButton}
              onPress={() => setFill(false)}
            >
              <Text style={styles.buttonText}>Exit fill</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {controls}
            {diagnostics}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#000",
  },
  videoFrame: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "#000",
  },
  videoFrameFill: {
    top: 0,
    bottom: 0,
  },
  uiLayer: {
    flex: 1,
  },
  fillHeader: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  exitFillButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#62D5DE",
    backgroundColor: "#13545A",
  },
  controls: {
    gap: 8,
    padding: 10,
    borderRadius: 0,
    backgroundColor: "rgba(10,10,10,0.82)",
  },
  controlRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: "#344447",
    backgroundColor: "#121A1C",
  },
  buttonActive: {
    backgroundColor: "#13545A",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  qualityRow: {
    gap: 8,
    paddingRight: 8,
  },
  qualityButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: "#666",
  },
  qualityButtonSelected: {
    borderColor: "#62D5DE",
    backgroundColor: "#103235",
  },
  qualityText: {
    color: "#fff",
    fontSize: 12,
  },
  caption: {
    color: "#bbb",
    fontSize: 12,
  },
  diagnostics: {
    marginTop: 10,
    padding: 10,
    borderRadius: 0,
    backgroundColor: "rgba(10,10,10,0.78)",
  },
  diagnosticText: {
    color: "#e6e6e6",
    fontFamily: "monospace",
    fontSize: 11,
    lineHeight: 16,
  },
});
