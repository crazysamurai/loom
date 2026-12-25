import type { Video } from "../services/ytService";
import { Pressable, StyleSheet, Text } from "react-native";
import { shareHandler } from "../services/shareService";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useTheme } from "../settings/context";

export default function Share({ video }: { video: Video }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      style={({ pressed }) => [styles.button, { opacity: pressed ? 0.65 : 1 }]}
      onPress={async () => await shareHandler(video)}
    >
      <MaterialIcons name="share" size={16} color={theme.textMuted} />
      <Text style={[styles.label, { color: theme.textMuted }]}>Share</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: "row", alignItems: "center", gap: 4 },
  label: { fontSize: 14 },
});
