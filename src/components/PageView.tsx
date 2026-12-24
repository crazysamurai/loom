import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../settings/context";

export default function PageView({ style, ...props }: any) {
  const theme = useTheme();

  return <View style={[{ flex: 1, backgroundColor: theme.background }, style]} {...props} />;
}

const styles = StyleSheet.create({});
