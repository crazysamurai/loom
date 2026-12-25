import { glassColor } from "../glassColor";
import { Pressable, Text, View, StyleSheet } from "react-native";
import PageView from "./PageView";
import { useTheme } from "../settings/context";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

type Params = {
  retry: () => void;
  error: string;
};

export default function NetworkError({ retry, error }: Params) {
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
          name="signal-wifi-connected-no-internet-4"
          size={24}
          color={theme.tint}
        />
        <Text style={{ color: theme.text }}>Looks like you're offline</Text>

        <Pressable
          style={({ pressed }) => [styles.button, { backgroundColor: glassColor(pressed ? theme.surfaceMuted : theme.tabBar), borderColor: theme.border }]}
          onPress={retry}
        >
          <Text style={[styles.buttonText, { color: theme.text }]}>
            Try Again
          </Text>
        </Pressable>

        {error ? (
          <Text style={{ color: theme.tint, paddingVertical: 2 }}>{error}</Text>
        ) : null}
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
