import { StyleSheet, View, FlatList, Image, Pressable } from "react-native";
import type { Channel } from "../storage/channels";
import { Colors } from "../colors";
import { useColorScheme } from "react-native";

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
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  return (
    <View style={{ paddingLeft: 10 }}>
      <FlatList
        horizontal
        data={channels}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Pressable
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
                borderWidth: 4,
                borderRadius: 100,
                justifyContent: "space-between",
                borderColor:
                  selectedChannelId === item.id ? theme.accent : "transparent",
              }}
            ></Image>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({});
