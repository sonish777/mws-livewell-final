import { router } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Card from "../../components/Card";
import { ProgressBar } from "../../components/ProgressBar";
import { api } from "../../lib/api"; // ✅ use shared API helper
import { store } from "../../lib/storage";
import { colors, radius } from "../../theme";

/** CTA hide key used on Home */
const FRAILTY_LAST_KEY = "frailty:lastSubmittedAt";

/** ----- Types from /frailty/form response ----- */
type SelectField = {
  _id: string;
  label: string;
  type: "select";
  options: string[];
  required: boolean;
  order: number;
  scoreMapping: Record<string, number>;
};
type MultiField = {
  _id: string;
  label: string;
  type: "multi-select";
  options: string[];
  required: boolean;
  order: number;
  scoreMapping: { default?: number; minSelected?: number };
};
type Field = SelectField | MultiField;

type FormDoc = {
  _id: string;
  name: string;
  description: string;
  version: number;
  fields: Field[];
  isActive: boolean;
};

/** Type guards */
function isSelect(f: Field): f is SelectField {
  return f.type === "select";
}
function isMulti(f: Field): f is MultiField {
  return f.type === "multi-select";
}

type SubmitResponse = {
  success: boolean;
  score: number;
  category: string;
  responseId: string;
};

export default function Frailty() {
  const [form, setForm] = React.useState<FormDoc | null>(null);
  const [i, setI] = React.useState(0);
  // answers: select -> string | null, multi-select -> string[]
  const [answers, setAnswers] = React.useState<Record<string, string | string[] | null>>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  /** Fetch live form from backend via api helper */
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const data = await api.get<FormDoc>("/frailty/form");

        if (!mounted) return;
        const sorted = { ...data, fields: [...data.fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) };
        const seed: Record<string, null> = Object.fromEntries(sorted.fields.map((f) => [f._id, null]));
        setAnswers(seed);
        setForm(sorted);
        setError(null);
      } catch (e: any) {
        setError(e?.message ?? "Failed to load form");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const total = form?.fields.length ?? 0;
  const current = form?.fields[i];

  /** Selection handlers */
  function pickSelect(fieldId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
  }
  function toggleMulti(fieldId: string, value: string) {
    setAnswers((prev) => {
      const cur = (prev[fieldId] as string[] | null) ?? [];
      const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
      return { ...prev, [fieldId]: next };
    });
  }

  /** Validation for current step */
  function isCurrentValid(): boolean {
    if (!current) return false;
    const val = answers[current._id];

    if (isSelect(current)) {
      return current.required ? typeof val === "string" && val.length > 0 : true;
    }

    // multi-select
    const arr = Array.isArray(val) ? val : [];
    if (!current.required) return true;
    const min = current.scoreMapping?.minSelected ?? 1;
    return arr.length >= min;
  }

  /** Local scoring based on scoreMapping (mirrors backend doc) */
  function computeScore(): number {
    if (!form) return 0;
    let score = 0;

    for (const f of form.fields) {
      const val = answers[f._id];

      if (isSelect(f)) {
        const v = typeof val === "string" ? val : "";
        score += f.scoreMapping[v] ?? 0;
      } else {
        const arr = Array.isArray(val) ? val : [];
        if (!arr.length) continue;
        // Multi-select: add default once if >= minSelected selected
        const min = f.scoreMapping?.minSelected ?? 1;
        const def = f.scoreMapping?.default ?? 0;
        if (arr.length >= min) score += def;
      }
    }
    return score;
  }

  /** Next / Submit */
  // async function next() {
  //   if (!form) return;

  //   if (i < total - 1) {
  //     setI(i + 1);
  //     return;
  //   }

  //   // Finish: compute score, mark completion locally, navigate to result
  //   const score = computeScore();
  //   store.set(FRAILTY_LAST_KEY, Date.now());
  //   router.replace({ pathname: "/frailty/result", params: { score: String(score) } });

  //   // Optional: submit to backend if/when you expose a POST
  //   // await api.post("/frailty/responses", {
  //   //   formId: form._id,
  //   //   version: form.version,
  //   //   answers: form.fields.map((f) => ({ label: f.label, value: answers[f._id] })),
  //   //   score,
  //   // });
  // }
  async function next() {
    if (!form) return;

    if (i < total - 1) {
      setI(i + 1);
      return;
    }

    try {
      // Build payload for /frailty/submit/:formId
      const payload = {
        responses: form.fields.map((f) => {
          const raw = answers[f._id];
          const value = Array.isArray(raw) ? raw.join(", ") : (raw ?? "");
          return { fieldId: f._id, label: f.label, value };
        }),
      };

      // Submit to backend (uses api helper which adds Bearer token)
      const res = await api.post<SubmitResponse>(`/frailty/submit/${form._id}`, payload);

      // mark completion locally for CTA logic
      store.set("frailty:lastSubmittedAt", Date.now());
      store.set("frailty:lastCategory", res.category);

      // navigate using SERVER values (source of truth)
      router.replace({
        pathname: "/frailty/result",
        params: {
          score: String(res.score),
          category: res.category,
          id: res.responseId,
        },
      });
    } catch (e: any) {
      console.warn("Frailty submit failed:", e);
      setError(e?.message ?? "Failed to submit frailty check");
    }
  }

  /** ----- Render ----- */

  if (loading) {
    return (
      <View style={styles.pageCentered}>
        <Card style={styles.card}>
          <Text style={styles.sub}>Loading frailty form…</Text>
        </Card>
      </View>
    );
  }

  if (error || !form || !current) {
    return (
      <View style={styles.pageCentered}>
        <Card style={styles.card}>
          <Text style={styles.h1}>Couldn't load the form</Text>
          <Text style={styles.sub}>{error ?? "Unknown error"}</Text>
          <Pressable style={[styles.next, { marginTop: 16 }]} onPress={() => router.back()}>
            <Text style={styles.nextText}>Go back</Text>
          </Pressable>
        </Card>
      </View>
    );
  }

  const stepLabel = current.label;
  const progress = ((i + 1) / total) * 100;
  const isValid = isCurrentValid();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "white" }}
      contentContainerStyle={styles.scrollContainer}
      keyboardShouldPersistTaps="handled"
    >
      <Card style={styles.card}>
        <ProgressBar value={progress} />
        <Text style={styles.sub}>Question {i + 1} of {total}</Text>
        <Text style={styles.h1}>{stepLabel}</Text>

        {/* Options */}
        <View style={styles.optionsWrap}>
          {isSelect(current) &&
            current.options.map((opt) => {
              const selected = answers[current._id] === opt;
              return (
                <Pressable
                  key={opt}
                  onPress={() => pickSelect(current._id, opt)}
                  style={[styles.option, selected && styles.optionOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.optionText, selected && styles.optionTextOn]}>{opt}</Text>
                </Pressable>
              );
            })}

          {isMulti(current) &&
            current.options.map((opt) => {
              const arr = (answers[current._id] as string[] | null) ?? [];
              const selected = arr.includes(opt);
              return (
                <Pressable
                  key={opt}
                  onPress={() => toggleMulti(current._id, opt)}
                  style={[styles.option, selected && styles.optionOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.optionText, selected && styles.optionTextOn]}>{opt}</Text>
                </Pressable>
              );
            })}
        </View>

        {/* <Pressable
          style={[styles.next, !isValid && { opacity: 0.5 }]}
          disabled={!isValid}
          onPress={next}
          accessibilityRole="button"
        >
          <Text style={styles.nextText}>{i === total - 1 ? "See result" : "Next"}</Text>
        </Pressable> */}
        <Pressable
          style={({ pressed }) => [
            styles.next,
            !isValid && styles.nextDisabled,
            pressed && isValid && styles.nextPressed, // pressed highlight only if valid
          ]}
          disabled={!isValid}
          onPress={next}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.nextText,
              !isValid && styles.nextTextDisabled,
            ]}
          >
            {i === total - 1 ? "See result" : "Next"}
          </Text>
        </Pressable>

      </Card>
    </ScrollView>
  );
}

