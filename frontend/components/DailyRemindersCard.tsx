
// components/DailyRemindersCard.tsx
import DateTimePicker from "@react-native-community/datetimepicker";
import { useCallback, useEffect, useState } from "react";
import { Alert, Platform, Pressable, Text, TextInput, View } from "react-native";
import { api } from "../lib/api";
import { useAuth } from "../providers/AuthProvider"; // <-- added
import { colors, radius, styles } from "../theme";

type Reminder = {
  _id: string;
  user_id: string;
  title: string;
  date_time: string; // ISO
  sent: boolean;
  createdAt: string;
  updatedAt: string;
  __v: number;
};

export default function DailyRemindersCard() {
  const { user } = useAuth(); // <-- added
  const [habit, setHabit] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [time, setTime] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null); // <-- added

  const toInputHHMM = (d: Date) =>
    `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const toLabelHHMM = (d: Date) =>
    d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const loadReminders = useCallback(async () => {
    if (!user) {
      // signed-out: don't call API; show empty list politely
      setReminders([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<Reminder[]>("/reminders");
      setReminders(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.log("GET /reminders failed", e);
      setError(e?.message ?? "Failed to load reminders");
      setReminders([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // GET reminders on mount and whenever auth user changes
  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const onChangeDate = (_: any, selected?: Date) => {
    if (Platform.OS === "android") setShowDatePicker(false);
    if (selected) setDate(selected);
  };
  const onChangeTime = (_: any, selected?: Date) => {
    if (Platform.OS === "android") setShowTimePicker(false);
    if (selected) setTime(selected);
  };

  async function saveReminder() {
    if (!user) {
      Alert.alert("Sign in required", "Please log in to add reminders.");
      return;
    }
    const title = habit.trim();
    if (!title) {
      Alert.alert("Add a habit", "Please enter the habit name (e.g., 'Take meds').");
      return;
    }
    // combine date + time in local tz, backend receives UTC via ISO
    const dt = new Date(date);
    dt.setHours(time.getHours(), time.getMinutes(), 0, 0);
    const iso = dt.toISOString();

    try {
      const created = await api.post<Reminder>("/reminders", { title, date_time: iso });
      setReminders((prev) => [created, ...prev.filter((r) => r._id !== created._id)]);
      setHabit("");
      setError(null);
    } catch (e) {
      console.log("POST /reminders failed", e);
      Alert.alert("Failed", "Could not create reminder");
    }
  }

  async function onDelete(id: string) {
    if (!user) {
      Alert.alert("Sign in required", "Please log in to manage reminders.");
      return;
    }
    try {
      await api.del<{ message: string }>(`/reminders/${id}`);
      setReminders((prev) => prev.filter((r) => r._id !== id));
    } catch (e) {
      console.log("DELETE /reminders failed", e);
      Alert.alert("Failed", "Could not delete reminder");
    }
  }

  return (
    <View style={{ width: "100%", maxWidth: 1040, gap: 12, paddingBottom: 12 }}>
      <Text style={styles.sectionTitle}>Daily reminders</Text>
      <Text style={styles.sub}>Set a time-based reminder for your daily habits!</Text>

      {/* Habit | Date | Time */}
      <View style={styles.formRow}>
        {/* Habit */}
        <View style={styles.formColGrow}>
          <Text style={styles.fieldLabel}>Habit</Text>
          <TextInput
            style={styles.input}
            value={habit}
            onChangeText={setHabit}
            placeholder="e.g., Take meds"
            placeholderTextColor={colors.subtext}
            autoCapitalize="sentences"
            returnKeyType="done"
            editable={!!user} // <-- disable when signed-out
          />
        </View>

        {/* Date */}
        <View style={styles.formColFixedTime}>
          <Text style={styles.fieldLabel}>Date</Text>

          {Platform.OS === "web" ? (
            <input
              type="date"
              value={date.toISOString().split("T")[0]}
              onChange={(e) => {
                const [y, m, d] = e.target.value.split("-").map(Number);
                const next = new Date(date);
                next.setFullYear(y ?? next.getFullYear(), (m ?? 1) - 1, d ?? next.getDate());
                setDate(next);
              }}
              style={{
                fontSize: 16,
                border: `1px solid ${colors.border}`,
                borderRadius: radius.md,
                padding: 10,
                width: "100%",
                color: colors.text,
                background: colors.card,
                opacity: user ? 1 : 0.6, // visual cue
              }}
              aria-label="Reminder date"
              disabled={!user}
            />
          ) : (
            <>
              <Pressable
                onPress={() => user && setShowDatePicker(true)}
                style={styles.pickerButton}
                accessibilityLabel="Select reminder date"
                disabled={!user}
              >
                <Text style={styles.pickerText}>
                  {date.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" })}
                </Text>
                <Text style={styles.pickerIconText}>📅</Text>
              </Pressable>
              {showDatePicker && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display={Platform.select({ ios: "spinner", android: "calendar" })}
                  onChange={onChangeDate}
                />
              )}
            </>
          )}
        </View>

        {/* Time */}
        <View style={styles.formColFixedTime}>
          <Text style={styles.fieldLabel}>Time</Text>

          {Platform.OS === "web" ? (
            <input
              type="time"
              value={toInputHHMM(time)}
              onChange={(e) => {
                const [hh, mm] = e.target.value.split(":").map(Number);
                const next = new Date(time);
                next.setHours(hh ?? 9, mm ?? 0, 0, 0);
                setTime(next);
              }}
              style={{
                fontSize: 16,
                border: `1px solid ${colors.border}`,
                borderRadius: radius.md,
                padding: 10,
                width: "100%",
                color: colors.text,
                background: colors.card,
                opacity: user ? 1 : 0.6,
              }}
              aria-label="Reminder time"
              step={60}
              disabled={!user}
            />
          ) : (
            <>
              <Pressable
                onPress={() => user && setShowTimePicker(true)}
                style={styles.pickerButton}
                accessibilityLabel="Select reminder time"
                disabled={!user}
              >
                <Text style={styles.pickerText}>{toLabelHHMM(time)}</Text>
                <Text style={styles.pickerIconText}>⏰</Text>
              </Pressable>
              {showTimePicker && (
                <DateTimePicker
                  value={time}
                  mode="time"
                  is24Hour={false}
                  display={Platform.select({ ios: "spinner", android: "spinner" })}
                  onChange={onChangeTime}
                />
              )}
            </>
          )}
        </View>
      </View>

      {/* Save */}
      {/* <Pressable onPress={saveReminder} style={styles.smallButton} disabled={!user}>
        <Text style={styles.smallButtonText}>{user ? "Save" : "Sign in to save"}</Text>
      </Pressable> */}
      <Pressable
        onPress={saveReminder}
        disabled={!user}
        style={({ pressed }) => [
          styles.primaryButtonSmall,
          !user && styles.primaryButtonSmallDisabled,
          pressed && user && styles.primaryButtonSmallPressed,
        ]}
      >
        <Text
          style={[
            styles.primaryButtonSmallText,
            !user && styles.primaryButtonSmallTextDisabled,
          ]}
        >
          {user ? "Save" : "Sign in to save"}
        </Text>
      </Pressable>


      {/* List */}
      {reminders.length > 0 && (
        <View style={{ gap: 8, marginTop: 8 }}>
          <Text style={[styles.baseText]}>Your reminders</Text>
          <View style={{ gap: 8 }}>
            {reminders.map((r) => (
              <View
                key={r._id}
                style={{
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: 12,
                  backgroundColor: colors.card,
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.baseText}>{r.title}</Text>
                  <Text style={[styles.baseText, { color: colors.subtext }]}>
                    {new Date(r.date_time).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>

                <Pressable
                  onPress={() => onDelete(r._id)}
                  style={[styles.secondaryBtn, { borderColor: "#ef4444" }]}
                  accessibilityLabel={`Delete ${r.title}`}
                  disabled={!user}
                >
                  <Text style={[styles.baseText, { color: "#ef4444" }]}>Delete</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      {loading && <Text style={styles.sub}>Loading reminders…</Text>}
      {!!error && <Text style={[styles.sub, { color: "#991b1b" }]}>Error: {error}</Text>}
      {!user && <Text style={styles.sub}>Sign in to add and view your reminders.</Text>}
    </View>
  );
}
