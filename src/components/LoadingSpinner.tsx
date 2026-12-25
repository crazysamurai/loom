import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useTheme } from "../settings/context";

export default function LoadingSpinner() {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <ActivityIndicator
        accessibilityRole="progressbar"
        accessibilityLabel="Loading"
        size="large"
        color={theme.accent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
