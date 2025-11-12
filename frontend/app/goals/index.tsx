import { Link, useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import Card from "../../components/Card";
import { api } from "../../lib/api"; // use api helper
import { selectSuggestions } from "../../lib/goals";
import { store } from "../../lib/storage";
import { colors, radius } from "../../theme";

const systemFont =
  Platform.select({
    ios: "System",
    android: "sans-serif",
    web: "system-ui",
  }) || undefined;

type Suggestion = {
  _id: string;
  title: string;
  description: string;
  category: string;
  target_value?: string;
  target_unit?: string;
  frequency?: string;
  difficulty_level?: string;
  selected?: boolean;
};

export default function Goals() {

  const router = useRouter();
  const [items, setItems] = React.useState<Suggestion[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [minRequired, setMinRequired] = React.useState<number>(0);
  const [message, setMessage] = React.useState<string>("");

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await api.get<{
          suggestions: Suggestion[];
          minimum_required?: number;
          message?: string;
        }>("/onboarding/goals/suggestions");

        if (!mounted) return;
        const local = new Set(store.get<string[]>("goals", []));
        const merged = res.suggestions.map((d) => ({
          ...d,
          selected: typeof d.selected === "boolean" ? d.selected : local.has(d._id),
        }));

        setItems(merged);
        setMinRequired(res.minimum_required || 0);
        setMessage(res.message || "");
        setError(null);
      } catch (e: any) {
        setError(e?.message || "Failed to load goals");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  function toggle(id: string) {
    setItems((prev) =>
      prev.map((it) => (it._id === id ? { ...it, selected: !it.selected } : it))
    );
  }

  async function save() {
    if (!items) return;
    const selectedIds = items.filter((i) => i.selected).map((i) => i._id);
    if (minRequired && selectedIds.length < minRequired) return;

    setSaving(true);
    try {
      await selectSuggestions(selectedIds);
      store.set("goals:selectedIds", selectedIds);
      router.replace("/home");
    } catch (e) {
      console.log("Save goals failed", e);
    } finally {
      setSaving(false);
    }
  }

  const selectedCount = items.filter((i) => i.selected).length;
  const canProceed = selectedCount >= (minRequired || 0);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
      <Text style={styles.h1}>Your Goal Suggestions</Text>
      {message ? <Text style={styles.h2}>{message}</Text> : null}

      {loading && (
        <View style={{ padding: 16, alignItems: "center" }}>
          <ActivityIndicator />
          <Text style={styles.h2}>Loading goals…</Text>
        </View>
      )}

      {error && (
        <Card style={{ width: "100%", maxWidth: 1040 }}>
          <Text style={{ color: "#b91c1c" }}>{error}</Text>
          <Text style={{ color: colors.subtext, marginTop: 4 }}>
            You can still pick goals and save locally.
          </Text>
        </Card>
      )}

      <View style={styles.grid}>
        {items.map((g) => {
          const on = !!g.selected;
          return (
            <Pressable
              key={g._id}
              onPress={() => toggle(g._id)}
              style={[styles.goal, on && styles.goalOn]}
            >
              <Text style={[styles.pill, pillStyle(g.category)]}>
                {g.category || "General"}
              </Text>
              <Text style={styles.gTitle}>{g.title}</Text>
              <Text style={styles.gDesc}>{g.description}</Text>
              <View style={{ height: 8 }} />
              <Text style={styles.metaLine}>
                {[
                  g.frequency && `• ${g.frequency}`,
                  g.target_value &&
                  g.target_unit &&
                  `• ${g.target_value} ${g.target_unit}`,
                  g.difficulty_level && `• ${g.difficulty_level}`,
                ]
                  .filter(Boolean)
                  .join("  ")}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={{ color: colors.subtext, marginVertical: 10 }}>
        Selected {selectedCount} / {minRequired || items.length} required
      </Text>

      <Pressable
        style={[
          styles.cta,
          (!canProceed || saving) && { opacity: 0.6 },
        ]}
        onPress={save}
        disabled={!canProceed || saving}
      >
        <Text style={styles.ctaText}>
          {saving
            ? "Saving…"
            : canProceed
              ? "Let’s Get Started!"
              : `Select at least ${minRequired}`}
        </Text>
      </Pressable>

      <Link href="/home" asChild style={{ marginTop: 10 }}>
        <Text style={{ color: colors.indigo, fontWeight: "700" }}>Skip for now</Text>
      </Link>
    </ScrollView>
  );
}

function pillStyle(cat?: string) {
  switch ((cat || "").toLowerCase()) {
    case "activity":
    case "physical":
      return { backgroundColor: "#ECFDF5", color: "#065F46" };
    case "diet":
    case "nutrition":
      return { backgroundColor: "#FFF7ED", color: "#9A3412" };
    case "vaccination":
      return { backgroundColor: "#EEF2FF", color: "#3730A3" };
    case "mental":
      return { backgroundColor: "#FDF2F8", color: "#9D174D" };
    case "social":
      return { backgroundColor: "#EFF6FF", color: "#1D4ED8" };
    default:
      return { backgroundColor: "#F1F5F9", color: "#0F172A" };
  }
}

const styles = StyleSheet.create({
  container: { alignItems: "center", padding: 16, gap: 18 },

  h1: { fontFamily: systemFont, fontSize: 32, fontWeight: "500", color: colors.text },
  h2: { fontFamily: systemFont, fontSize: 18, color: colors.subtext },

  grid: {
    width: "100%",
    maxWidth: 1040,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "center",
  },
  goal: {
    flexBasis: 320,
    flexGrow: 1,
    borderWidth: 2,
    borderColor: "#94A3B8",
    borderRadius: radius.lg,
    padding: 16,
    backgroundColor: "white",
  },
  goalOn: { borderColor: colors.indigo, backgroundColor: "#EEF2FF" },

  pill: {
    fontFamily: systemFont,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontWeight: "500",
    marginBottom: 10,
  },

  gTitle: {
    fontFamily: systemFont,
    fontSize: 18,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 6,
  },
  gDesc: { fontFamily: systemFont, color: colors.subtext },

  metaLine: { fontFamily: systemFont, color: colors.subtext, fontSize: 12 },

  cta: {
    backgroundColor: colors.indigo,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radius.md,
    alignItems: "center",
    minWidth: 260,
  },
  ctaText: { fontFamily: systemFont, color: "white", fontWeight: "500", fontSize: 18 },

  skip: { fontFamily: systemFont, color: colors.indigo, fontWeight: "500" },
});

