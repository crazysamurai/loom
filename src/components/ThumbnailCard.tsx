import { Pressable, StyleSheet, Text, View, Image } from "react-native";
import GlassBackground from "./GlassBackground";
import type { Video } from "../services/ytService";
import { router } from "expo-router";
import { useTheme } from "../settings/context";
import { memo } from "react";
import { monoFont } from "../typography";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { formatCount } from "../utils/formatCount";

type Props = {
  video: Video;
  flush?: boolean;
};

function ThumbnailCard({ video, flush = false }: Props) {
  const theme = useTheme();

  return (
    <Pressable
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      onPress={() =>
        router.push({
          pathname: "/player",
          params: {
            video: JSON.stringify(video),
          },
        })
      }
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
  stats: { flexDirection: "row", gap: 16 },
  stat: { flexDirection: "row", alignItems: "center", gap: 4 },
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
