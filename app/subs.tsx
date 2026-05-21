import { StyleSheet, Text, View, Image, Pressable, ScrollView } from "react-native";
import ChannelCard from "../src/components/ChannelCard";

export default function subs() {
  return (
    <View style={styles.container}>
      <ChannelCard />
      <ChannelCard />
      <ChannelCard />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    rowGap: 20,
    backgroundColor: "#DDDDDD",
  },
});
