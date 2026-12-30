import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import GlassBackground from "../components/GlassBackground";
import { useTheme } from "../settings/context";
import { interfaceText } from "../typography";
import { formatCount } from "../utils/formatCount";
import type { ChannelPlaylist } from "./fetchChannelPlaylistsPage";

type Props = {
  playlist: ChannelPlaylist;
  onPress: () => void;
};

function countLabel(value: string) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return "--";
  const count = formatCount(trimmed);
  return count === "1" ? "1 video" : `${count} videos`;
}

export default function PlaylistCard({ playlist, onPress }: Props) {
  const theme = useTheme();

  return (
    <View style={[styles.card, { borderColor: theme.border }]}>
      <GlassBackground />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${playlist.title}`}
        style={({ pressed }) => [styles.open, { opacity: pressed ? 0.8 : 1 }]}
        onPress={onPress}
      >
        {playlist.cover ? (
          <Image
            source={{ uri: playlist.cover }}
            style={[styles.cover, { borderColor: theme.border }]}
          />
        ) : (
          <View
            style={[
              styles.cover,
              {
                borderColor: theme.border,
                backgroundColor: theme.surfaceMuted,
              },
            ]}
          />
        )}
        <View style={styles.metadata}>
          <Text
            style={[styles.name, { color: theme.text }]}
            numberOfLines={2}
          >
            {playlist.title || "Untitled playlist"}
          </Text>
          <Text style={[interfaceText.metadata, { color: theme.textMuted }]}>
            {countLabel(playlist.videoCount)}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderWidth: 1,
    borderRadius: 0,
    marginHorizontal: 20,
    marginVertical: 10,
  },
  open: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
    minHeight: 100,
  },
  cover: {
    width: 132,
    aspectRatio: 16 / 9,
    borderWidth: 1,
    borderRadius: 0,
  },
  metadata: {
    flex: 1,
    gap: 8,
  },
  name: {
    fontSize: 18,
    fontWeight: "600",
  },
});
