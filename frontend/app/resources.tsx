import { useRouter } from "expo-router";
import * as React from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Card from "../components/Card";
import { DEFAULT_RESOURCES } from "../data/defaultResources";
import { Resource } from "../types/resources";

export default function ResourcesScreen() {
  const router = useRouter();
  const [items] = React.useState<Resource[]>(DEFAULT_RESOURCES);

  return (
    <ScrollView contentContainerStyle={s.container}>
      {/* Header */}
      <View style={s.headerRow}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={s.backText}>← Back</Text>
        </Pressable>
        <Text style={s.title}>Health & Wellness Resources</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={{ alignItems: "center", marginBottom: 12 }}>
        <Text style={s.lead}>Your guide to healthy, active, and connected living</Text>
        <Text style={s.sublead}>Evidence-based tips and links from reputable sources</Text>
      </View>

      {/* Responsive wrapping grid (like dashboard) */}
      <View style={s.grid}>
        {items.map((r) => (
          <Card key={r._id} style={s.card}>
            {/* Image */}
            {!!r.imageUrl && (
              <Image
                source={{ uri: r.imageUrl }}
                style={s.banner}
                resizeMode="cover"
                accessibilityLabel={r.title}
              />
            )}

            {/* Title + meta */}
            <Text style={s.h3}>{r.title}</Text>
            <View style={s.metaRow}>
              {!!r.source && <Text style={s.meta}>{r.source}</Text>}
              {!!r.category && r.category !== "Unknown" && (
                <View style={s.badge}>
                  <Text style={s.badgeText}>{r.category}</Text>
                </View>
              )}
            </View>

            {/* Summary */}
            {!!r.summary && <Text style={s.body}>{r.summary}</Text>}

            {/* CTA */}
            {!!r.url && (
              <Pressable
                style={s.cta}
                onPress={() => r.url && Linking.openURL(r.url)}
                accessibilityRole="button"
              >
                <Text style={s.ctaText}>Open resource</Text>
              </Pressable>
            )}
          </Card>
        ))}
      </View>

      {/* Footer disclaimer */}
      <Card style={[s.cardFull, s.disclaimer]}>
        <Text style={s.disclaimerTitle}>Health advice disclaimer</Text>
        <Text style={s.disclaimerBody}>
          These resources are for general information. Always consult your healthcare provider for
          advice tailored to you.
        </Text>
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  // Match dashboard: center content, max width, spacing
  container: { padding: 16, gap: 12, alignItems: "center" },

  headerRow: {
    width: "100%",
    maxWidth: 1100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  backText: { fontSize: 20, color: "#555" },
  title: { fontSize: 26, fontWeight: "800", textAlign: "center", flex: 1, color: "#111" },
  lead: { fontSize: 18, color: "#444", textAlign: "center" },
  sublead: { fontSize: 16, color: "#666", textAlign: "center" },

  /* Responsive grid (like dashboard columns) */
  grid: {
    width: "100%",
    maxWidth: 1100,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },

  /* Cards that wrap: 1 col on narrow, 2–3 cols on wide */
  card: {
    flexGrow: 1,
    flexBasis: 320,        // preferred width per card
    maxWidth: 360,         // prevents overly wide cards on desktop/tablet
    padding: 12,
    gap: 8,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },

  banner: { width: "100%", height: 120, borderRadius: 8, marginBottom: 8 },
  h3: { fontSize: 18, fontWeight: "700", color: "#111" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  meta: { fontSize: 12, color: "#555" },
  badge: { borderRadius: 999, backgroundColor: "#F3F4F6", paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, color: "#111" },
  body: { fontSize: 14, color: "#333" },
  cta: { alignSelf: "flex-start", backgroundColor: "#111827", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginTop: 4 },
  ctaText: { color: "#fff", fontWeight: "700" },

  /* Full-width card (e.g., disclaimer) */
  cardFull: {
    width: "100%",
    maxWidth: 1100,
    padding: 12,
    gap: 8,
    backgroundColor: "#fff",
    borderRadius: 8,
  },
  disclaimer: { backgroundColor: "#F5F3FF", borderColor: "#DDD6FE", borderWidth: 1, marginTop: 12 },
  disclaimerTitle: { fontSize: 16, fontWeight: "700", color: "#5B21B6", marginBottom: 4 },
  disclaimerBody: { fontSize: 14, color: "#5B21B6" },
});
