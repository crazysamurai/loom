import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { glassColor } from "../glassColor";
import { useTheme } from "../settings/context";
import { interfaceText } from "../typography";
import type { FeedBanner as FeedBannerKind } from "../feed/controller";

type Props = {
  banner: Exclude<FeedBannerKind, null>;
  unseenCount: number;
  onPress: () => void;
};

export default function FeedBanner({ banner, unseenCount, onPress }: Props) {
  const theme = useTheme();

  const copy =
    banner === "offline"
      ? "You're offline"
      : banner === "error"
        ? "Couldn't refresh — tap to retry"
        : `${unseenCount} new video${unseenCount === 1 ? "" : "s"} — tap to refresh`;
  const icon =
    banner === "offline"
      ? "cloud-off"
      : banner === "error"
        ? "error-outline"
        : "refresh";

  const content = (
    <View style={styles.content}>
      <MaterialIcons name={icon} size={18} color={theme.text} />
      <Text style={[interfaceText.label, styles.text, { color: theme.text }]}>
        {copy}
      </Text>
    </View>
  );

  if (banner === "offline") {
    return (
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.banner,
          {
            backgroundColor: glassColor(theme.tabBar),
            borderColor: theme.border,
          },
        ]}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.banner,
        {
          backgroundColor: glassColor(
            pressed ? theme.surfaceMuted : theme.tabBar,
          ),
          borderColor: theme.border,
        },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    borderBottomWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  text: {
    textAlign: "center",
  },
});