/* ---------- Styles ---------- */
const styles = StyleSheet.create({
  pageCentered: {
    flex: 1,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 16,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  card: {
    width: "100%",
    maxWidth: 840,
    alignItems: "center",
    gap: 12,
  },
  sub: { color: colors.subtext, marginTop: 4 },
  h1: { fontSize: 28, fontWeight: "500", color: colors.text, textAlign: "center", marginVertical: 8 },
  optionsWrap: { width: "100%", gap: 12, maxWidth: 520 },
  option: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: "white",
  },
  optionOn: { borderColor: colors.indigo, backgroundColor: "#EEF2FF" },
  optionText: { fontSize: 18, color: colors.text },
  optionTextOn: { fontWeight: "500", color: "#1E1B4B" },
   next: {
    marginTop: 20,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    backgroundColor: "#547bceff", // blue-600
    alignItems: "center",
    justifyContent: "center",
  },
  nextPressed: {
    backgroundColor: "#5073d5ff", // darker blue while pressed
  },
  nextDisabled: {
    backgroundColor: "#d1d5db", // gray-300 when disabled
  },
  nextText: {
    fontSize: 18, // bump size for readability
    fontWeight: "700",
    color: "#ffffff",
  },
  nextTextDisabled: {
    color: "#9ca3af", // gray-400 text when disabled
  },
});