import { StyleSheet, Text, View, Image, Pressable } from "react-native";
import { Colors } from "../colors";
import { useColorScheme } from "react-native";

type Props = {
  name: string;
  handle: string;
  subscribers: string;
  image: string;
  onRemove: () => void;
};

export default function ChannelCard({ name, handle, subscribers, image, onRemove }: Props) {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={{ marginHorizontal: 10 }}>
        <Image
          source={{
            uri: image,
          }}
          style={styles.profileImg}
        ></Image>
      </View>
      <View style={styles.metadata}>
        <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[styles.profileText, { color: theme.textMuted }]}>{handle}</Text>
        <Text style={[styles.profileText, { color: theme.textMuted }]}>{subscribers}</Text>
      </View>
      <View
        style={{
          // borderWidth: 2,
          height: 80,
          marginHorizontal: 10,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Pressable
          style={{
            borderWidth: 4,
            borderColor: theme.tabIconDefault,
            borderRadius: 100,
            height: 38,
            width: 38,
            justifyContent: "center",
            alignItems: "center",
          }}
          onPress={onRemove}
        >
          <Text
            style={{
              fontWeight: "bold",
              fontSize: 20,
              textAlign: "center",
              color: theme.tabIconDefault,
            }}
          >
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
    borderWidth: 4,
    borderRadius: 12,
    marginHorizontal: 20,
    marginVertical: 10,
    minHeight: 100,
    alignItems: "center",
  },
  profileName: {
    fontSize: 24,
    fontWeight: "600",
  },
  profileImg: {
    borderRadius: 100,
    width: 60,
    height: 60,
  },
  profileText: {
    fontSize: 16,
    fontWeight: "500",
  },
  metadata: {
    flex: 1,
    justifyContent: "center",
    marginHorizontal: 10,
  },
});
