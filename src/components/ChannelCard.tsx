import { StyleSheet, Text, View, Image, Pressable } from "react-native";

export default function ChannelCard() {
  return (
    <View style={styles.card}>
      <View style={{ marginHorizontal: 10 }}>
        <Image
          source={{
            uri: "https://yt3.googleusercontent.com/OZXhQ0ekBJseGOgV00O0czWxMxp3cy1fKJ8KH5lh7FY9NOlx2elF6KraO-hISusYuHZQVz9f=s160-c-k-c0x00ffffff-no-rj",
          }}
          style={styles.profileImg}
        ></Image>
      </View>
      <View style={styles.metadata}>
        <Text style={styles.profileName}>Deshbhakt</Text>
        <Text style={styles.profileText}>@deshbhakt</Text>
        <Text style={styles.profileText}>6.65M subscribers</Text>
      </View>
      <View
        style={{
          //borderWidth: 2,
          height: 80,
          marginLeft: 10,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Pressable
          style={{
            borderWidth: 4,
            borderColor: "#AAAAAA",
            borderRadius: 100,
            height: 40,
            width: 40,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text style={{ fontWeight: "bold", fontSize: 24, textAlign: "center", color: "#AAAAAA" }}>
            X
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: "#FAFAFA",
    borderColor: "#AAAAAA",
    borderWidth: 4,
    borderRadius: 12,
    marginHorizontal: 20,
    height: 100,
    //justifyContent: "center",
    alignItems: "center",
  },
  profileName: {
    color: "#333333",
    fontSize: 24,
    fontWeight: "600",
  },
  channelCount: {
    color: "#F7BECC",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  profileImg: {
    borderRadius: 100,
    width: 80,
    height: 80,
  },
  profileText: {
    color: "#AAAAAA",
    fontSize: 16,
    fontWeight: "medium",
  },
  metadata: {
    //borderWidth: 2,
    flexDirection: "column",
    height: 80,
    width: "60%",
    justifyContent: "center",
  },
});
