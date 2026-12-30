import { StyleSheet, View, type ViewProps } from "react-native";
import { useTheme } from "../settings/context";

export default function PageView({ style, children, ...props }: ViewProps) {
  const theme = useTheme();
  return (
    <View style={[styles.page, { backgroundColor: theme.background }, style]} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
