import { getAuth } from "firebase/auth";
import React from "react";
import {
    Modal, Pressable, SafeAreaView, ScrollView,
    StyleSheet, Text, TextInput, View
} from "react-native";

const API_BASE = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8888";

type DietaryPrefs = {
  vegetarian: boolean;
  vegan: boolean;
  halal: boolean;
  glutenFree: boolean;
  allergies: string[]; // chips
};

type ApiGetResp = {
  dietaryPreferences: string[];
  allergies: string[]; // GET as array
};

function rankOfRestrictions(p: Pick<DietaryPrefs, "vegan"|"vegetarian">) {
  // higher is stricter
  if (p.vegan) return 2;
  if (p.vegetarian) return 1;
  return 0;
}
async function authHeader() {
  try {
    const token = await getAuth().currentUser?.getIdToken?.();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}
function arrEq(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const A = [...a].sort(); const B = [...b].sort();
  return A.every((x, i) => x.toLowerCase() === B[i].toLowerCase());
}

export default function DietarySetup() {
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [prefs, setPrefs] = React.useState<DietaryPrefs>({
    vegetarian: false, vegan: false, halal: false, glutenFree: false, allergies: [],
  });
  const [serverSnapshot, setServerSnapshot] = React.useState<DietaryPrefs | null>(null);

  const [confirm, setConfirm] = React.useState<{ title: string; body: string; onOk: () => void } | null>(null);

  // initial load
  React.useEffect(() => {
    let off = false;
    (async () => {
      setLoading(true); setError(null);
      try {
        const headers = { ...(await authHeader()), accept: "*/*" };
        const res = await fetch(`${API_BASE}/users/dietary-preferences`, { headers });
        if (!res.ok) throw new Error(`GET ${res.status}`);
        const data: ApiGetResp = await res.json();

        const setp = new Set((data?.dietaryPreferences ?? []).map((s) => s.toLowerCase()));
        const next: DietaryPrefs = {
          vegetarian: setp.has("vegetarian"),
          vegan: setp.has("vegan"),
          halal: setp.has("halal"),
          glutenFree: setp.has("gluten-free"),
          allergies: (data?.allergies ?? []).map((s) => s.trim()).filter(Boolean),
        };
        if (!off) { setPrefs(next); setServerSnapshot(next); }
      } catch (e: any) {
        if (!off) setError(e?.message || "Couldn’t load preferences");
      } finally {
        if (!off) setLoading(false);
      }
    })();
    return () => { off = true; };
  }, []);

  // Debounced save
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleSave = React.useCallback(async (draft: DietaryPrefs) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        setSaving(true); setError(null);
        const headers = { ...(await authHeader()), accept: "*/*", "Content-Type": "application/json" };
        const body = JSON.stringify({
          dietaryPreferences: [
            draft.vegan && "vegan",
            draft.vegetarian && "vegetarian",
            draft.halal && "halal",
            draft.glutenFree && "gluten-free",
          ].filter(Boolean),
          // API wants comma string on PATCH
          allergies: draft.allergies.join(","),
        });
        const res = await fetch(`${API_BASE}/users/dietary-preferences`, { method: "PATCH", headers, body });
        if (!res.ok) throw new Error(`PATCH ${res.status}`);
        setServerSnapshot(draft);
      } catch (e: any) {
        setError(e?.message || "Couldn’t save preferences");
      } finally {
        setSaving(false);
      }
    }, 600);
  }, []);

  // Guard: restriction loosening
  function setRestriction(next: Partial<DietaryPrefs>) {
    const draft = { ...prefs, ...next };
    const before = rankOfRestrictions(prefs);
    const after = rankOfRestrictions(draft);
    if (after < before) {
      setConfirm({
        title: "Relax dietary restriction?",
        body: "You’re loosening a dietary restriction (e.g., Vegan → Vegetarian). This may change recommendations. Continue?",
        onOk: () => { setPrefs(draft); scheduleSave(draft); setConfirm(null); },
      });
      return;
    }
    // if vegan true, also force vegetarian true for consistency?
    if (draft.vegan) draft.vegetarian = true;
    setPrefs(draft); scheduleSave(draft);
  }

  // Allergen chips
  const [chipText, setChipText] = React.useState("");
  function addChip() {
    const t = chipText.trim();
    if (!t) return;
    const exists = prefs.allergies.find(a => a.toLowerCase() === t.toLowerCase());
    if (exists) { setChipText(""); return; }
    const draft = { ...prefs, allergies: [...prefs.allergies, t] };
    setPrefs(draft); setChipText(""); scheduleSave(draft);
  }
  function removeChip(v: string) {
    setConfirm({
      title: "Remove allergen?",
      body: `You’re removing “${v}”. We’ll stop warning you about it. Continue?`,
      onOk: () => {
        const draft = { ...prefs, allergies: prefs.allergies.filter(a => a !== v) };
        setPrefs(draft); scheduleSave(draft); setConfirm(null);
      },
    });
  }

  const dirty =
    serverSnapshot &&
    (serverSnapshot.vegan !== prefs.vegan ||
     serverSnapshot.vegetarian !== prefs.vegetarian ||
     serverSnapshot.halal !== prefs.halal ||
     serverSnapshot.glutenFree !== prefs.glutenFree ||
     !arrEq(serverSnapshot.allergies, prefs.allergies));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f9fafb" }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.headerCard}>
          <Text style={styles.h1}>Personalize your recommendations</Text>
          <Text style={styles.h2}>Choose dietary patterns and list any allergens. We’ll warn you if something conflicts.</Text>
          <View style={styles.statusRow}>
            {loading ? (
              <Badge text="Loading…" tint="info" />
            ) : saving ? (
              <Badge text="Saving…" tint="warn" />
            ) : error ? (
              <Badge text="Offline" tint="error" />
            ) : dirty ? (
              <Badge text="Unsynced" tint="warn" />
            ) : (
              <Badge text="Synced" tint="ok" />
            )}
          </View>
        </View>

        {/* Checkboxes */}
        <Card>
          <Text style={styles.section}>Dietary pattern</Text>
          <CheckItem
            label="Vegan"
            checked={prefs.vegan}
            onToggle={() => setRestriction({ vegan: !prefs.vegan, vegetarian: !prefs.vegan || prefs.vegetarian })}
            hint="No animal products"
          />
          <CheckItem
            label="Vegetarian"
            checked={prefs.vegetarian}
            onToggle={() => setRestriction({ vegetarian: !prefs.vegetarian, vegan: prefs.vegan && !prefs.vegetarian ? false : prefs.vegan })}
            hint="No meat/fish"
          />
          <CheckItem
            label="Halal"
            checked={prefs.halal}
            onToggle={() => setRestriction({ halal: !prefs.halal })}
          />
          <CheckItem
            label="Gluten-free"
            checked={prefs.glutenFree}
            onToggle={() => setRestriction({ glutenFree: !prefs.glutenFree })}
          />
          <View style={styles.info}>
            <Text style={styles.infoTxt}>Tip: Selecting “Vegan” implies “Vegetarian”. Loosening restrictions will ask for confirmation.</Text>
          </View>
        </Card>

        {/* Allergen chips */}
        <Card>
          <Text style={styles.section}>Allergens</Text>
          <View style={styles.chipsRow}>
            {prefs.allergies.length === 0 ? (
              <Text style={{ color: "#6b7280" }}>No allergens added yet.</Text>
            ) : (
              prefs.allergies.map((a) => (
                <Pressable key={a} style={styles.chip} onPress={() => removeChip(a)} accessibilityRole="button">
                  <Text style={styles.chipTxt}>{a}</Text>
                  <Text style={styles.chipX}> ×</Text>
                </Pressable>
              ))
            )}
          </View>

          <TextInput
            placeholder="e.g., peanuts"
            value={chipText}
            onChangeText={setChipText}
            onSubmitEditing={addChip}
            returnKeyType="done"
            style={styles.input}
          />
          <Pressable style={styles.addBtn} onPress={addChip} accessibilityRole="button">
            <Text style={styles.addBtnTxt}>Add allergen</Text>
          </Pressable>

          <View style={[styles.info, { backgroundColor: "#fff7ed", borderColor: "#fed7aa" }]}>
            <Text style={[styles.infoTxt, { color: "#7c2d12" }]}>
              Removing an allergen will show a confirmation and disable conflict warnings for it.
            </Text>
          </View>
        </Card>

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Confirm modal */}
      <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={() => setConfirm(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{confirm?.title}</Text>
            <Text style={styles.modalBody}>{confirm?.body}</Text>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
              <Pressable style={[styles.cta, { backgroundColor: "#111827" }]} onPress={() => setConfirm(null)}>
                <Text style={styles.ctaTxt}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.cta, { backgroundColor: "#2563eb" }]} onPress={confirm?.onOk}>
                <Text style={styles.ctaTxt}>Continue</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* UI bits */
