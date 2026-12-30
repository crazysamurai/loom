import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../settings/context";
import { interfaceText } from "../typography";

const TABS = [
  { key: "videos", label: "Videos", enabled: true },
  { key: "playlists", label: "Playlists", enabled: true },
  { key: "posts", label: "Posts", enabled: false },
] as const;

export type ChannelTab = "videos" | "playlists";

type Props = {
  activeTab: ChannelTab;
  onChange: (tab: ChannelTab) => void;
};

export default function ChannelTabs({ activeTab, onChange }: Props) {
  const theme = useTheme();

  return (
    <View style={[styles.sticky, { backgroundColor: theme.background }]}>
      <View style={[styles.tabs, { borderColor: theme.border }]}>
        {TABS.map((tab, index) => {
          const active = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
              accessibilityState={{
                selected: active,
                disabled: !tab.enabled,
              }}
              disabled={!tab.enabled}
              onPress={() => {
                if (tab.enabled) onChange(tab.key);
              }}
              style={({ pressed }) => [
                styles.tab,
                index > 0 && { borderLeftWidth: 1, borderLeftColor: theme.border },
                {
                  backgroundColor: active
                    ? theme.surfaceMuted
                    : pressed
                      ? theme.surfaceMuted
                      : "transparent",
                  opacity: tab.enabled ? 1 : 0.45,
                },
              ]}
            >
              <Text
                style={[
                  interfaceText.label,
                  { color: active ? theme.text : theme.textMuted },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sticky: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  tabs: {
    flexDirection: "row",
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
});
