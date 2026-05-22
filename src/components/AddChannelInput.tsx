import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";

type Props = {
  onAddChannel: (input: string) => void;
};

export default function AddChannelInput({ onAddChannel }: Props) {
  const [input, setInput] = useState("");

  function handleAdd() {
    if (!input.trim()) return;

    onAddChannel(input.trim());
    setInput("");
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Add Channel</Text>

      <TextInput
        placeholder="@handle or youtube channel link"
        placeholderTextColor="#888"
        value={input}
        onChangeText={setInput}
        style={styles.input}
      />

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
});
