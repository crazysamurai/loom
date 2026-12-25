import { Platform, StyleSheet } from "react-native";

export const monoFont = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
});

export const interfaceText = StyleSheet.create({
  label: {
    fontFamily: monoFont,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  metadata: {
    fontFamily: monoFont,
    fontSize: 12,
    letterSpacing: 0.3,
  },
});
