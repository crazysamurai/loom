import { StyleSheet, Text, View, Image } from "react-native";
import type { Video } from "../services/ytService";
import { formatUploadDate } from "../utils/formatUploadDate";

type Props = {
  video: Video;
};

export default function ThumbnailCard({ video }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.thumbnail}>
        <Image
          source={{
            uri: video.thumbnail,
          }}
          style={styles.thumbnail}
        ></Image>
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
          <Text style={styles.duration}>{video.formattedDuration}</Text>
        </View>
      </View>
    </View>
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
    // height: 220,
    width: "98%",
    aspectRatio: 16 / 9,
    marginVertical: 5,
    // borderWidth: 2,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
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
    fontSize: 16,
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
    marginEnd: 10,
  },
  duration: {
    // borderWidth: 2,
    fontWeight: "800",
  },
});
