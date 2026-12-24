import { View, FlatList, Image, Pressable, Text } from "react-native";
import type { Channel } from "../storage/channels";
import { useTheme } from "../settings/context";

type Props = {
  channels: Channel[];
  selectedChannelId: number | null;
  setSelectedChannelId: (id: number | null) => void;
};

export default function ChannelFilter({
  channels,
  selectedChannelId,
  setSelectedChannelId,
}: Props) {
  //theme
  const theme = useTheme();
  if (channels.length === 0) return null;

  return (
    <View style={{ borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 16 }}>
      <Text style={{ fontSize: 16, fontWeight: "600", color: theme.text, marginBottom: 12 }}>Channels</Text>
      <FlatList
        horizontal
        data={channels}
        showsHorizontalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ width: 8 }} />}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.name}
            accessibilityState={{ selected: selectedChannelId === item.id }}
            onPress={() => {
              if (selectedChannelId === item.id) {
                setSelectedChannelId(null);
              } else {
                setSelectedChannelId(item.id);
              }
            }}
          >
            <Image
              source={{ uri: item.image }}
              style={{
                height: 60,
                width: 60,
                borderWidth: selectedChannelId === item.id ? 4 : 1,
                borderRadius: 0,
                justifyContent: "space-between",
                borderColor:
                  selectedChannelId === item.id ? theme.accent : theme.border,
              }}
            ></Image>
          </Pressable>
        )}
      />
    </View>
  );
}
