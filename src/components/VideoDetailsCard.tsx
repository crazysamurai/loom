import { Image, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../settings/context";
import { fetchVideoStats, type Video } from "../services/ytService";
import { useEffect, useState } from "react";
import { formatCount } from "../utils/formatCount";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Share from "./Share";
import { loadChannels } from "../storage/channels";

export default function VideoDetailsCard({ video }: { video: Video }) {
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
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.title, { color: theme.text }]}>{video.title}</Text>

      <View style={styles.channel}>
        {video.avatar ? (
          <Image source={{ uri: video.avatar }} style={styles.avatar} />
        ) : null}
        <View style={styles.channelText}>
          <Text style={[styles.channelName, { color: theme.text }]} numberOfLines={2}>
            {video.channelTitle}
          </Text>
          {handle ? <Text style={[styles.detail, { color: theme.textMuted }]} numberOfLines={1}>
            @{handle.replace(/^@/, "")}
          </Text> : null}
        </View>
      </View>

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
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 0,
    marginHorizontal: 20,
    marginVertical: 10,
    padding: 12,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: "700" },
  channel: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 0 },
  channelName: { fontSize: 15, fontWeight: "500", flexShrink: 1 },
  channelText: { flexShrink: 1, gap: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  item: { flexDirection: "row", alignItems: "center", gap: 4 },
  detail: { fontSize: 14 },
});
