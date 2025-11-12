import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "../theme";

export default function ChecklistItem({
  label, done, onToggle,
}: { label: string; done: boolean; onToggle: () => void }) {
  return (
    <Pressable onPress={onToggle} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
      <View style={[styles.box, done && styles.boxOn]}>
        {done ? <Ionicons name="checkmark" size={18} color="white" /> : null}
      </View>
      <Text style={[styles.text, done && styles.textDone]}>{label}</Text>
    </Pressable>
  );
}

// const styles = StyleSheet.create({
//   row: { flexDirection: "row", alignItems: "center", padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: "white" },
//   box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: "#CBD5E1", marginRight: 12, alignItems: "center", justifyContent: "center", backgroundColor: "white" },
//   boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
//   text: { fontSize: 18, color: colors.text },
//   textDone: { color: "#94A3B8", textDecorationLine: "line-through" },
// });
const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: "white",
  },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    marginRight: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "white",
  },
  boxOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  text: {
    fontFamily: "Inter_400Regular",
    fontSize: 19,        // readable for older users
    color: colors.text,
    letterSpacing: 0.3,
  },
  textDone: {
    fontFamily: "Inter_400Regular",
    fontSize: 19,
    color: "#94A3B8",
    textDecorationLine: "line-through",
  },
});
