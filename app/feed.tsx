import { StyleSheet, Text, View } from "react-native";
import ThumbnailCard from "../src/components/ThumbnailCard";
import { useState, useEffect } from "react";
import type { Channel } from "../src/storage/channels";
import { loadChannels } from "../src/storage/channels";
import { fetchUploads } from "../src/services/ytService";

const feed = () => {
  const [channels, setChannels] = useState<Channel[]>([]);

  //load channels upon app start
  useEffect(() => {
    async function fetchChannels() {
      const savedChannels = await loadChannels();
      if (savedChannels.length > 0) {
        setChannels(savedChannels);
      }
    }
    fetchChannels();
  }, []);

  //fetch uploaded videos everytime channel list changes
  useEffect(() => {
    if (channels.length === 0) return;
    for (let channel of channels) {
      // console.log(channel.uploadsPlaylistId);
      fetchUploads(channel.uploadsPlaylistId);
    }
  }, [channels]);

  return (
    <View style={{ flex: 1 }}>
      <ThumbnailCard />
    </View>
  );
};

export default feed;

const styles = StyleSheet.create({});
