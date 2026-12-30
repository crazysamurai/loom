import GlassBackground from "./GlassBackground";
import { glassColor } from "../glassColor";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import type { Channel } from "../storage/channels";
import { useTheme } from "../settings/context";
import { interfaceText } from "../typography";
import CustomSlider from "./CustomSlider";
import ChannelFilter from "./ChannelFilter";
import wavesLogo from "../../assets/waves-gradient/frame-0.png";

type Props = {
  open: boolean;
  onToggle: () => void;
  maxDuration: number;
  setMaxDuration: (duration: number) => void;
  channels: Channel[];
  selectedChannelId: number | null;
  setSelectedChannelId: (id: number | null) => void;
};

export default function FeedFilters({
  open,
  onToggle,
  maxDuration,
  setMaxDuration,
  channels,
  selectedChannelId,
  setSelectedChannelId,
}: Props) {
  const theme = useTheme();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="About waves"
          onPress={() => router.push("/about")}
          style={styles.logoButton}
        >
          <Image
            source={wavesLogo}
            style={styles.logo}
            resizeMode="contain"
            accessible={false}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filters"
          accessibilityState={{ expanded: open }}
          onPress={onToggle}
          style={({ pressed }) => [
            styles.button,
            {
              borderColor: theme.border,
              backgroundColor: glassColor(pressed ? theme.surfaceMuted : theme.surface),
            },
          ]}
        >
          <MaterialIcons name="tune" size={20} color={theme.text} />
          <Text style={[interfaceText.label, { color: theme.text }]}>Filters</Text>
          <MaterialIcons
            name={open ? "expand-less" : "expand-more"}
            size={20}
            color={theme.text}
          />
        </Pressable>
      </View>
      {open && (
        <View
          style={[
            styles.filterCard,
            { borderColor: theme.border },
          ]}
        >
          <GlassBackground />
          <CustomSlider maxDuration={maxDuration} setMaxDuration={setMaxDuration} />
          <ChannelFilter
            channels={channels}
            selectedChannelId={selectedChannelId}
            setSelectedChannelId={setSelectedChannelId}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginVertical: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logoButton: {
    minWidth: 100,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    width: 92,
    height: 92 * (340 / 1400),
  },
  button: {
    alignSelf: "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  filterCard: {
    borderWidth: 1,
    borderRadius: 0,
    padding: 16,
    gap: 16,
    marginTop: 12,
  },
});
