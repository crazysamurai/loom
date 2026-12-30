import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { Colors } from "../colors";
import type { ThemePreference } from "./preferences";

export default function StartupScreen({
  theme,
  retrying,
  onRetry,
}: {
  theme: ThemePreference;
  retrying: boolean;
  onRetry: () => void;
}) {
  const colors = Colors[theme];

  useEffect(() => {
    // The navigator has not mounted yet to hide the native splash screen.
    void SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        Couldn’t load settings
      </Text>
      <Text style={[styles.message, { color: colors.textMuted }]}>
        waves couldn’t access your saved preferences. Please try again.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: retrying, busy: retrying }}
        disabled={retrying}
        onPress={onRetry}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: pressed ? colors.surfaceMuted : colors.surface, borderColor: colors.border },
        ]}
      >
        {retrying ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          <Text style={[styles.buttonText, { color: colors.text }]}>Retry</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  message: { fontSize: 16, textAlign: "center" },
  button: { minWidth: 100, minHeight: 48, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  buttonText: { fontSize: 16, fontWeight: "600" },
});
