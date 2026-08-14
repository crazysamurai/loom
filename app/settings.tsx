import { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, Link } from "expo-router";
import { getNetworkStateAsync } from "expo-network";
import PageView from "../src/components/PageView";
import { getDurationOptions } from "../src/settings/preferences";
import { useSettings, useTheme } from "../src/settings/context";
import { ytApiStatus } from "../src/services/netStatus";

type Status = "Checking…" | "Available" | "Unavailable";
const maxDurations = [90, 100, 120, 140, 160, 180];

async function withTimeout<T>(task: Promise<T>, timeout = 10000): Promise<T> {
  return Promise.race([
    task,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), timeout),
    ),
  ]);
}

export default function Settings() {
  const theme = useTheme();
  const { preferences, updatePreferences } = useSettings();
  const [error, setError] = useState("");
  const updateQueue = useRef(Promise.resolve());
  const [deviceStatus, setDeviceStatus] = useState<Status>("Checking…");
  const [youtubeStatus, setYoutubeStatus] = useState<Status>("Checking…");

  const checkStatus = useCallback(async () => {
    setDeviceStatus("Checking…");
    setYoutubeStatus("Checking…");
    let online = false;
    try {
      online =
        (await withTimeout(getNetworkStateAsync())).isInternetReachable ===
        true;
    } catch {
      online = false;
    }
    setDeviceStatus(online ? "Available" : "Unavailable");
    if (!online) {
      setYoutubeStatus("Unavailable");
      return;
    }
    try {
      const available = await withTimeout(ytApiStatus());
      setYoutubeStatus(available ? "Available" : "Unavailable");
    } catch {
      setYoutubeStatus("Unavailable");
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      checkStatus();
    }, [checkStatus]),
  );

  async function update(change: Parameters<typeof updatePreferences>[0]) {
    const operation = updateQueue.current.then(async () => {
      setError("");
      const nextError = await updatePreferences(change);
      if (nextError) setError(nextError);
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
        <Text style={[styles.section, { color: theme.title }]}>Appearance</Text>
        <View style={styles.row}>
          {(["light", "dark"] as const).map((value) => (
            <Choice
              key={value}
              label={value === "light" ? "Light" : "Dark"}
              selected={preferences.theme === value}
              onPress={() => update({ theme: value })}
              theme={theme}
            />
          ))}
        </View>
        <Text style={[styles.section, { color: theme.title }]}>Feed</Text>
        <SettingStepper
          label="Videos per channel"
          value={preferences.videosPerChannel}
          min={5}
          max={15}
          onChange={(value) => update({ videosPerChannel: value })}
          theme={theme}
        />
        <Text style={[styles.label, { color: theme.text }]}>
          Default duration
        </Text>
        <View style={styles.wrap}>
          {getDurationOptions(preferences.maximumDuration).map((value) => (
            <Choice
              key={value}
              label={`${value} min`}
              selected={preferences.defaultDuration === value}
              onPress={() => update({ defaultDuration: value })}
              theme={theme}
            />
          ))}
        </View>
        <Text style={[styles.label, { color: theme.text }]}>
          Maximum duration
        </Text>
        <View style={styles.wrap}>
          {maxDurations.map((value) => (
            <Choice
              key={value}
              label={`${value} min`}
              selected={preferences.maximumDuration === value}
              onPress={() => update({ maximumDuration: value })}
              theme={theme}
            />
          ))}
        </View>
        <SettingStepper
          label="Maximum channels"
          value={preferences.maximumChannels}
          min={1}
          max={15}
          onChange={(value) => update({ maximumChannels: value })}
          theme={theme}
        />
        {error ? <Text style={{ color: theme.error }}>{error}</Text> : null}
        <Text style={[styles.section, { color: theme.title }]}>
          Connectivity
        </Text>
        <Text style={{ color: theme.text }}>Device: {deviceStatus}</Text>
        <Text style={{ color: theme.text }}>YouTube: {youtubeStatus}</Text>
        <Pressable onPress={checkStatus}>
          <Text style={[styles.link, { color: theme.title }]}>Check again</Text>
        </Pressable>
        <Link href="/about" asChild>
          <Pressable>
            <Text style={[styles.link, { color: theme.title }]}>About</Text>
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
  theme: typeof import("../src/colors").Colors.light;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.choice,
        { backgroundColor: selected ? theme.tabBar : theme.surfaceMuted },
      ]}
    >
      <Text style={{ color: theme.text }}>{label}</Text>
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
  theme: typeof import("../src/colors").Colors.light;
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
  section: { fontSize: 18, fontWeight: "600", marginTop: 12 },
  label: { fontSize: 16, marginTop: 8 },
  row: { flexDirection: "row", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  stepper: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  link: { fontSize: 16, paddingVertical: 8, fontWeight: "bold" },
});