function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}
function CheckItem({ label, checked, onToggle, hint }: { label: string; checked: boolean; onToggle: () => void; hint?: string; }) {
  return (
    <Pressable onPress={onToggle} style={styles.row} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[styles.checkbox, checked && { backgroundColor: "#2563eb", borderColor: "#2563eb" }]}>
        {checked ? <Text style={{ color: "white", fontWeight: "800" }}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
    </Pressable>
  );
}
function Badge({ text, tint }: { text: string; tint: "ok"|"warn"|"error"|"info" }) {
  const map = {
    ok:   { bg: "#ecfdf5", bd: "#bbf7d0", fg: "#065f46" },
    warn: { bg: "#fff7ed", bd: "#fed7aa", fg: "#9a3412" },
    error:{ bg: "#fef2f2", bd: "#fecaca", fg: "#991b1b" },
    info: { bg: "#eef2ff", bd: "#c7d2fe", fg: "#3730a3" },
  }[tint];
  return (
    <View style={[styles.badge, { backgroundColor: map.bg, borderColor: map.bd }]}>
      <Text style={[styles.badgeTxt, { color: map.fg }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", padding: 16, gap: 12 },
  headerCard: {
    width: "100%", maxWidth: 1040, backgroundColor: "#eef2ff",
    borderColor: "#c7d2fe", borderWidth: 1, borderRadius: 16, padding: 12,
  },
  h1: { fontSize: 20, fontWeight: "800", color: "#111827" },
  h2: { fontSize: 14, color: "#374151", marginTop: 4 },
  statusRow: { marginTop: 8, flexDirection: "row", gap: 8, alignItems: "center" },

  card: { width: "100%", maxWidth: 1040, backgroundColor: "#ffffff", borderColor: "#e5e7eb", borderWidth: 1, borderRadius: 16, padding: 12, gap: 8 },
  section: { fontSize: 16, fontWeight: "800", color: "#111827" },

  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: "#cbd5e1", alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  rowLabel: { fontSize: 16, color: "#111827", fontWeight: "600" },
  rowHint: { fontSize: 12, color: "#6b7280" },

  chipsRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" },
  chip: { flexDirection: "row", alignItems: "center", paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#f1f5f9", borderColor: "#e2e8f0", borderWidth: 1, borderRadius: 999 },
  chipTxt: { color: "#0f172a" },
  chipX: { color: "#64748b", fontWeight: "700" },

  input: { borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 12, padding: 12, backgroundColor: "#fff", fontSize: 16, marginTop: 6 },
  addBtn: { marginTop: 8, alignSelf: "flex-start", backgroundColor: "#2563eb", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },
  addBtnTxt: { color: "white", fontWeight: "700" },

  info: { marginTop: 8, padding: 10, borderRadius: 12, backgroundColor: "#f1f5ff", borderWidth: 1, borderColor: "#dbeafe" },
  infoTxt: { fontSize: 12, color: "#1e3a8a" },

  badge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1 },
  badgeTxt: { fontSize: 12, fontWeight: "700" },

  modalWrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center" },
  modalCard: { width: "86%", backgroundColor: "#ffffff", borderRadius: 16, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#111827" },
  modalBody: { marginTop: 6, fontSize: 14, color: "#374151" },
  cta: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 10 },
  ctaTxt: { color: "white", fontWeight: "700" },
});
