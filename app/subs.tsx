import { StyleSheet, Text, View, Image, Pressable, ScrollView } from "react-native";
import ChannelCard from "../src/components/ChannelCard";
import AddChannelInput from "../src/components/AddChannelInput";
import { useState } from "react";

export default function subs() {
  const [channels, setChannels] = useState([
    {
      id: 1,
      name: "Deshbhakt",
      handle: "@deshbhakt",
      subscribers: "6.65M subscribers",
      image:
        "https://yt3.googleusercontent.com/OZXhQ0ekBJseGOgV00O0czWxMxp3cy1fKJ8KH5lh7FY9NOlx2elF6KraO-hISusYuHZQVz9f=s160-c-k-c0x00ffffff-no-rj",
    },
  ]);

  function addChannel(value: string) {
    const newChannel = {
      id: Date.now(),
      name: value,
      handle: value.startsWith("@") ? value : `@${value}`,

      subscribers: "Unknown subscribers",

      image: "",
    };

    setChannels([...channels, newChannel]);
  }

  function removeChannel(id: number) {
    const filteredChannels = channels.filter((channel) => channel.id !== id);

    setChannels(filteredChannels);
  }

  return (
    <View style={styles.container}>
      <AddChannelInput onAddChannel={addChannel} />
      {channels.map((channel) => (
        <ChannelCard
          key={channel.id}
          name={channel.name}
          handle={channel.handle}
          subscribers={channel.subscribers}
          image={channel.image}
          onRemove={() => removeChannel(channel.id)}
        />
      ))}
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
