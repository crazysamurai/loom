import { Image, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../settings/context";
import type { Video } from "../services/ytService";
import { fetchVideoStats } from "../services/ytService";
import { useEffect, useState } from "react";
import { formatCount } from "../utils/formatCount";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Share from "./Share";
import { interfaceText } from "../typography";

type Props = { video: Video };
type Stats = {
  viewCount: string;
  likeCount: string;
  favoriteCount: string;
  commentCount: string;
};

export default function VideoDetailsCard({ video }: Props) {
  const theme = useTheme();

  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    async function loadStats() {
      const stats = await fetchVideoStats(video.id);
      setStats(stats);
      // console.log(JSON.stringify(stats, null, 2));
    }
    loadStats();
  }, [video.id]);

  const likes = stats?.likeCount ? formatCount(stats.likeCount) : "--";
  const views = stats?.viewCount ? formatCount(stats.viewCount) : "--";

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <Image
        source={{
          uri: video.avatar,
        }}
        style={[styles.profileImg, { borderColor: theme.border }]}
      />

      <View style={styles.metadata}>
        <Text
          style={[styles.profileName, { color: theme.text }]}
          numberOfLines={2}
        >
          {video.title}
        </Text>

        <View style={styles.stats}>
          <View style={styles.statItem}>
            <MaterialIcons
              name="access-time-filled"
              size={18}
              color={theme.tint}
            />
            <Text
              style={[styles.statText, { color: theme.textMuted }]}
              numberOfLines={1}
            >
              {video.publishedAtFormatted}
            </Text>
          </View>

          <View style={styles.statItem}>
            <MaterialIcons name="thumb-up" size={18} color={theme.tint} />
            <Text
              style={[styles.statText, { color: theme.textMuted }]}
              numberOfLines={1}
            >
              {likes}
            </Text>
          </View>

          <View style={styles.statItem}>
            <MaterialIcons name="visibility" size={18} color={theme.tint} />
            <Text
              style={[styles.statText, { color: theme.textMuted }]}
              numberOfLines={1}
            >
              {views}
            </Text>
          </View>
        </View>
        <Share video={video} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 0,
    marginHorizontal: 20,
    marginVertical: 10,
    minHeight: 112,
    alignItems: "center",
    padding: 12,
    columnGap: 12,
  },
  stats: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    columnGap: 10,
    marginTop: 10,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 4,
    flexShrink: 1,
  },
  statText: {
    ...interfaceText.metadata,
    fontSize: 13,
    fontWeight: "600",
  },
  profileName: {
    fontSize: 18,
    fontWeight: "600",
  },
  profileImg: {
    borderRadius: 0,
    width: 60,
    height: 60,
    borderWidth: 1,
  },
  metadata: {
    flex: 1,
    justifyContent: "center",
  },
});
