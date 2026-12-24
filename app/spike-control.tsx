import { useEvent, useEventListener } from "expo";
import type { File } from "expo-file-system";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { removeManifestFile, writeManifestFile } from "../src/spike/files";
import { buildDashManifest } from "../src/spike/manifest";
import type { MediaFormat } from "../src/spike/types";

const FIXTURE = "http://127.0.0.1:8765";

type Fixture = { durationSeconds: number; video: MediaFormat; audio?: MediaFormat };

const clock = (seconds: number) => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
};

export default function SpikeControl() {
  const insets = useSafeAreaInsets();
  const [attempt, setAttempt] = useState(0);
  const [fixture, setFixture] = useState<Fixture | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const player = useVideoPlayer(null, (instance) => {
    instance.loop = false;
    instance.timeUpdateEventInterval = 0.5;
  });
  const time = useEvent(player, "timeUpdate", {
    currentTime: 0, bufferedPosition: 0, currentLiveTimestamp: null, currentOffsetFromLive: null,
  });
  const status = useEvent(player, "statusChange", { status: player.status });
  const playing = useEvent(player, "playingChange", { isPlaying: player.playing });
  useEventListener(player, "playToEnd", () => {
    setCompleted(true);
    console.info("[spike-control] playback completed");
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let file: File | null = null;
    setError(null);
    setFixture(null);
    setCompleted(false);
    (async () => {
      try {
        const response = await fetch(`${FIXTURE}/metadata.json`, { signal: controller.signal });
        if (!response.ok) throw new Error(`Fixture server returned HTTP ${response.status}.`);
        const data = await response.json() as Fixture;
        if (!active) return;
        const xml = buildDashManifest(data);
        file = writeManifestFile(xml, "local-control");
        setFixture(data);
        await player.replaceAsync({ uri: file.uri, contentType: "dash" });
        if (active) player.play();
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : String(cause));
      }
    })();
    return () => {
      active = false;
      controller.abort();
      const oldFile = file;
      if (oldFile) setTimeout(() => removeManifestFile(oldFile), 1_000);
    };
  }, [attempt, player]);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
      <Text style={styles.title}>Local DASH control</Text>
      <VideoView player={player} nativeControls={false} contentFit="contain" style={styles.video} />
      <Text style={styles.text}>
        {clock(time.currentTime)} / {clock(fixture?.durationSeconds ?? 0)} · buffered {time.bufferedPosition < 0 ? "unknown" : clock(time.bufferedPosition)}
      </Text>
      <Text style={styles.text}>Status: {status.status} · {fixture?.audio ? "video + audio" : "video only"}</Text>
      {completed && <Text style={styles.text}>Playback completed</Text>}
      <Text style={styles.text}>{error ?? status.error?.message ?? ""}</Text>
      <View style={styles.actions}>
        <Pressable style={styles.button} onPress={() => playing.isPlaying ? player.pause() : player.play()}>
          <Text style={styles.text}>{playing.isPlaying ? "Pause" : "Play"}</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => setAttempt((value) => value + 1)}>
          <Text style={styles.text}>Reload fixture</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#111", paddingHorizontal: 16, gap: 12 },
  title: { color: "white", fontSize: 22, fontWeight: "600" },
  video: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "black" },
  text: { color: "white", fontSize: 15 },
  actions: { flexDirection: "row", gap: 12 },
  button: { borderWidth: 1, borderColor: "#777", padding: 12 },
});
