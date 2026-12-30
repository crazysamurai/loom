import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { glassColor } from "../glassColor";
import { useTheme, useThemePreference } from "../settings/context";
import { formatCount } from "../utils/formatCount";
import type { PlaylistDetails } from "./fetchPlaylistDetails";
import lightFade from "../../assets/banner-fade-light.png";
import darkFade from "../../assets/banner-fade-dark.png";

const BANNER_HEIGHT = 200;
const DETAILS_OVERLAP = 72;
const bannerFades = {
  light: lightFade,
  dark: darkFade,
};

function formatStat(value: string) {
  const trimmed = String(value ?? "").trim();
  return trimmed ? formatCount(trimmed) : "--";
}

type Props = {
  playlist: PlaylistDetails;
  onBack: () => void;
};

export default function PlaylistHeader({ playlist, onBack }: Props) {
  const theme = useTheme();
  const themePreference = useThemePreference();
  const videoCount = formatStat(playlist.videoCount);
  const secondary = playlist.channelHandle || playlist.channelName;

  return (
    <View style={styles.hero}>
      <View
        style={[
          styles.banner,
          { height: BANNER_HEIGHT, backgroundColor: theme.surfaceMuted },
        ]}
      >
        {playlist.cover ? (
          <Image
            source={{ uri: playlist.cover }}
            style={styles.bannerImage}
            resizeMode="cover"
          />
        ) : null}
        <Image
          source={bannerFades[themePreference]}
          style={styles.fade}
          resizeMode="stretch"
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={onBack}
        style={({ pressed }) => [
          styles.back,
          {
            borderColor: theme.border,
            backgroundColor: glassColor(theme.tabBar),
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <MaterialIcons name="arrow-back" size={22} color={theme.text} />
      </Pressable>

      <View
        style={[
          styles.details,
          { paddingTop: BANNER_HEIGHT - DETAILS_OVERLAP },
        ]}
      >
        <View style={styles.identity}>
          {playlist.channelImage ? (
            <Image
              source={{ uri: playlist.channelImage }}
              style={[styles.avatar, { borderColor: theme.border }]}
            />
          ) : (
            <View
              style={[
                styles.avatar,
                {
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceMuted,
                },
              ]}
            />
          )}
          <View style={styles.identityText}>
            <Text
              style={[styles.name, { color: theme.text }]}
              numberOfLines={2}
            >
              {playlist.title || "Playlist"}
            </Text>
            {secondary ? (
              <Text
                style={[styles.handle, { color: theme.textMuted }]}
                numberOfLines={1}
              >
                {secondary}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.stats}>
          <View
            accessibilityLabel={`${videoCount} Videos`}
            style={styles.stat}
          >
            <MaterialIcons
              name="video-library"
              size={16}
              color={theme.textMuted}
            />
            <Text style={[styles.statValue, { color: theme.text }]}>
              {videoCount}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              Videos
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    position: "relative",
  },
  banner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
  },
  bannerImage: {
    height: "100%",
  },
  fade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: 112,
  },
  back: {
    position: "absolute",
    top: 12,
    left: 20,
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  details: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  identity: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 12,
  },
  avatar: {
    width: 76,
    height: 76,
    borderWidth: 1,
  },
  identityText: {
    flex: 1,
    paddingBottom: 2,
  },
  name: {
    fontSize: 22,
    fontWeight: "700",
  },
  handle: {
    fontSize: 14,
    marginTop: 2,
  },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 18,
    rowGap: 6,
    marginTop: 14,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  statLabel: {
    fontSize: 14,
  },
});
