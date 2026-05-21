import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";

export default function Index() {
  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.push("/subs")}>
        <Text>Go to Subs Page</Text>
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FAFAFA",
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
