import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { interfaceText } from "../typography";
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
      <Text style={[interfaceText.label, styles.label, { color: theme.text }]}>Add Channel</Text>

      <TextInput
        placeholder="@ChannelHandle"
        placeholderTextColor={theme.textMuted}
        selectionColor={theme.accent}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        value={input}
        onChangeText={setInput}
        style={[
          styles.input,
          {
            backgroundColor: theme.inputBackground,
            borderColor: focused ? theme.accent : theme.border,
            color: theme.text,
          },
        ]}
      />
      {error ? <Text style={{ color: theme.error }}>{error}</Text> : null}
      <Pressable
        style={({ pressed }) => [styles.button, { backgroundColor: pressed ? theme.surfaceMuted : theme.tabBar, borderColor: theme.border }]}
        onPress={handleAdd}
      >
        <Text style={[styles.buttonText, interfaceText.label, { color: theme.text }]}>Add</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 20,
  },

  label: {
    marginBottom: 12,
  },

  input: {
    borderRadius: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
  },

  button: {
    borderWidth: 1,
    marginTop: 12,
    borderRadius: 0,
    paddingVertical: 14,
    alignItems: "center",
  },

  buttonText: {
    fontSize: 16,
    fontWeight: "600",
  },

  errorText: {
    color: "red",
    fontSize: 16,
  },
});
