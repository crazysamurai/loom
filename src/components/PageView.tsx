import { StyleSheet, Text, View } from "react-native";
import { Colors } from "../colors";
import { useColorScheme } from "react-native";

export default function PageView({ style, ...props }: any) {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  return <View style={[{ flex: 1, backgroundColor: theme.background }, style]} {...props} />;
}

const styles = StyleSheet.create({});
