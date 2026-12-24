import { FlatList, StyleSheet } from "react-native";
import ChannelCard from "../src/components/ChannelCard";
import AddChannelInput from "../src/components/AddChannelInput";
import { useState, useEffect } from "react";
import {
  Channel,
  loadChannels,
  saveChannels,
  validateChannelAddition,
} from "../src/storage/channels";
import { fetchChannelByhandle } from "../src/services/ytService";
import { formatCount } from "../src/utils/formatCount";
import { useSettings, useTheme } from "../src/settings/context";
import PageView from "../src/components/PageView";

export default function subs() {
  const theme = useTheme();
  const { preferences } = useSettings();

  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelsLoaded, setChannelsLoaded] = useState(false);
  const [error, setError] = useState("");

  //load channels upon app start
  useEffect(() => {
    async function fetchChannels() {
      try {
        const savedChannels = await loadChannels();
        if (savedChannels.length > 0) {
          setChannels(savedChannels);
        }
        setChannelsLoaded(true);
      } catch (err) {
        console.log(err);
      }
    }
    fetchChannels();
  }, []);

  //save channels to storage everytime it's updated
  useEffect(() => {
    if (!channelsLoaded) return;

    async function updateChannelsCache() {
      try {
        await saveChannels(channels);
      } catch (err) {
        console.log(err);
        return;
      }
    }
    updateChannelsCache();
  }, [channels, channelsLoaded]);

  async function addChannel(handle: string) {
    if (channels.length > 0) {
      for (let channel of channels) {
        if (channel.handle.toLowerCase() === handle.toLowerCase()) {
          setError("Channel already exists");
          return;
        }
      }
    }
    const limitError = validateChannelAddition(
      channels.length,
      preferences.maximumChannels,
    );
    if (limitError) {
      setError(limitError);
      return;
    }
    setError("");
    try {
      const channelData: Channel = await fetchChannelByhandle(handle);
      if (!channelData) return;
      const newChannel = {
        id: channelData.id,
        name: channelData.name,
        handle: `@${channelData.handle}`,

        subscribers: `${formatCount(channelData.subscribers)} Subscribers`,

        image: channelData.image,
        uploadsPlaylistId: channelData.uploadsPlaylistId,
      };

      setChannels([...channels, newChannel]);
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
  function removeChannel(id: number) {
    const filteredChannels = channels.filter((channel) => channel.id !== id);

    setChannels(filteredChannels);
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
  errorText: {
    color: "red",
    fontSize: 16,
  },
});
