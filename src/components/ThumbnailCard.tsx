import { StyleSheet, Text, View, Image } from "react-native";

export default function ThumbnailCard() {
  return (
    <View style={styles.card}>
      <View style={styles.thumbnail}>
        <Image
          source={{
            uri: "",
          }}
        ></Image>
      </View>
      <View style={styles.about}>
        <Image
          source={{
            uri: "",
          }}
          style={styles.profileImg}
        ></Image>

        <View style={styles.metadata}>
          <Text style={styles.profileName} numberOfLines={2}>
            James May Decorates A 50ft Christmas Tree! | Man Lab Christmas Special
          </Text>
          <Text style={styles.profileText}>channel name</Text>
          <Text style={styles.profileText}>Time posted</Text>
          <Text style={styles.duration}>22:34</Text>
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
    width: "100%",
    aspectRatio: 16 / 9,
    marginVertical: 5,
    // borderWidth: 2,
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
    fontSize: 16,
    fontWeight: "500",
  },
  profileImg: {
    borderRadius: 100,
    width: 80,
    height: 80,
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
