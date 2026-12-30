import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useChannels } from "../channels/ChannelsProvider";
import { channelMembershipAction } from "../channels/channelList";
import { glassColor } from "../glassColor";
import { useSettings, useTheme } from "../settings/context";
import type { ChannelDetails } from "./fetchChannelDetails";

type Props = {
  details: ChannelDetails;
};

export default function ChannelMembershipButton({ details }: Props) {
  const theme = useTheme();
  const { preferences } = useSettings();
  const { channels, loaded, addChannelFromDetails, removeChannel } =
    useChannels();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isAdded = channels.some(
    (channel) => String(channel.id) === String(details.id),
  );
  const action = channelMembershipAction(
    isAdded,
    channels.length,
    preferences.maximumChannels,
  );
  const disabled = !loaded || busy || action.disabled;

  async function handlePress() {
    if (disabled) return;
    setBusy(true);
    setError("");
    try {
      if (isAdded) {
        await removeChannel(details.id);
      } else {
        const result = await addChannelFromDetails(details);
        if (result.status === "limit") {
          setError(result.message ?? "Maximum channels allowed");
        } else if (result.status === "duplicate") {
          setError("Channel already exists");
        }
      }
    } catch {
      setError(
        isAdded ? "Could not remove channel" : "Could not add channel",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={action.label}
        accessibilityState={{ disabled, busy }}
        disabled={disabled}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: glassColor(
              pressed ? theme.surfaceMuted : theme.tabBar,
            ),
            borderColor: theme.border,
            opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text style={[styles.label, { color: theme.text }]}>
          {action.label}
        </Text>
      </Pressable>
      {action.helper ? (
        <Text style={[styles.helper, { color: theme.textMuted }]}>
          {action.helper}
        </Text>
      ) : null}
      {error ? (
        <Text style={[styles.helper, { color: theme.error }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
    marginTop: 14,
    gap: 6,
  },
  button: {
    minHeight: 40,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
  },
  helper: {
    fontSize: 12,
  },
});
