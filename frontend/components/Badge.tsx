import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "../theme";

export function StreakCard({ value }: { value: number }) {
  return (
    <View style={styles.card}>
      <Ionicons name="ribbon" size={28} color={colors.warning} />
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>Day Streak</Text>
      <Text style={styles.sub}>Keep up the great work!</Text>
    </View>
  );
}

export function Achievements() {
  return (
    <View style={[styles.card, { gap: 10 }]}>
      <Text style={styles.achTitle}>Your Achievements</Text>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Ionicons name="star" size={22} color="#F59E0B" />
        <Ionicons name="bar-chart" size={22} color="#94A3B8" />
        <Ionicons name="heart" size={22} color="#94A3B8" />
        <Ionicons name="trophy" size={22} color="#94A3B8" />
      </View>
      <Text style={styles.sub}>First Step • 7-Day Streak • Goal Getter • Perfect Week</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 16, alignItems: "center", },
  value: { fontSize: 42, fontWeight: "800", color: colors.text, marginTop: 4 },
  label: { fontSize: 18, color: colors.text, fontWeight: "700" },
  sub: { fontSize: 14, color: colors.subtext, textAlign: "center" },
  achTitle: { fontSize: 18, fontWeight: "500", color: colors.text },
});
