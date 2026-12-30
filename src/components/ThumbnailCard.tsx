import { Pressable, StyleSheet, Text, View, Image } from "react-native";
import GlassBackground from "./GlassBackground";
import type { Video } from "../services/ytService";
import { router } from "expo-router";
import { useTheme } from "../settings/context";
import { memo } from "react";
import { interfaceText, monoFont } from "../typography";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { formatCount } from "../utils/formatCount";

type Props = {
  video: Video;
  flush?: boolean;
  playlist?: { id: string; title: string };
  nowPlaying?: boolean;
  onPress?: (video: Video) => void;
};

function ThumbnailCard({
  video,
  flush = false,
  playlist,
  nowPlaying = false,
  onPress,
}: Props) {
  const theme = useTheme();

  function handlePress() {
    if (nowPlaying) return;
    if (onPress) {
      onPress(video);
      return;
    }
    const params: Record<string, string> = {
      video: JSON.stringify(video),
    };
    if (playlist) {
      params.playlistId = playlist.id;
      params.playlistTitle = playlist.title;
    }
    router.push({
      pathname: "/player",
      params,
    });
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: nowPlaying, selected: nowPlaying }}
      disabled={nowPlaying}
      style={({ pressed }) => ({ opacity: pressed && !nowPlaying ? 0.8 : 1 })}
      onPress={handlePress}
    >
      <View
        style={[
          { borderColor: theme.border },
          styles.card,
          flush && styles.flush,
        ]}
      >
        <View style={styles.thumbnail}>
          <Image
            source={{
              uri: video.thumbnail,
            }}
            style={styles.thumbnailImage}
          ></Image>
          <Text style={styles.duration}>{video.formattedDuration}</Text>
        </View>
        <View style={[styles.about, { borderTopColor: theme.border }]}>
          <GlassBackground />
          <View style={[styles.metadata]}>
            <Text
              style={[styles.profileName, { color: theme.text }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {video.title}
            </Text>
            <Text style={[styles.detail, { color: theme.textMuted }]} numberOfLines={1}>
              {video.publishedAtFormatted}
            </Text>
            <View style={styles.stats}>
              <View style={styles.stat}>
                <MaterialIcons name="thumb-up" size={16} color={theme.textMuted} />
                <Text style={[styles.detail, { color: theme.textMuted }]}>{video.likeCount != null ? formatCount(video.likeCount) : "--"}</Text>
              </View>
              <View style={styles.stat}>
                <MaterialIcons name="visibility" size={16} color={theme.textMuted} />
                <Text style={[styles.detail, { color: theme.textMuted }]}>{video.viewCount != null ? formatCount(video.viewCount) : "--"}</Text>
              </View>
              {nowPlaying ? (
                <View
                  accessibilityLabel="Now playing"
                  style={[styles.nowPlaying, { borderColor: theme.accent }]}
                >
                  <MaterialIcons
                    name="play-arrow"
                    size={14}
                    color={theme.accent}
                  />
                  <Text style={[interfaceText.label, { color: theme.accent }]}>
                    Now playing
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

// useMemo = remember a value
// memo    = remember a component render
export default memo(ThumbnailCard);

const styles = StyleSheet.create({
  card: {
    flexDirection: "column",
    borderWidth: 1,
    borderRadius: 0,
    marginHorizontal: 20,
    marginVertical: 10,
    overflow: "hidden",
  },
  flush: {
    marginHorizontal: 0,
    marginVertical: 0,
  },
  thumbnail: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 0,
    overflow: "hidden",
    position: "relative",
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
    borderRadius: 0,
  },
  about: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "transparent",
    // borderWidth: 1,
    width: "100%",
  },
  profileName: {
    fontSize: 16,
    fontWeight: "600",
  },
  metadata: {
    gap: 6,
  },
  detail: { fontSize: 14 },
  stats: { flexDirection: "row", alignItems: "center", gap: 16 },
  stat: { flexDirection: "row", alignItems: "center", gap: 4 },
  nowPlaying: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  duration: {
    position: "absolute",
    right: 8,
    bottom: 8,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: monoFont,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 0,
    overflow: "hidden",
  },
});
