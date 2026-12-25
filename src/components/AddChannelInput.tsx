import { glassColor } from "../glassColor";
import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../settings/context";

type Props = {
  onAddChannel: (input: string) => void;
  error: string;
  setError: (msg: string) => void;
};

export default function AddChannelInput({
  onAddChannel,
  error,
  setError,
}: Props) {
  const theme = useTheme();

  const [input, setInput] = useState("");
  const [focused, setFocused] = useState(false);

  function handleAdd() {
    const trimmed = input.trim();

    if (!trimmed) return;

    const regex = /^@[a-zA-Z0-9._-]{3,30}$/;

    if (!regex.test(trimmed)) {
      setError("Enter a valid YouTube handle");
      return;
    }

    setError("");

    onAddChannel(trimmed);

    setInput("");
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.text }]}>Add Channel</Text>

      <View style={styles.inputRow}>
      <TextInput
        placeholder="@ChannelHandle"
        placeholderTextColor={theme.textMuted}
        selectionColor={theme.accent}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        value={input}
        onChangeText={setInput}
        onSubmitEditing={handleAdd}
        style={[
          styles.input,
          {
            backgroundColor: glassColor(theme.inputBackground),
            borderColor: focused ? theme.accent : theme.border,
            color: theme.text,
          },
        ]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add channel"
        style={({ pressed }) => [styles.button, { backgroundColor: glassColor(pressed ? theme.surfaceMuted : theme.tabBar), borderColor: theme.border }]}
        onPress={handleAdd}
      >
        <Ionicons name="add" size={24} color={theme.text} />
      </Pressable>
      </View>
      {error ? <Text style={{ color: theme.error }}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 20,
  },

  label: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 12,
  },

  inputRow: {
    flexDirection: "row",
    gap: 8,
  },

  input: {
    flex: 1,
    borderRadius: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
  },

  button: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
});
