import { useFocusEffect } from "@react-navigation/native";
import { Link, useRouter } from "expo-router";
import { onMessage } from "firebase/messaging";
import React from "react";
import {
  ActivityIndicator, Platform, Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import Card from "../../components/Card";
import DailyRemindersCard from "../../components/DailyRemindersCard";
import { PersonalizedMessagesRN } from "../../components/personalized-suggestions";
import { ProgressBar } from "../../components/ProgressBar";
import { ScrapedCards } from "../../components/ScrapedCards";
import WellnessCheckInModal from "../../components/WellnessCheckInModal";
import { api } from "../../lib/api";
import { store } from "../../lib/storage";
import { ensureMessaging, getWebFcmToken } from "../../lib/webPush";
import { useAuth } from "../../providers/AuthProvider";
import { colors, radius } from "../../theme";
import { useOnboardingStatus } from "../hooks/useOnboardingStatus";

/* ---------------- Types ---------------- */
type Task = {
  id: string;
  label: string;
  done: boolean;
  progress: number; // 0..total
  total: number; // 1 = single step (checkbox), >1 = multi-step (+1)
};

type UserAction = {
  id: string;
  title: string;
  description?: string;
  category?: string;
  target_value?: string;
  target_unit?: string;
  frequency?: string;
  progress?: number;
  total?: number;
  next_due_date?: string;
  is_due?: boolean;
  is_done?: boolean;
};

/* ---------------- Helpers ---------------- */
function buildTaskLabel(a: UserAction) {
  const bits: string[] = [a.title];
  if (a.target_value && a.target_unit) bits.push(`${a.target_value} ${a.target_unit}`);
  if (a.frequency) bits.push(`(${a.frequency})`);
  return bits.join(" ");
}

function dayKey() {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const systemFont =
  Platform.select({
    ios: "System",
    android: "sans-serif",
    web: "system-ui",
  }) || undefined;

// Frailty CTA logic (14-day cadence)
const FRAILTY_LAST_KEY = "frailty:lastSubmittedAt";
const FRAILTY_INTERVAL_DAYS = 14;
function daysBetween(a: number, b: number) {
  const ms = Math.abs(a - b);
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}
function shouldShowFrailtyCTA(now = Date.now()): boolean {
  const last = store.get<number | null>(FRAILTY_LAST_KEY, null);
  if (!last) return true;
  return daysBetween(now, last) >= FRAILTY_INTERVAL_DAYS;
}

export default function Home() {
  const { user } = useAuth();
  const { state } = useOnboardingStatus(); // "loading" | "needsProfile" | "needsFrailty" | "ready"
  const onboardingLoading = state === "loading";
  const onboardingReady = state === "ready";

  const name = getNiceName(user?.displayName, user?.email);
  const key = dayKey();
  const router = useRouter();

  const [checkInVisible, setCheckInVisible] = React.useState(false);
  const [checkedInToday, setCheckedInToday] = React.useState<boolean>(false);
  const [markingDay, setMarkingDay] = React.useState(false);

  const [tasks, setTasks] = React.useState<Task[]>(() => store.get<Task[]>("tasks:" + key, []));
  const [loading, setLoading] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [streak, setStreak] = React.useState<number>(() => store.get("streak", 0));

  React.useEffect(() => {
    store.set("streak", streak);
  }, [streak]);
  React.useEffect(() => {
    store.set("tasks:" + key, tasks);
  }, [key, tasks]);

  const [token, setToken] = React.useState<string | null>(null);

  const refreshCheckedInToday = React.useCallback(async () => {
    if (!user) { setCheckedInToday(false); return; }
    try {
      const resp = await api.get<{ checkedIn: boolean; checkin: any }>("/checkins/today");
      setCheckedInToday(!!resp?.checkedIn);
    } catch (e) {
      console.warn("GET /checkins/today failed", e);
      setCheckedInToday(false);
    }
  }, [user]);

  React.useEffect(() => { refreshCheckedInToday(); }, [refreshCheckedInToday]);
  useFocusEffect(React.useCallback(() => { refreshCheckedInToday(); }, [refreshCheckedInToday]));

  // ------------- Notifications (web) -------------
  const registeredRef = React.useRef(false);
  React.useEffect(() => {
    if (typeof window === "undefined") return; // SSR/Native guard

    let unsub: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      try {
        const msg = await ensureMessaging();
        if (!msg || cancelled) return;

        try {
          if (typeof Notification !== "undefined" && Notification.permission !== "granted") {
            await Notification.requestPermission();
          }
        } catch { /* ignore */ }

        const t = await getWebFcmToken().catch(() => null);
        if (cancelled) return;
        if (t) setToken(t);

        unsub = onMessage(msg, (payload) => {
          console.log("[FCM foreground]", payload);
          try {
            const title = payload.notification?.title ?? payload.data?.title ?? "New message";
            const body = payload.notification?.body ?? payload.data?.body ?? "";
            const link = (payload as any).fcmOptions?.link ?? payload.data?.url ?? "/";

            if (typeof Notification !== "undefined" && Notification.permission === "granted") {
              const n = new Notification(title, { body, icon: "/favicon.ico", data: { url: link } });
              (n as any).onclick = (ev: any) => {
                ev?.preventDefault?.();
                try { window.focus?.(); } catch { }
                try { window.location.assign(link); } catch { }
              };
            }
          } catch (e) {
            console.warn("Notification display failed", e);
          }
        });
      } catch (e) {
        console.warn("FCM init failed", e);
      }
    })();

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [user]);

  const refreshActive = React.useCallback(async () => {
    if (!user) {
      setTasks([]);
      return;
    }
    setLoading(true);
    try {
      const actions = await api.get<UserAction[]>("/user-actions/active");
      const serverTasks: Task[] = actions.map((a) => ({
        id: a.id,
        label: buildTaskLabel(a),
        done: !!a.is_done,
        progress: Math.max(0, a.progress ?? 0),
        total: Math.max(1, a.total ?? 1),
      }));
      setTasks(serverTasks);
      store.set("tasks:" + key, serverTasks);
    } catch (e: any) {
      // If server says onboarding isn't complete, don't navigate—layout handles gating.
      const msg = String(e?.message || "");
      if (/complete onboarding first/i.test(msg) || e?.status === 403 || e?.status === 409) {
        setTasks([]);
      } else {
        console.warn("GET /user-actions/active failed", e);
        setTasks([]); // degrade gracefully
      }
    } finally {
      setLoading(false);
    }
  }, [key, user]);

  // Gate fetching by onboarding state (and token if you require it)
  React.useEffect(() => {
    if (!user) return;
    if (!onboardingReady) return;   // ⬅️ wait until ready
    if (user && !token) return;     // keep if you truly need the web push token first
    refreshActive();
  }, [refreshActive, user, token, onboardingReady]);

  // Also refresh when screen regains focus (only if ready)
  useFocusEffect(
    React.useCallback(() => {
      if (!onboardingReady) return;
      refreshActive();
    }, [refreshActive, onboardingReady])
  );

  useFocusEffect(
    React.useCallback(() => {
      if (!onboardingReady || !user) return;
      refreshActive();
    }, [refreshActive, onboardingReady, user])
  );

  const allDone = tasks.length > 0 && tasks.every((t: Task) => t.done);

  // Single-step complete
  async function onToggle(id: string, done: boolean) {
    if (!user || done || busyId) return;
    setBusyId(id);

    // Optimistic mark
    setTasks((prev: Task[]) => prev.map((t) => (t.id === id ? { ...t, done: true } : t)));

    try {
      await api.patch(`/user-actions/${id}/complete`);
      await refreshActive();
    } catch {
      // rollback if failed
      setTasks((prev: Task[]) => prev.map((t) => (t.id === id ? { ...t, done: false } : t)));
    } finally {
      setBusyId(null);
    }
  }

  // Multi-step +N progress
  async function incrementProgress(id: string, progress: number = 1) {
    if (!user || busyId) return;
    setBusyId(id);
    try {
      const resp = await api.patch<{
        id: string;
        progress: number;
        total: number;
        is_done: boolean;
        next_due_date?: string;
      }>(`/user-actions/${id}/progress`, { progress });

      setTasks((prev: Task[]) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const done = !!resp.is_done;
          const total = Math.max(1, resp.total ?? t.total);
          const prog = done ? total : Math.max(0, resp.progress ?? t.progress);
          return { ...t, progress: prog, total, done };
        })
      );
    } finally {
      setBusyId(null);
    }
  }

  async function markDayComplete() {
    if (!allDone || markingDay) return;
    setMarkingDay(true);
    try {
      await api.post("/user-actions/mark-completed");
      await refreshActive();
    } catch (e) {
      console.log("markDayComplete error", e);
    } finally {
      setMarkingDay(false);
    }
  }

  const frailtyDue = shouldShowFrailtyCTA();
  const primaryHref = frailtyDue ? "/frailty" : "/vaccination";
  const primaryLabel = frailtyDue ? "Start quick frailty check" : "Your Vaccinations";

  return (
    <>
      <WellnessCheckInModal
        visible={checkInVisible}
        onClose={() => setCheckInVisible(false)}
        onSaved={() => {
          refreshCheckedInToday();
          setCheckInVisible(false);
        }}
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Hero / Greeting */}
        <Card style={styles.hero}>
          <View
            accessible
            accessibilityLabel="Greeting"
            style={{ alignItems: "center", marginVertical: 16 }}
          >
            {user ? (
              <>
                <Text style={styles.greetingTitle}>
                  Welcome back,
                  <Text style={styles.greetingName}>{name}!</Text>
                </Text>
                <Text style={styles.greetingSubtitle}>
                  Glad to see you again
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.greetingTitle}>Hello 👋</Text>
                <Text style={styles.greetingSubtitle}>Welcome to LiveWell</Text>
              </>
            )}
          </View>

          {/* Onboarding banner (optional but helpful) */}
          {state !== "ready" && (
            <View style={{
              padding: 10,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 8,
              backgroundColor: "#FFFBEB",
              marginTop: 8,
              width: "100%",
              maxWidth: 720
            }}>
              <Text
                style={{
                  fontFamily: systemFont,
                  fontSize: 18,
                  color: "#92400E",
                  letterSpacing: 0.3,
                  lineHeight: 24,
                }}
              >
                Complete onboarding to unlock goals and the dashboard.
              </Text>

              {state === "needsProfile" && (
                <TouchableOpacity onPress={() => router.push("/onboarding/complete")} style={{ marginTop: 6 }}>
                  <Text style={{ textDecorationLine: "underline" }}>Finish profile setup</Text>
                </TouchableOpacity>
              )}
              {state === "needsFrailty" && (
                <TouchableOpacity onPress={() => router.push("/onboarding/frailty-assessment")} style={{ marginTop: 6 }}>
                  <Text style={{ textDecorationLine: "underline" }}>Start frailty assessment</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Motivation */}
          <View style={styles.motivation}>
            <Text style={styles.mLabel}>Motivation for today</Text>
            <Text style={styles.mQuote}>{getDailyQuote()}</Text>
          </View>

          {/* Primary grid buttons */}
          <View style={{ width: "100%", alignItems: "center" }}>
            <View style={styles.gridButtons}>
              {/* Row 1 */}
              <View style={styles.gridRow}>
                {/* Dashboard / Frailty (Purple) */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.btn,
                    styles.purpleBtn,
                    styles.btnLeft,
                    (!onboardingReady && { opacity: 0.6 }) as any
                  ]}
                  disabled={!onboardingReady}
                  onPress={() => {
                    if (!onboardingReady) return;
                    router.push(primaryHref);
                  }}
                >
                  <Text style={styles.btnText}>{primaryLabel}</Text>
                </TouchableOpacity>

                {/* Daily Check-in (Green) */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.btn,
                    styles.greenBtn,
                    styles.btnRight,
                    checkedInToday && { opacity: 0.6 },
                  ]}
                  onPress={() => !checkedInToday && setCheckInVisible(true)}
                  disabled={checkedInToday}
                >
                  <Text style={styles.btnText}>
                    {checkedInToday ? "Checked in today ✓" : "Complete your daily check-in"}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Row 2 */}
              <View style={styles.gridRow}>
                {/* Resources (Yellow) */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.btn, styles.yellowBtn, styles.btnLeft]}
                  onPress={() => router.push("/resources")}
                >
                  <Text style={styles.btnTextDark}>Check your personalised resources</Text>
                </TouchableOpacity>

                {/* Frailty (Grey) — fixed inversion */}
                {/* <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.btn, styles.greyBtn, styles.btnRight]}
                  onPress={() => router.push(frailtyDue ? "/frailty" : "/dashboard")}
                  disabled={!onboardingReady}
                >
                  <Text style={styles.btnText}>
                    {frailtyDue ? "Start quick frailty check" : "Go to dashboard"}
                  </Text>
                </TouchableOpacity> */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.btn, styles.greyBtn, styles.btnRight]}
                  onPress={() => router.push("/events")}
                  disabled={!onboardingReady}
                >
                  <Text style={styles.btnText}>
                    Explore Events
                  </Text>
                </TouchableOpacity>

              </View>
            </View>
          </View>

          {!user && (
            <View style={styles.authRow}>
              <Link href="/login" asChild>
                <Pressable style={styles.outlineBtn}>
                  <Text style={styles.outlineText}>Log in</Text>
                </Pressable>
              </Link>
              <Link href="/signup" asChild>
                <Pressable style={styles.solidBtn}>
                  <Text style={styles.solidText}>Create account</Text>
                </Pressable>
              </Link>
            </View>
          )}
        </Card>

        <Card style={{ width: "100%", maxWidth: 1040, marginTop: 12 }}>
          <PersonalizedMessagesRN
            limit={5}
            containerStyle={{ padding: 12 }}
            onMessageAction={(id, action) => {
              console.log("message action", id, action);
              if (action === "accept") {
                // Small delay to let the backend process the new goal
                setTimeout(() => {
                  refreshActive();
                }, 800);
              }
            }}
          />
        </Card>

        {/* Active Goals preview */}
        <Card style={{ width: "100%", maxWidth: 1040 }}>
          <DailyRemindersCard />
        </Card>

        {/* Daily checklist */}
        <View style={styles.grid}>
          <Card style={styles.col}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={styles.sectionTitle}>Your Daily Checklist</Text>
              {(loading || onboardingLoading) && <ActivityIndicator />}
            </View>

            {(!onboardingReady) ? (
              <View style={{ padding: 20, alignItems: "center", gap: 10 }}>
                <Text style={{ color: colors.subtext, textAlign: "center" }}>
                  Finish onboarding to see your daily goals.
                </Text>
              </View>
            ) : tasks.length === 0 ? (
              <View style={{ padding: 20, alignItems: "center", gap: 10 }}>
                <Text style={{ color: colors.subtext, textAlign: "center" }}>
                  No goals yet. Start by choosing some goals to build your checklist!
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.outline}
                  onPress={() => router.push("/goals")}
                >
                  <Text style={styles.outlineText}>Choose Goals</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={{ gap: 12 }}>
                  {tasks.map((t: Task) => {
                    // Single-step (styled like multi-step card)
                    if (t.total <= 1) {
                      const pct = t.done ? 100 : 0;
                      const atGoal = t.done || busyId === t.id;

                      return (
                        <View
                          key={t.id}
                          style={{
                            borderWidth: 1,
                            borderColor: colors.border,
                            borderRadius: radius.md,
                            padding: 12,
                            backgroundColor: "white",
                            gap: 8,
                          }}
                        >
                          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                            {/* <Text style={{ fontSize: 16, fontWeight: "800", color: colors.text }}>{t.label}</Text>
                            <Text style={{ color: colors.subtext }}>{t.done ? 1 : 0}/1</Text> */}
                            <Text style={{ fontFamily: systemFont, fontSize: 18, color: colors.text, letterSpacing: 0.3 }}>
                              {t.label}
                            </Text>

                            <Text style={{ fontFamily: systemFont, fontSize: 17, color: colors.subtext }}>
                              {t.done ? 1 : 0}/1
                            </Text>

                          </View>

                          <ProgressBar value={pct} />
                          <Text style={{ color: colors.subtext }}>{pct}% of today’s target</Text>

                          <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
                            <Pressable
                              onPress={() => onToggle(t.id, t.done)}
                              disabled={atGoal}
                              style={({ pressed }) => [
                                atGoal && styles.secondaryBtnDisabled,
                                pressed && !atGoal && styles.secondaryBtnPressed,
                              ]}
                              android_ripple={{ color: "#c7d2fe" }}
                              accessibilityRole="button"
                              accessibilityState={{ disabled: atGoal }}
                              accessibilityLabel={t.done ? `Undo ${t.label}` : `Mark ${t.label} done`}
                            >
                              <Text style={styles.secondaryBtn}>{t.done ? "Undo" : "Mark done"}</Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    }

                    // Multi-step (+1/+5/+10 with progress bar)
                    const pct = t.done ? 100 : Math.round((Math.min(t.total, t.progress) / t.total) * 100);
                    const atGoal = t.progress >= t.total;

                    return (
                      <View
                        key={t.id}
                        style={{
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderRadius: radius.md,
                          padding: 12,
                          backgroundColor: "white",
                          gap: 8,
                        }}
                      >
                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
                          {/* <Text style={{ fontSize: 16, fontWeight: "800", color: colors.text }}>{t.label}</Text>
                          <Text style={{ color: colors.subtext }}>{t.done ? t.total : t.progress}/{t.total}</Text> */}
                          <Text
                            style={{
                              fontFamily: "Inter_400Regular",
                              fontSize: 18,              // larger for better readability
                              color: colors.text,
                              letterSpacing: 0.3,
                            }}
                          >
                            {t.label}
                          </Text>

                          <Text
                            style={{
                              fontFamily: "Inter_400Regular",
                              fontSize: 17,
                              color: colors.subtext,
                              letterSpacing: 0.2,
                            }}
                          >
                            {t.done ? t.total : t.progress}/{t.total}
                          </Text>

                        </View>

                        <ProgressBar value={pct} />
                        <Text style={{ color: colors.subtext }}>{pct}% of today’s target</Text>

                        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
                          <Pressable
                            onPress={() => incrementProgress(t.id)}
                            disabled={atGoal || busyId === t.id || t.done}
                            style={[
                              styles.secondaryBtn,
                              (atGoal || busyId === t.id || t.done) && { opacity: 0.6 },
                            ]}
                            accessibilityLabel={`Add 1 to ${t.label}`}
                          >
                            <Text style={styles.secondaryText}>+1</Text>
                          </Pressable>

                          {t.total >= 5 && (
                            <Pressable
                              onPress={() => incrementProgress(t.id, 5)}
                              disabled={
                                atGoal || busyId === t.id || t.done || (t.progress ?? 0) + 5 > t.total
                              }
                              style={[
                                styles.secondaryBtn,
                                (atGoal || busyId === t.id || t.done || (t.progress ?? 0) + 5 > t.total) && { opacity: 0.6 },
                              ]}
                              accessibilityLabel={`Add 5 to ${t.label}`}
                            >
                              <Text style={styles.secondaryText}>+5</Text>
                            </Pressable>
                          )}

                          {t.total >= 10 && (
                            <Pressable
                              onPress={() => incrementProgress(t.id, 10)}
                              disabled={
                                atGoal || busyId === t.id || t.done || (t.progress ?? 0) + 10 > t.total
                              }
                              style={[
                                styles.secondaryBtn,
                                (atGoal || busyId === t.id || t.done || (t.progress ?? 0) + 10 > t.total) && { opacity: 0.6 },
                              ]}
                              accessibilityLabel={`Add 10 to ${t.label}`}
                            >
                              <Text style={styles.secondaryText}>+10</Text>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* Mark day complete */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.checklistBtn,
                    styles.purpleBtn,
                    (!allDone || markingDay) && { opacity: 0.6 },
                  ]}
                  disabled={!allDone || markingDay}
                  onPress={markDayComplete}
                  accessibilityLabel="Mark day complete"
                >
                  {markingDay ? <ActivityIndicator /> : <Text style={styles.btnTextDark}>Mark day complete</Text>}
                </TouchableOpacity>

                <View style={{ padding: 20, alignItems: "center", gap: 10 }}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[styles.checklistBtn, styles.yellowBtn]}
                    onPress={() => {
                      if (!onboardingReady) {
                        router.push(state === "needsProfile" ? "/onboarding/profile-wizard" : "/onboarding/frailty-assessment");
                      } else {
                        router.push("/goals");
                      }
                    }}
                  >
                    <Text style={styles.btnTextDark}>Choose Goals</Text>
                    <Text style={{ color: colors.subtext, textAlign: "center" }}>Set your goals to tick off!</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </Card>
        </View>

        <Card style={{ width: "100%", maxWidth: 1040, marginTop: 12 }}>
          <ScrapedCards limit={3} />
        </Card>
      </ScrollView>
    </>
  );
}

/* ---------- Local helpers ---------- */
function getNiceName(displayName?: string | null, email?: string | null) {
  if (displayName && displayName.trim()) return displayName.trim();
  if (email) {
    const base = (email.split("@")[0] || "there").replace(/[._-]+/g, " ");
    return base.charAt(0).toUpperCase() + base.slice(1);
  }
  return "there";
}
function getDailyQuote() {
  const quotes = [
    "Small steps still move you forward.",
    "Consistency beats intensity.",
    "Progress, not perfection.",
    "Energy follows action — start tiny.",
    "Your future self thanks you!",
  ];
  const d = new Date();
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return quotes[h % quotes.length];
}

/* ---------- Styles ---------- */
const styles = StyleSheet.create({
  container: { alignItems: "center", padding: 16, gap: 20 },

  hero: { width: "100%", maxWidth: 1040, alignItems: "center", gap: 14 },

  // Headings: no bold, larger size for readability
  // h1: { fontFamily: "Inter_400Regular", fontSize: 34, color: colors.text, textAlign: "center" },
  // h2: { fontFamily: "Inter_400Regular", fontSize: 26, color: "#334155", textAlign: "center" },
  h1: { fontFamily: systemFont, fontSize: 34, color: colors.text, textAlign: "center" },
  h2: { fontFamily: systemFont, fontSize: 26, color: "#334155", textAlign: "center" },


  motivation: {
    backgroundColor: "#F8FAFC",
    borderRadius: radius.md,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
    width: "100%",
  },
  // mLabel: {
  //   fontFamily: "Inter_400Regular",
  //   fontSize: 17,
  //   color: colors.subtext,
  //   textTransform: "uppercase",
  //   letterSpacing: 1, // gentle spacing without bold
  // },
  // mQuote: {
  //   fontFamily: "Inter_400Regular",
  //   fontSize: 20,
  //   color: colors.text,
  //   textAlign: "center",
  //   marginTop: 4,
  // },
  mLabel: { fontFamily: systemFont, fontSize: 17, color: colors.subtext, textTransform: "uppercase", letterSpacing: 1 },
  mQuote: { fontFamily: systemFont, fontSize: 20, color: colors.text, textAlign: "center", marginTop: 4 },

  grid: { width: "100%", maxWidth: 1040, flexDirection: "row", gap: 20, flexWrap: "wrap" },
  col: { flex: 1, minWidth: 320 },

  sectionTitle: {
    marginBottom: 10,
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
    gap: 20,
  },
  // sub: { fontFamily: "Inter_400Regular", color: colors.subtext, fontSize: 17 },
  sub: { fontFamily: systemFont, color: colors.subtext, fontSize: 17 },

  primary: {
    marginTop: 4,
    backgroundColor: colors.indigo,
    borderRadius: radius.md,
    paddingVertical: 16,
    paddingHorizontal: 24,
    minWidth: 260,
    alignItems: "center",
  },
  // primaryText: { fontFamily: "Inter_400Regular", color: "white", fontSize: 19, letterSpacing: 0.2 },
  primaryText: { fontFamily: systemFont, color: "white", fontSize: 19, letterSpacing: 0.2 },

  authRow: { flexDirection: "row", gap: 10, marginTop: 8, justifyContent: "center" },

  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: 20,
    minWidth: 150,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  // outlineText: { fontFamily: "Inter_400Regular", fontSize: 18, color: colors.text },

  solidBtn: {
    backgroundColor: "#EEF2FF",
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: 20,
    minWidth: 170,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  // solidText: { fontFamily: "Inter_400Regular", fontSize: 18, color: colors.indigo },
  outlineText: { fontFamily: systemFont, fontSize: 18, color: colors.text },
  solidText: { fontFamily: systemFont, fontSize: 18, color: colors.indigo },

  btnText: { fontFamily: systemFont, fontSize: 18, color: "#111111", textAlign: "center" },
  btnTextDark: { fontFamily: systemFont, fontSize: 18, color: "#111111", textAlign: "center" },


  outline: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    alignItems: "center",
  },

  gridButtons: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 10,
  },
  gridRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  btn: {
    flex: 1,
    minHeight: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  btnLeft: { marginRight: 6 },
  btnRight: { marginLeft: 6 },

  purpleBtn: { backgroundColor: "#DDD6FE" },
  greenBtn: { backgroundColor: "#BBF7D0" },
  yellowBtn: { backgroundColor: "#FEF9C3" },
  greyBtn: { backgroundColor: "#E5E7EB" },

  // btnText: { fontFamily: "Inter_400Regular", fontSize: 18, color: "#111111", textAlign: "center" },
  // btnTextDark: { fontFamily: "Inter_400Regular", fontSize: 18, color: "#111111", textAlign: "center" },

  checklistBtn: {
    width: "100%",
    minHeight: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginTop: 14,
  },

  secondaryBtn: {
    minHeight: 48,
    minWidth: 64,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#7C3AED",
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 1,
  },
  secondaryBtnPressed: {
    backgroundColor: "#E0E7FF",
    transform: [{ scale: 0.98 }],
  },
  secondaryBtnDisabled: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
  },
  // secondaryText: {
  //   fontFamily: "Inter_400Regular",
  //   fontSize: 18,
  //   color: "#4338CA",
  //   letterSpacing: 0.2,
  // },

  // greetingTitle: {
  //   fontFamily: "Inter_400Regular",
  //   fontSize: 28,
  //   color: "#111827",
  //   textAlign: "center",
  // },
  greetingName: {
    color: "#5c0ab4ff",
    // no weight
  },
  // greetingSubtitle: {
  //   marginTop: 6,
  //   fontFamily: "Inter_400Regular",
  //   fontSize: 18,
  //   color: "#090a0dff",
  //   textAlign: "center",
  // },
  secondaryText: { fontFamily: systemFont, fontSize: 18, color: "#4338CA", letterSpacing: 0.2 },

  greetingTitle: { fontFamily: systemFont, fontSize: 28, color: "#111827", textAlign: "center" },
  greetingSubtitle: { marginTop: 6, fontFamily: systemFont, fontSize: 18, color: "#090a0dff", textAlign: "center" },
});
