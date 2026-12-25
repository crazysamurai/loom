import { StyleSheet, Text, View, Image, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../settings/context";
import GlassBackground from "./GlassBackground";
import { glassColor } from "../glassColor";
import { interfaceText } from "../typography";

type Props = {
  name: string;
  handle: string;
  subscribers: string;
  image: string;
  onRemove: () => void;
};

export default function ChannelCard({ name, handle, subscribers, image, onRemove }: Props) {
  const theme = useTheme();

  return (
    <View style={[styles.card, { borderColor: theme.border }]}>
      <GlassBackground />
      <View style={{ marginHorizontal: 10 }}>
        <Image
          source={{
            uri: image,
          }}
          style={[styles.profileImg, { borderColor: theme.border }]}
        ></Image>
      </View>
      <View style={styles.metadata}>
        <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[interfaceText.metadata, { color: theme.textMuted }]}>{handle}</Text>
        <Text style={[interfaceText.metadata, { color: theme.textMuted }]}>{subscribers}</Text>
      </View>
      <View
        style={{
          // borderWidth: 1,
          height: 80,
          marginHorizontal: 10,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name}`}
          style={{
            borderWidth: 1,
            borderColor: theme.border,
            backgroundColor: glassColor(theme.surfaceMuted),
            borderRadius: 0,
            height: 38,
            width: 38,
            justifyContent: "center",
            alignItems: "center",
          }}
          onPress={onRemove}
        >
          <Ionicons name="remove" size={24} color={theme.tabIconDefault} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 0,
    marginHorizontal: 20,
    marginVertical: 10,
    minHeight: 100,
    alignItems: "center",
  },
  profileName: {
    fontSize: 18,
    fontWeight: "600",
  },
  profileImg: {
    borderRadius: 0,
    width: 60,
    height: 60,
    borderWidth: 1,
  },
  profileText: {
    fontSize: 16,
    fontWeight: "500",
  },
  metadata: {
    flex: 1,
    justifyContent: "center",
    marginHorizontal: 10,
  },
});
