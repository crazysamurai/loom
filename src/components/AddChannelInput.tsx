import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { Colors } from "../colors";
import { useColorScheme } from "react-native";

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
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  const [input, setInput] = useState("");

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
      <Text style={[styles.label, { color: theme.title }]}>Add Channel</Text>

      <TextInput
        placeholder="@ChannelHandle"
        placeholderTextColor="#888"
        value={input}
        onChangeText={setInput}
        style={[
          styles.input,
          {
            backgroundColor: theme.inputBackground,
            borderColor: theme.tabIconDefault,
            color: theme.text,
          },
        ]}
      />
      {error ? <Text style={{ color: theme.tint }}>{error}</Text> : null}
      <Pressable
        style={[styles.button, { backgroundColor: theme.tabBar }]}
        onPress={handleAdd}
      >
        <Text style={[styles.buttonText, { color: theme.text }]}>Add</Text>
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
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12,
  },

  input: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 2,
  },

  button: {
    marginTop: 12,
    borderRadius: 14,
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
