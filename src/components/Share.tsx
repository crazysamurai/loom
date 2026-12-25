import type { Video } from "../services/ytService";
import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { shareHandler } from "../services/shareService";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useTheme } from "../settings/context";

export default function Share({ video }: { video: Video }) {
  const theme = useTheme();
  const [shareFailed, setShareFailed] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        style={({ pressed }) => [styles.button, { opacity: pressed ? 0.65 : 1 }]}
        onPress={async () => {
          setShareFailed(false);
          try {
            await shareHandler(video);
          } catch {
            setShareFailed(true);
          }
        }}
      >
        <MaterialIcons name="share" size={16} color={theme.textMuted} />
        <Text style={[styles.label, { color: theme.textMuted }]}>Share</Text>
      </Pressable>
      {shareFailed && <Text accessibilityRole="alert" style={{ color: theme.textMuted }}>Could not share this video. Please try again.</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: "row", alignItems: "center", gap: 4 },
  label: { fontSize: 14 },
});
