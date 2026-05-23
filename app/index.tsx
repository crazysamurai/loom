import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";

export default function Index() {
  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.push("/subs")}>
        <Text>Channels</Text>
      </Pressable>
      <Pressable onPress={() => router.push("/feed")}>
        <Text>Feed</Text>
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    backgroundColor: "#DDDDDD",
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
