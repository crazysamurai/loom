import { StyleSheet, Text, View, Image, Pressable } from "react-native";

type Props = {
  name: string;
  handle: string;
  subscribers: string;
  image: string;
  onRemove: () => void;
};

export default function ChannelCard({ name, handle, subscribers, image, onRemove }: Props) {
  return (
    <View style={styles.card}>
      <View style={{ marginHorizontal: 10 }}>
        <Image
          source={{
            uri: image,
          }}
          style={styles.profileImg}
        ></Image>
      </View>
      <View style={styles.metadata}>
        <Text style={styles.profileName}>{name}</Text>
        <Text style={styles.profileText}>{handle}</Text>
        <Text style={styles.profileText}>{subscribers}</Text>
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
          onPress={onRemove}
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
    marginVertical: 10,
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
