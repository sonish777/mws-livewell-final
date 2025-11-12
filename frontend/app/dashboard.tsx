import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function Dashboard() {
  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Text style={styles.h1}>Your dashboard</Text>
        <Text style={styles.sub}>Coming soon — trends, results, and reminders.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16 },
  card: {
    width: "100%", maxWidth: 720, padding: 24, backgroundColor: "#fff",
    borderRadius: 18, borderWidth: 1, borderColor: "#E5E7EB", alignItems: "center",
  },
  h1: { fontSize: 28, fontWeight: "800", color: "#0F172A", textAlign: "center", marginBottom: 8 },
  sub: { fontSize: 16, color: "#334155", textAlign: "center" },
});
