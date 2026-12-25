import { glassColor } from "../glassColor";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View } from "react-native";
import { useTheme, useThemePreference } from "../settings/context";

export default function GlassBackground() {
  const theme = useTheme();
  const dark = useThemePreference() === "dark";

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Experimental Android blur can crash when drawing scrolling lists. */}
      {Platform.OS !== "android" && (
        <BlurView tint={dark ? "dark" : "light"} intensity={dark ? 35 : 60} style={StyleSheet.absoluteFill} />
      )}
      <View style={[StyleSheet.absoluteFill, {
        backgroundColor: dark
          ? glassColor(theme.surface)
          : Platform.OS === "android" ? "rgba(220, 234, 235, 0.80)" : "rgba(231, 241, 242, 0.55)",
      }]} />
    </View>
  );
}
