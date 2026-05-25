import { Pressable, StyleSheet, Text, View, Image } from "react-native";
import type { Video } from "../services/ytService";
import { formatUploadDate } from "../utils/formatUploadDate";
import { router } from "expo-router";

type Props = {
  video: Video;
};

export default function ThumbnailCard({ video }: Props) {
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/player",
          params: {
            videoId: video.id,
          },
        })
      }
    >
      <View style={styles.card}>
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

          <View style={styles.metadata}>
            <Text style={styles.profileName} numberOfLines={2}>
              {video.title}
            </Text>
            <Text style={styles.profileText}>{video.channelTitle}</Text>
            <Text style={styles.profileText}>{formatUploadDate(video.publishedAt)}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "column",
    backgroundColor: "#FAFAFA",
    borderColor: "#AAAAAA",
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
    color: "#333333",
    fontSize: 18,
    fontWeight: "500",
  },
  profileImg: {
    borderRadius: 100,
    width: 60,
    height: 60,
    backgroundColor: "black",
    marginHorizontal: 10,
  },
  profileText: {
    color: "#AAAAAA",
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
