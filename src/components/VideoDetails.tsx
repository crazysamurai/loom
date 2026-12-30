import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useTheme } from "../settings/context";
import { fetchVideoStats, type Video } from "../services/ytService";
import { useEffect, useState } from "react";
import { formatCount } from "../utils/formatCount";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Share from "./Share";
import { loadChannels } from "../storage/channels";

export default function VideoDetails({ video }: { video: Video }) {
  const theme = useTheme();
  const [stats, setStats] = useState<{ id: string; likeCount?: string; viewCount?: string } | null>(null);
  const [savedHandle, setSavedHandle] = useState<{ id: Video["channelId"]; handle: string } | null>(null);

  useEffect(() => {
    if (video.channelHandle) return;
    let active = true;
    loadChannels().then((channels) => {
      const channel = channels.find((item) => String(item.id) === String(video.channelId));
      if (active && channel?.handle) setSavedHandle({ id: video.channelId, handle: channel.handle });
    }).catch(() => {});
    return () => { active = false; };
  }, [video.channelId, video.channelHandle]);

  useEffect(() => {
    if (video.likeCount != null && video.viewCount != null) return;
    let active = true;
    fetchVideoStats(video.id)
      .then((result) => {
        if (active) setStats({ id: video.id, ...result });
      })
      .catch(() => {});
    return () => { active = false; };
  }, [video.id, video.likeCount, video.viewCount]);

  const currentStats = stats?.id === video.id ? stats : null;
  const likes = video.likeCount ?? currentStats?.likeCount;
  const views = video.viewCount ?? currentStats?.viewCount;
  const handle = video.channelHandle ?? (savedHandle?.id === video.channelId ? savedHandle?.handle : undefined);

  return (
    <View>
    <View style={styles.details}>
      {video.avatar ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${video.channelTitle} channel`}
          style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
          onPress={() =>
            router.push({
              pathname: "/channel",
              params: { channelId: String(video.channelId) },
            })
          }
        >
          <Image source={{ uri: video.avatar }} style={styles.avatar} />
        </Pressable>
      ) : null}
      <View style={styles.content}>
      <Text style={[styles.title, { color: theme.text }]}>{video.title}</Text>
      {handle ? <Text style={[styles.detail, { color: theme.textMuted }]} numberOfLines={1}>
        @{handle.replace(/^@/, "")}
      </Text> : null}
      <View style={styles.actions}>
        <View style={styles.item}>
          <MaterialIcons name="access-time-filled" size={16} color={theme.textMuted} />
          <Text style={[styles.detail, { color: theme.textMuted }]}>{video.publishedAtFormatted}</Text>
        </View>
        <View style={styles.item}>
          <MaterialIcons name="visibility" size={16} color={theme.textMuted} />
          <Text style={[styles.detail, { color: theme.textMuted }]}>{views != null ? formatCount(views) : "--"}</Text>
        </View>
        <View style={styles.item}>
          <MaterialIcons name="thumb-up" size={16} color={theme.textMuted} />
          <Text style={[styles.detail, { color: theme.textMuted }]}>{likes != null ? formatCount(likes) : "--"}</Text>
        </View>
        <Share video={video} />
      </View>
      </View>
    </View>
    <View style={[styles.separator, { backgroundColor: theme.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  details: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  separator: { height: 1, marginHorizontal: 20 },
  title: { fontSize: 16, fontWeight: "600" },
  avatar: { width: 56, height: 56, borderRadius: 0 },
  content: { flex: 1, gap: 6 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16 },
  item: { flexDirection: "row", alignItems: "center", gap: 4 },
  detail: { fontSize: 14 },
});
