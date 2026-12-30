import { glassColor } from "../glassColor";
import { Pressable, Text, View, StyleSheet } from "react-native";
import PageView from "./PageView";
import { useTheme } from "../settings/context";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

type Props = {
  retry: () => void;
};

export default function FeedLoadError({ retry }: Props) {
  const theme = useTheme();

  return (
    <PageView>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
        }}
      >
        <MaterialIcons
          name="error-outline"
          size={24}
          color={theme.tint}
        />
        <Text style={{ color: theme.text }}>Something went wrong</Text>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: glassColor(
                pressed ? theme.surfaceMuted : theme.tabBar,
              ),
              borderColor: theme.border,
            },
          ]}
          onPress={retry}
        >
          <Text style={[styles.buttonText, { color: theme.text }]}>
            Try Again
          </Text>
        </Pressable>
      </View>
    </PageView>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    marginVertical: 12,
    borderRadius: 0,
    padding: 14,
    alignItems: "center",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
