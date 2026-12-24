import { Pressable, StyleSheet, Text, View, Image } from "react-native";
import type { Video } from "../services/ytService";
import { router } from "expo-router";
import { useTheme } from "../settings/context";
import { memo } from "react";
import { interfaceText, monoFont } from "../typography";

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
          { backgroundColor: theme.surface, borderColor: theme.border },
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
          <Image
            source={{
              uri: video.avatar,
            }}
            style={[styles.profileImg, { borderColor: theme.border }]}
          ></Image>

          <View style={[styles.metadata]}>
            <Text
              style={[styles.profileName, { color: theme.text }]}
              numberOfLines={2}
            >
              {video.title}
            </Text>
            <Text style={[interfaceText.metadata, { color: theme.textMuted }]} numberOfLines={1}>
              {video.channelTitle} · {video.publishedAtFormatted}
            </Text>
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
    minHeight: 84,
    paddingVertical: 10,
    paddingRight: 12,
    borderTopWidth: 1,
    borderTopColor: "transparent",
    // borderWidth: 1,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
  },
  profileName: {
    fontSize: 18,
    fontWeight: "500",
  },
  profileImg: {
    borderRadius: 0,
    width: 44,
    height: 44,
    borderWidth: 1,
    // backgroundColor: "black",
    marginHorizontal: 10,
  },
  profileText: {
    fontSize: 14,
    fontWeight: "500",
  },
  metadata: {
    // borderWidth: 1,
    flexDirection: "column",
    height: 80,
    flex: 1,
    justifyContent: "center",
    // marginEnd: 10,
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
