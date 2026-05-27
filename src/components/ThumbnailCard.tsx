import { Pressable, StyleSheet, Text, View, Image } from "react-native";
import type { Video } from "../services/ytService";
import { router } from "expo-router";
import { Colors } from "../colors";
import { useColorScheme } from "react-native";
import { memo } from "react";

type Props = {
  video: Video;
};

function ThumbnailCard({ video }: Props) {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/player",
          params: {
            video: JSON.stringify(video),
          },
        })
      }
    >
      <View style={[{ backgroundColor: theme.surface, borderColor: theme.border }, styles.card]}>
        <View style={styles.thumbnail}>
          <Image
            source={{
              uri: video.thumbnail,
            }}
            style={styles.thumbnailImage}
          ></Image>
          <Text style={styles.duration}>{video.formattedDuration}</Text>
        </View>
        <View style={styles.about}>
          <Image
            source={{
              uri: video.avatar,
            }}
            style={styles.profileImg}
          ></Image>

          <View style={[styles.metadata]}>
            <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={2}>
              {video.title}
            </Text>
            <Text style={[styles.profileText, { color: theme.textMuted }]}>
              {video.channelTitle}
            </Text>
            <Text style={[styles.profileText, { color: theme.textMuted }]}>
              {video.publishedAtFormatted}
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
    borderWidth: 4,
    borderRadius: 12,
    marginHorizontal: 20,
    marginVertical: 10,
    minHeight: 340,
    //justifyContent: "center",
    alignItems: "center",
  },
  thumbnail: {
    width: "98%",
    aspectRatio: 16 / 9,
    marginTop: 5,
    borderRadius: 6,
    overflow: "hidden",
    position: "relative",
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
    borderRadius: 6,
  },
  about: {
    height: 100,
    // borderWidth: 2,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
  },
  profileName: {
    fontSize: 18,
    fontWeight: "500",
  },
  profileImg: {
    borderRadius: 100,
    width: 60,
    height: 60,
    // backgroundColor: "black",
    marginHorizontal: 10,
  },
  profileText: {
    fontSize: 14,
    fontWeight: "500",
  },
  metadata: {
    // borderWidth: 2,
    flexDirection: "column",
    height: 80,
    width: "72%",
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
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: "hidden",
  },
});
