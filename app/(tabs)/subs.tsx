import { FlatList, StyleSheet } from "react-native";
import ChannelCard from "../../src/components/ChannelCard";
import AddChannelInput from "../../src/components/AddChannelInput";
import { useState } from "react";
import { router } from "expo-router";
import type { Channel } from "../../src/storage/channels";
import { useChannels } from "../../src/channels/ChannelsProvider";
import PageView from "../../src/components/PageView";

export default function subs() {
  const {
    channels,
    addChannelByHandle,
    removeChannel: removeStoredChannel,
  } = useChannels();

  const [error, setError] = useState("");

  async function addChannel(handle: string) {
    setError("");
    try {
      const result = await addChannelByHandle(handle);
      if (result.status === "duplicate") {
        setError("Channel already exists");
      } else if (result.status === "limit") {
        setError(result.message ?? "Maximum channels allowed");
      }
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.startsWith("Network")) {
          setError("No internet connection");
        } else {
          setError(err.message);
        }
      }
    }
  }

  async function removeChannel(id: Channel["id"]) {
    setError("");
    try {
      await removeStoredChannel(id);
    } catch {
      setError("Could not remove channel");
    }
  }

  return (
    <PageView style={styles.container}>
      <AddChannelInput
        onAddChannel={addChannel}
        error={error}
        setError={setError}
      />
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingBottom: 75,
        }}
        data={channels}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <ChannelCard
            name={item.name}
            handle={item.handle}
            subscribers={item.subscribers}
            image={item.image}
            onPress={() =>
              router.push({
                pathname: "/channel",
                params: { channelId: String(item.id) },
              })
            }
            onRemove={() => removeChannel(item.id)}
          />
        )}
      />
    </PageView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    rowGap: 20,
  },
});
