import { glassColor } from "../../src/glassColor";
import { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, Link } from "expo-router";
import PageView from "../../src/components/PageView";
import {
  getDurationOptions,
  type Preferences,
} from "../../src/settings/preferences";
import { useSettings, useTheme } from "../../src/settings/context";
import {
  checkNetworkStatus,
  type NetworkStatus,
} from "../../src/services/netStatus";
import { loadChannels } from "../../src/storage/channels";
import { interfaceText } from "../../src/typography";

type PreferenceField = keyof Preferences;
const maxDurations = [90, 100, 120, 140, 160, 180];

export default function Settings() {
  const theme = useTheme();
  const { preferences, updatePreferences } = useSettings();
  const [errors, setErrors] = useState<
    Partial<Record<PreferenceField, string>>
  >({});
  const updateQueue = useRef(Promise.resolve());
  const [deviceStatus, setDeviceStatus] = useState<NetworkStatus>("Checking…");
  const [youtubeStatus, setYoutubeStatus] =
    useState<NetworkStatus>("Checking…");
  const [guidance, setGuidance] = useState<string>();
  const checkId = useRef(0);

  const checkStatus = useCallback(async () => {
    const currentCheck = ++checkId.current;
    setDeviceStatus("Checking…");
    setYoutubeStatus("Checking…");
    setGuidance(undefined);
    const result = await checkNetworkStatus();
    if (currentCheck !== checkId.current) return;
    setDeviceStatus(result.device.status);
    setYoutubeStatus(result.youtube.status);
    setGuidance(result.device.guidance ?? result.youtube.guidance);
  }, []);
  useFocusEffect(
    useCallback(() => {
      checkStatus();
    }, [checkStatus]),
  );

  async function update(
    field: PreferenceField,
    change: Parameters<typeof updatePreferences>[0],
  ) {
    const operation = updateQueue.current.then(async () => {
      setErrors((current) => ({ ...current, [field]: undefined }));
      let channelCount: number | undefined;
      if (field === "maximumChannels") {
        try {
          channelCount = (await loadChannels()).length;
        } catch (err) {
          setErrors((current) => ({
            ...current,
            maximumChannels:
              "Could not load your subscribed channels. Please try again.",
          }));
          return;
        }
      }
      const nextError = await updatePreferences(change, channelCount);
      if (nextError) {
        setErrors((current) => ({ ...current, [field]: nextError }));
      }
    });
    updateQueue.current = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation;
  }
  return (
    <PageView>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>Settings</Text>

        {/* Appearance section */}
        <Text style={[styles.section, { color: theme.title, borderTopColor: theme.border }]}>Appearance</Text>
        <View style={styles.row}>
          {(["light", "dark"] as const).map((value) => (
            <Choice
              key={value}
              label={value === "light" ? "Light" : "Dark"}
              selected={preferences.theme === value}
              onPress={() => update("theme", { theme: value })}
              theme={theme}
            />
          ))}
        </View>
        {errors.theme ? (
          <Text style={{ color: theme.error }}>{errors.theme}</Text>
        ) : null}

        {/* Feed section */}
        <Text style={[styles.section, { color: theme.title, borderTopColor: theme.border }]}>Feed</Text>
        <Text style={[styles.label, { color: theme.text }]}>
          Default duration
        </Text>
        <View style={styles.wrap}>
          {getDurationOptions(preferences.maximumDuration).map((value) => (
            <Choice
              key={value}
              label={`${value} min`}
              selected={preferences.defaultDuration === value}
              onPress={() =>
                update("defaultDuration", { defaultDuration: value })
              }
              theme={theme}
            />
          ))}
        </View>
        {errors.defaultDuration ? (
          <Text style={{ color: theme.error }}>{errors.defaultDuration}</Text>
        ) : null}
        <Text style={[styles.label, { color: theme.text }]}>
          Maximum duration
        </Text>
        <View style={styles.wrap}>
          {maxDurations.map((value) => (
            <Choice
              key={value}
              label={`${value} min`}
              selected={preferences.maximumDuration === value}
              onPress={() =>
                update("maximumDuration", { maximumDuration: value })
              }
              theme={theme}
            />
          ))}
        </View>
        {errors.maximumDuration ? (
          <Text style={{ color: theme.error }}>{errors.maximumDuration}</Text>
        ) : null}

        {/* Channels section */}
        <Text style={[styles.section, { color: theme.title, borderTopColor: theme.border }]}>Channels</Text>
        <SettingStepper
          label="Maximum channels"
          value={preferences.maximumChannels}
          min={1}
          max={15}
          onChange={(value) =>
            update("maximumChannels", { maximumChannels: value })
          }
          theme={theme}
        />
        {errors.maximumChannels ? (
          <Text style={{ color: theme.error }}>{errors.maximumChannels}</Text>
        ) : null}
        <SettingStepper
          label="Videos per channel"
          value={preferences.videosPerChannel}
          min={5}
          max={15}
          onChange={(value) =>
            update("videosPerChannel", { videosPerChannel: value })
          }
          theme={theme}
        />
        {errors.videosPerChannel ? (
          <Text style={{ color: theme.error }}>{errors.videosPerChannel}</Text>
        ) : null}

        {/* Connectivity section */}
        <Text style={[styles.section, { color: theme.title, borderTopColor: theme.border }]}>
          Connectivity
        </Text>
        <View style={styles.statusRow}>
          <View>
            <Text style={{ color: theme.text }}>Device: {deviceStatus}</Text>
            <Text style={{ color: theme.text }}>
              YouTube v3 API: {youtubeStatus}
            </Text>
            {guidance ? (
              <Text style={{ color: theme.accent }}>{guidance}</Text>
            ) : null}
          </View>
          <Choice
            label="Check again"
            selected={false}
            onPress={checkStatus}
            theme={theme}
          />
        </View>

        {/* Links */}
        <Link href="/about" asChild>
          <Pressable>
            <Text style={[styles.link, { color: theme.title }]}>
              About waves
            </Text>
          </Pressable>
        </Link>
      </ScrollView>
    </PageView>
  );
}

function Choice({
  label,
  selected,
  onPress,
  theme,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  theme: typeof import("../../src/colors").Colors.light;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.choice,
        {
          backgroundColor: glassColor(pressed || selected ? theme.surfaceMuted : theme.surface),
          borderColor: selected ? theme.accent : theme.border,
        },
      ]}
    >
      <Text style={[interfaceText.label, { color: selected ? theme.accent : theme.text }]}>{label}</Text>
    </Pressable>
  );
}
function SettingStepper({
  label,
  value,
  min,
  max,
  onChange,
  theme,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  theme: typeof import("../../src/colors").Colors.light;
}) {
  return (
    <View style={styles.stepper}>
      <Text style={{ color: theme.text }}>
        {label}: {value}
      </Text>
      <View style={styles.row}>
        <Choice
          label="−"
          selected={false}
          onPress={() => value > min && onChange(value - 1)}
          theme={theme}
        />
        <Choice
          label="+"
          selected={false}
          onPress={() => value < max && onChange(value + 1)}
          theme={theme}
        />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 100, gap: 12 },
  title: { fontSize: 28, fontWeight: "700" },
  section: { ...interfaceText.label, marginTop: 12, paddingTop: 12, borderTopWidth: 1 },
  label: { fontSize: 16, marginTop: 8 },
  row: { flexDirection: "row", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { borderRadius: 0, borderWidth: 1, minHeight: 44, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 12 },
  stepper: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  link: { fontSize: 16, paddingVertical: 8, fontWeight: "bold" },
});
