import { glassColor } from "../glassColor";
import { useRef } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { ChannelFeed } from "../feed/group";
import type { Channel } from "../storage/channels";
import { router } from "expo-router";
import { useTheme } from "../settings/context";
import { interfaceText } from "../typography";
import ThumbnailCard from "./ThumbnailCard";

type Props = {
  group: ChannelFeed;
  offsets: Map<Channel["id"], number>;
};

export default function ChannelFeedSection({ group, offsets }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const initialOffset = useRef(offsets.get(group.channel.id) ?? 0);
  const restored = useRef(initialOffset.current === 0);
  const { channel, videos } = group;

  function openChannel() {
    router.push({
      pathname: "/channel",
      params: { channelId: String(channel.id) },
    });
  }

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${channel.name}`}
        style={({ pressed }) => [styles.header, { opacity: pressed ? 0.8 : 1 }]}
        onPress={openChannel}
      >
        {channel.image ? <Image source={{ uri: channel.image }} style={styles.avatar} /> : null}
        <View style={styles.headerText}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>{channel.name}</Text>
          {channel.handle ? <Text style={[styles.detail, { color: theme.textMuted }]} numberOfLines={1}>{channel.handle}</Text> : null}
          {channel.subscribers ? <Text style={[styles.detail, { color: theme.textMuted }]} numberOfLines={1}>{channel.subscribers}</Text> : null}
        </View>
      </Pressable>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carousel}
        scrollEventThrottle={16}
        onContentSizeChange={() => {
          if (!restored.current) {
            scrollRef.current?.scrollTo({ x: initialOffset.current, animated: false });
            restored.current = true;
          }
        }}
        onScroll={(event) => {
          if (restored.current) offsets.set(channel.id, event.nativeEvent.contentOffset.x);
        }}
      >
        {videos.map((video) => (
          <View key={video.id} style={{ width: Math.max(1, width - 52) }}>
            <ThumbnailCard video={video} flush />
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View all videos from ${channel.name}`}
          style={({ pressed }) => [
            styles.viewAll,
            {
              backgroundColor: glassColor(
                pressed ? theme.surface : theme.surfaceMuted,
              ),
              borderColor: theme.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          onPress={openChannel}
        >
          <Text style={[interfaceText.label, { color: theme.text }]}>View all</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 18, marginBottom: 16 },
  header: { flexDirection: "row", alignItems: "center", marginHorizontal: 20, gap: 12, marginBottom: 14 },
  avatar: { width: 52, height: 52, borderRadius: 0 },
  headerText: { flex: 1 },
  name: { fontSize: 20, fontWeight: "700" },
  detail: { fontSize: 13 },
  carousel: { paddingHorizontal: 20, gap: 12, alignItems: "flex-start" },
  viewAll: { minWidth: 108, minHeight: 48, paddingHorizontal: 16, justifyContent: "center", alignItems: "center", alignSelf: "center", borderWidth: 1 },
});
