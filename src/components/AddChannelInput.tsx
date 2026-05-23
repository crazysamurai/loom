import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";

type Props = {
  onAddChannel: (input: string) => void;
  error: string;
  setError: (msg: string) => void;
};

export default function AddChannelInput({ onAddChannel, error, setError }: Props) {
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
      <Text style={styles.label}>Add Channel</Text>

      <TextInput
        placeholder="@ChannelHandle"
        placeholderTextColor="#888"
        value={input}
        onChangeText={setInput}
        style={styles.input}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <Pressable style={styles.button} onPress={handleAdd}>
        <Text style={styles.buttonText}>Add</Text>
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
    color: "#222",
    marginBottom: 12,
  },

  input: {
    backgroundColor: "#E5E5E5",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 2,
    borderColor: "#A3A3A3",
  },

  button: {
    marginTop: 12,
    backgroundColor: "#222",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },

  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },

  errorText: {
    color: "red",
    fontSize: 16,
  },
});
