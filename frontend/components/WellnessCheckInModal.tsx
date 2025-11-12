import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { api } from "../lib/api";
import { useAuth } from "../providers/AuthProvider"; // ⬅️ added

type DailyTracking = {
  mood: number | null;        // 1=sad, 2=okay, 3=happy
  hydration: boolean | null;  // yes/no
  activity: boolean | null;   // yes/no
  sleep: number | null;       // 1..5
  date: string;
};

interface Props {
  visible: boolean;
  onClose: () => void;
  // optional: tell parent to refresh state after save
  onSaved?: () => void;
}

export default function WellnessCheckInModal({ visible, onClose, onSaved }: Props) {
  const { user } = useAuth(); // ⬅️ added
  const [data, setData] = useState<DailyTracking>({
    mood: null, hydration: null, activity: null, sleep: null, date: new Date().toDateString(),
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setData({ mood: null, hydration: null, activity: null, sleep: null, date: new Date().toDateString() });
      setSaving(false);
    }
  }, [visible]);

  const setField = (key: keyof Omit<DailyTracking, "date">, value: number | boolean) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const stars = (n: number | null) => Array.from({ length: 5 }, (_, i) => (n && i < n ? "★" : "☆"));

  const isCompleted =
    data.mood !== null &&
    data.hydration !== null &&
    data.activity !== null &&
    data.sleep !== null;

  const submitCheckin = useCallback(async () => {
    if (!user) {
      Alert.alert("Sign in required", "Please log in to save your check-in.");
      return;
    }

    if (!isCompleted) {
      Alert.alert("Almost there", "Choose mood, hydration, activity and sleep to save today’s check-in.");
      return;
    }

    if (saving) return;

    try {
      setSaving(true);

      const moodMap: Record<number, "sad" | "okay" | "happy"> = { 1: "sad", 2: "okay", 3: "happy" };
      const payload = {
        mood: moodMap[data.mood!],
        hydration: !!data.hydration,
        activity: !!data.activity,
        sleep_quality: data.sleep!, // API expects sleep_quality
      };

      console.log("[Check-in] POST /checkins payload:", payload); // 🔎 debug
      const resp = await api.post<{
        message?: string;
        checkedIn?: boolean;
        checkin?: {
          _id: string; user_id: string; date: string; mood: string;
          hydration: boolean; activity: boolean; sleep_quality: number;
          createdAt: string; updatedAt: string;
        };
      }>("/checkins", payload);
      console.log("[Check-in] success:", resp?.message ?? "Saved");

      onSaved?.(); // let parent refresh if it wants
      onClose();
    } catch (e: any) {
      console.log("check-in error", e);
      Alert.alert("Could not save check-in", e?.message ?? "Please try again.");
    } finally {
      setSaving(false);
    }
  }, [user, isCompleted, data, saving, onClose, onSaved]);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.popup}>
          <Text style={s.title}>📝 Daily Check-in</Text>

          {/* Mood */}
          <View style={s.section}>
            <Text style={s.h2}>Mood</Text>
            <View style={s.row}>
              {[{ value: 1, emoji: "☹️" }, { value: 2, emoji: "😐" }, { value: 3, emoji: "🙂" }].map(m => (
                <TouchableOpacity
                  key={m.value}
                  onPress={() => setField("mood", m.value)}
                  style={[s.moodBtn, data.mood === m.value && s.moodOn]}
                  activeOpacity={0.85}
                >
                  <Text style={s.moodEmoji}>{m.emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Hydration */}
          <View style={s.section}>
            <Text style={s.h2}>Hydration</Text>
            <View style={s.row}>
              <TouchableOpacity onPress={() => setField("hydration", true)} style={[s.choice, data.hydration === true && s.yesOn]} activeOpacity={0.85}>
                <Text>✅ Yes</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setField("hydration", false)} style={[s.choice, data.hydration === false && s.noOn]} activeOpacity={0.85}>
                <Text>❌ No</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Activity */}
          <View style={s.section}>
            <Text style={s.h2}>Activity</Text>
            <View style={s.row}>
              <TouchableOpacity onPress={() => setField("activity", true)} style={[s.choice, data.activity === true && s.yesOn]} activeOpacity={0.85}>
                <Text>✅ Yes</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setField("activity", false)} style={[s.choice, data.activity === false && s.noOn]} activeOpacity={0.85}>
                <Text>❌ No</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Sleep */}
          <View style={s.section}>
            <Text style={s.h2}>Sleep</Text>
            <View style={s.row}>
              {stars(data.sleep).map((star, i) => (
                <TouchableOpacity key={i} onPress={() => setField("sleep", i + 1)} activeOpacity={0.85}>
                  <Text style={[s.star, (data.sleep || 0) > i && s.starOn]}>{star}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Footer */}
          <View style={s.footer}>
            <TouchableOpacity
              style={[s.primary, (!isCompleted || saving) && s.primaryDim]}
              onPress={submitCheckin}
              activeOpacity={0.85}
              disabled={!isCompleted || saving}
            >
              {saving ? <ActivityIndicator color="#111" /> : <Text style={s.primaryText}>Done</Text>}
            </TouchableOpacity>
          </View>

          {/* Hint */}
          {!isCompleted && (
            <Text style={s.hint}>Choose mood, hydration, activity and sleep to save today’s check-in.</Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", alignItems: "center" },
  popup: { width: "72%", backgroundColor: "#fff", borderRadius: 16, padding: 20, elevation: 5 },
  title: { fontSize: 20, fontWeight: "700", textAlign: "center", marginBottom: 12 },
  section: { marginBottom: 14 },
  h2: { fontSize: 16, fontWeight: "600", marginBottom: 6, textAlign: "center" },
  row: { flexDirection: "row", justifyContent: "center" },
  moodBtn: { borderWidth: 2, borderColor: "#ccc", borderRadius: 30, width: 55, height: 55, justifyContent: "center", alignItems: "center", marginHorizontal: 6 },
  moodOn: { borderColor: "#2563EB", backgroundColor: "#DBEAFE" },
  moodEmoji: { fontSize: 24 },
  choice: { borderWidth: 2, borderColor: "#ccc", borderRadius: 10, paddingVertical: 8, paddingHorizontal: 16, marginHorizontal: 6 },
  yesOn: { borderColor: "#16A34A", backgroundColor: "#DCFCE7" },
  noOn: { borderColor: "#DC2626", backgroundColor: "#FEE2E2" },
  star: { fontSize: 26, color: "#ccc", marginHorizontal: 4 },
  starOn: { color: "#F59E0B" },
  footer: { marginTop: 6, alignItems: "center" },
  primary: { backgroundColor: "#BBF7D0", paddingVertical: 10, paddingHorizontal: 24, borderRadius: 10, minWidth: 160, alignItems: "center" },
  primaryDim: { opacity: 0.7 },
  primaryText: { color: "#111", fontWeight: "700" },
  hint: { marginTop: 8, fontSize: 12, color: "#6B7280", textAlign: "center" },
});
