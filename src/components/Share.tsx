import { Video } from "../services/ytService";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { shareHandler } from "../services/shareService";
import { MaterialIcons } from "@expo/vector-icons";
import { useTheme } from "../settings/context";

export default function Share(props: { video: Video }) {
  const theme = useTheme();
  return (
    <View>
      <Pressable onPress={async () => await shareHandler(props.video)}>
        <View style={styles.controls}>
          <View style={styles.controlItem}>
            <MaterialIcons name="share" size={18} color={theme.share} />
            <Text
              style={[styles.statText, { color: theme.textMuted }]}
              numberOfLines={1}
            >
              Share
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    columnGap: 10,
    marginTop: 10,
  },
  controlItem: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 4,
    flexShrink: 1,
  },
  statText: {
    fontSize: 13,
    fontWeight: "600",
  },
  profileName: {
    fontSize: 18,
    fontWeight: "600",
  },
  profileImg: {
    borderRadius: 100,
    width: 60,
    height: 60,
  },
  metadata: {
    flex: 1,
    justifyContent: "center",
  },
});
