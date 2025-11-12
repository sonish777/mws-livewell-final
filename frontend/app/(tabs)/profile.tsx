
import { useFocusEffect } from "@react-navigation/native";
import { Link, router } from "expo-router";
import { getAuth } from "firebase/auth";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View
} from "react-native";
import { StreakCard } from "../../components/Badge";
import Card from "../../components/Card";
import { api } from "../../lib/api";
import { store } from "../../lib/storage";
import { useAuth } from "../../providers/AuthProvider";
import { colors, radius } from "../../theme";



const API_BASE = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8888";
type Task = { id: string; label: string; done: boolean };

type DietaryPrefs = {
  vegetarian: boolean;
  vegan: boolean;
  halal: boolean;
  glutenFree: boolean;
  allergies: string;
};

const DEFAULT_PREFS: DietaryPrefs = {
  vegetarian: false,
  vegan: false,
  halal: false,
  glutenFree: false,
  allergies: "",
};


type ApiGetResp = {
  dietaryPreferences: string[];
  allergies: string[]; // server returns array on GET
};

type AchievementsUserResp = {
  achievements: any[]; // adjust if you have a strict shape
  totalPoints: number;
  progress: { total: number; earned: number; percentage: number };
};
type PointsResp = { points: number; userId: string };

function prefsArrayToBooleans(arr: string[]) {
  const set = new Set(arr.map((s) => s.toLowerCase()));
  return {
    vegetarian: set.has("vegetarian"),
    vegan: set.has("vegan"),
    halal: set.has("halal"),
    glutenFree: set.has("gluten-free"),
  };
}
function booleansToPrefsArray(p: DietaryPrefs) {
  const out: string[] = [];
  if (p.vegetarian) out.push("vegetarian");
  if (p.vegan) out.push("vegan");
  if (p.halal) out.push("halal");
  if (p.glutenFree) out.push("gluten-free");
  return out;
}

async function authHeader() {
  try {
    const token = await getAuth().currentUser?.getIdToken?.();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export default function Profile() {
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = React.useState(false);
  const name = getNiceName(user?.displayName, user?.email);

  // const [streak, setStreak] = React.useState<number>(() => store.get("streak", 0));
  const [completion, setCompletion] = React.useState<number>(() => getTodayCompletion());
  // React.useEffect(() => { store.set("streak", streak); }, [streak]);
const [streak, setStreak] = React.useState<number>(0);
  const refresh = React.useCallback(() => setCompletion(getTodayCompletion()), []);
  React.useEffect(() => { refresh(); }, [refresh]);

  const loadGoalStreak = React.useCallback(async () => {
  if (!user) return;
  try {
    const data = await api.get(`/user-actions/daily-streak`);
    console.log("🚀 ~ Profile ~ data:", data);
    // Assume API returns { currentStreak: number }
    setStreak(data.dailyStreak ?? 0);
  } catch (err) {
    console.warn("Failed to load goal streak:", err);
  }
}, [user]);

  // --- Static Rewards (placeholder values; swap for API later) ---
  const [rewards] = React.useState(() => {
    // Allow overriding via local dev if you want: store.set("rewards", { points: 420, level: 2, nextLevelAt: 600 })
    const fromStore = store.get<{ points: number; level: number; nextLevelAt: number }>(
      "rewards",
      null
    );
    return (
      fromStore || {
        points: 1200,
        level: 3,
        nextLevelAt: 1500,
      }
    );
  });
  const progress = Math.max(0, Math.min(1, rewards.points / rewards.nextLevelAt));

  // --- Dietary Preferences (persist locally) ---
  // const [prefs, setPrefs] = React.useState<DietaryPrefs>(() =>
  //   store.get<DietaryPrefs>("dietary_prefs", DEFAULT_PREFS)
  // );
  // function updatePref<K extends keyof DietaryPrefs>(key: K, value: DietaryPrefs[K]) {
  //   const next = { ...prefs, [key]: value };
  //   setPrefs(next);
  //   store.set("dietary_prefs", next);
  // }


  // ---- Achievements/Points (API-backed) ----
  const [achLoading, setAchLoading] = React.useState(false);
  const [achError, setAchError] = React.useState<string | null>(null);

  const [points, setPoints] = React.useState<number>(0);
  const [achTotal, setAchTotal] = React.useState<number>(0);
  const [achEarned, setAchEarned] = React.useState<number>(0);
  const [achPct, setAchPct] = React.useState<number>(0); // 0–100

  // ---- Dietary (API-backed) ----
  const [prefs, setPrefs] = React.useState<DietaryPrefs>(DEFAULT_PREFS);
  const [allergyText, setAllergyText] = React.useState<string>(""); // UI text field
  const [dietLoading, setDietLoading] = React.useState<boolean>(false);
  const [dietSaving, setDietSaving] = React.useState<boolean>(false);
  const [dietError, setDietError] = React.useState<string | null>(null);

  // initial load
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) return; // not signed in
      setDietLoading(true);
      setDietError(null);
      try {
        const headers = { ...(await authHeader()), accept: "*/*" };
        const res = await fetch(`${API_BASE}/users/dietary-preferences`, { headers });
        if (!res.ok) throw new Error(`GET failed: ${res.status}`);
        const data: ApiGetResp = await res.json();

        if (cancelled) return;
        const booleans = prefsArrayToBooleans(data.dietaryPreferences || []);
        setPrefs((prev) => ({ ...prev, ...booleans, allergies: "" })); // we keep allergies in allergyText
        setAllergyText((data.allergies || []).join(","));
      } catch (e: any) {
        if (!cancelled) setDietError(e?.message || "Could not load preferences");
      } finally {
        if (!cancelled) setDietLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // debounced saver
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  function scheduleSave(next: DietaryPrefs, allergyTxt: string) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      if (!user) return;
      try {
        setDietSaving(true);
        setDietError(null);
        const headers = {
          ...(await authHeader()),
          accept: "*/*",
          "Content-Type": "application/json",
        };
        const body = JSON.stringify({
          dietaryPreferences: booleansToPrefsArray(next),
          // API expects COMMA-SEPARATED STRING on PATCH
          allergies: (allergyTxt || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .join(","),
        });
        const res = await fetch(`${API_BASE}/users/dietary-preferences`, {
          method: "PATCH",
          headers,
          body,
        });
        if (!res.ok) throw new Error(`PATCH failed: ${res.status}`);
        // you could read server response if needed; we just trust success here
      } catch (e: any) {
        setDietError(e?.message || "Could not save preferences");
      } finally {
        setDietSaving(false);
      }
    }, 600); // debounce 600ms
  }

  function updatePref<K extends keyof DietaryPrefs>(key: K, value: DietaryPrefs[K]) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    scheduleSave(next, allergyText);
  }
  function updateAllergiesText(text: string) {
    setAllergyText(text);
    scheduleSave(prefs, text);
  }

  // async function handleSignOut() {
  //   try {
  //     await signOut();
  //   } catch (e) {
  //     console.warn("Sign out failed:", e);
  //   }
  // }
  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();              // from useAuth()
    } catch (e) {
      console.warn("Sign out failed:", e);
    } finally {
      // always take the user to onboarding entry
      router.replace("/"); // or "/onboarding/index" if you prefer explicit
      setSigningOut(false);
    }
  }

  const loadAchievementsAndPoints = React.useCallback(async () => {
    if (!user) return;
    setAchLoading(true);
    setAchError(null);
    try {
      const [ach, pts] = await Promise.all([
        api.get<AchievementsUserResp>("/achievements/user"),
        api.get<PointsResp>("/achievements/user/points"),
      ]);
      setPoints(pts?.points ?? 0);

      const total = ach?.progress?.total ?? 0;
      const earned = ach?.progress?.earned ?? 0;
      const pct = ach?.progress?.percentage ?? 0;

      setAchTotal(total);
      setAchEarned(earned);
      setAchPct(Math.max(0, Math.min(100, pct)));
    } catch (e: any) {
      setAchError(e?.message || "Could not load achievements");
    } finally {
      setAchLoading(false);
    }
  }, [user]);

  // refresh when the screen regains focus
  useFocusEffect(
    React.useCallback(() => {
      loadAchievementsAndPoints();
      loadGoalStreak();
    }, [loadAchievementsAndPoints, loadGoalStreak])
  );

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
      >
        {/* Header / Identity */}

        <Card style={styles.headerCard} accessibilityLabel="Profile header">
          {user ? (
            <>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{initials(name)}</Text>
              </View>
              <Text style={styles.name}>{name}</Text>
              {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
            </>
          ) : (
            <Text style={styles.name}>You're not signed in!</Text>
          )}
          {user &&
            (<Pressable
              style={styles.primaryButton}
              accessibilityRole="button"
              onPress={() => { /* open edit modal later */ }}
            >
              <Text style={styles.primaryButtonText}>Edit Profile</Text>
            </Pressable>)}
        </Card>



        {/* Quick stats */}
        {/* <Card style={styles.block}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
          <View style={styles.statsRow} accessibilityLabel="Quick stats">
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Day Streak</Text>
              <Text style={styles.statValue}>{streak}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Today’s Checklist</Text>
              <Text style={styles.statValue}>{completion}%</Text>
            </View>
          </View>
          <Pressable style={styles.outlineBtn} onPress={refresh} accessibilityRole="button">
            <Text style={styles.outlineText}>Refresh</Text>
          </Pressable>
        </Card> */}

        {/* Streak */}
        {/* <Card style={styles.block}>
          <Text style={styles.sectionTitle}>Your Streak</Text>
          <StreakCard value={streak} />
        </Card> */}
        {/* 
        <Card style={styles.block}>
          <Text style={styles.sectionTitle}>Rewards & Achievements</Text>

          <View style={styles.rewardsRow} accessibilityLabel="Rewards summary">
            <View style={styles.rewardMetric}>
              <Text style={styles.rewardLabel}>Points</Text>
              <Text style={styles.rewardValue}>{rewards.points}</Text>
            </View>
            <View style={styles.rewardMetric}>
              <Text style={styles.rewardLabel}>Level</Text>
              <Text style={styles.rewardValue}>Lv. {rewards.level}</Text>
            </View>
          </View>

          <View accessible accessibilityLabel="Progress to next level" style={styles.progressWrap}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
            <Text style={styles.progressText}>
              {Math.round(progress * 100)}% to next level ({rewards.points}/{rewards.nextLevelAt})
            </Text>
          </View>

          <Pressable
            style={[styles.primary, { alignSelf: "flex-start" }]}
            onPress={() => {
            
              console.log("Claim reward pressed (static)");
            }}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>Claim Streak Bonus</Text>
          </Pressable>

      
          <View style={{ marginTop: 8 }}>
            
            <Achievements />
          </View>
        </Card> */}

        {/* Dietary Preferences */}
        {/* <Card style={styles.block}>
          <Text style={styles.sectionTitle}>Dietary Preferences</Text>

          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Vegetarian</Text>
            <Switch
              value={prefs.vegetarian}
              onValueChange={(v) => updatePref("vegetarian", v)}
              accessibilityLabel="Vegetarian preference"
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Vegan</Text>
            <Switch
              value={prefs.vegan}
              onValueChange={(v) => updatePref("vegan", v)}
              accessibilityLabel="Vegan preference"
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Halal</Text>
            <Switch
              value={prefs.halal}
              onValueChange={(v) => updatePref("halal", v)}
              accessibilityLabel="Halal preference"
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Gluten-free</Text>
            <Switch
              value={prefs.glutenFree}
              onValueChange={(v) => updatePref("glutenFree", v)}
              accessibilityLabel="Gluten free preference"
            />
          </View>

          <View style={{ marginTop: 8 }}>
            <Text style={styles.prefLabel}>Allergies (comma-separated)</Text>
            <TextInput
              placeholder="e.g., peanuts, shellfish"
              value={prefs.allergies}
              onChangeText={(t) => updatePref("allergies", t)}
              style={styles.input}
              multiline
              accessibilityLabel="Allergies input"
            />
          </View>

          <Pressable
            style={[styles.outline, { alignSelf: "flex-start", marginTop: 6 }]}
            onPress={() => console.log("Dietary preferences saved locally")}
            accessibilityRole="button"
          >
            <Text style={styles.outlineText}>Saved locally ✓</Text>
          </Pressable>
        </Card> */}

        {/* DASHBOARD GRID (aligned with leaderboard) */}
        <View style={styles.grid}>
          {/* LEFT COLUMN */}
          <View style={styles.col}>
            {/* Quick Stats */}
            <Card style={[styles.card]}>
              <CardHeader
                title="Quick Stats"
                badgeText="Today"
                onRefresh={refresh}
              />
              <View style={styles.metricRow}>
                <Metric label="Day Streak" value={streak} accessibilityLabel="Day streak metric" />
                <Metric label="Today’s Checklist" value={`${completion}%`} accessibilityLabel="Checklist completion metric" />
              </View>
            </Card>

            {/* Streak */}
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Your Streak</Text>
              <StreakCard value={streak} />
              <View style={styles.notice}>
                <Text style={styles.noticeTitle}>Keep it up! </Text>
                <Text style={styles.noticeBody}>Check in daily to grow your streak and unlock weekly bonuses.</Text>
              </View>
            </Card>
          </View>

          {/* RIGHT COLUMN */}
          <View style={styles.col}>
            {/* Rewards & Achievements */}
            <Card style={styles.card}>
              {/* <CardHeader
                title="Rewards & Achievements"
                badgeText={achLoading ? "Loading…" : `Progress`}
                onRefresh={loadAchievementsAndPoints}
              /> */}

              <CardHeader
                title="Rewards & Achievements"
                badgeText={undefined}
                onRefresh={loadAchievementsAndPoints}
              />
              {!achLoading && !achError ? (
                <View style={[styles.badge, { alignSelf: "flex-end", marginTop: -32 }]}>
                  <Text style={styles.badgeTxt}>Synced</Text>
                </View>
              ) : null}

              {achError ? (
                <View style={[styles.notice, { backgroundColor: "#fef2f2", borderColor: "#fecaca" }]}>
                  <Text style={[styles.noticeTitle, { color: "#991b1b" }]}>Couldn’t load</Text>
                  <Text style={[styles.noticeBody, { color: "#991b1b" }]}>{achError}</Text>
                </View>
              ) : null}

              {/* Metrics */}
              <View style={styles.metricRow}>
                <Metric label="Points" value={points} />
                <Metric label="Achievements" value={`${achEarned}/${achTotal}`} subvalue="earned / total" />
              </View>

              {/* Progress bar */}
              <View accessible accessibilityLabel="Overall achievement progress" style={styles.progressWrap}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${achPct}%` }]} />
                </View>
                <Text style={styles.progressText}>{Math.round(achPct)}% complete</Text>
              </View>

              {/* Optional: keep your existing Achievements gallery component */}
              {/* <View style={{ marginTop: 12 }}>
                <Text style={[styles.sectionTitle, { fontSize: 16 }]}>My Achievements</Text>
                <Achievements />
              </View> */}
            </Card>


            {/* Dietary Preferences */}
            {/* <Card style={styles.card}>
              <CardHeader
                title="Dietary Preferences"
                badgeText="Personalisation"
              />
              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Vegetarian</Text>
                <Switch value={prefs.vegetarian} onValueChange={(v) => updatePref("vegetarian", v)} />
              </View>
              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Vegan</Text>
                <Switch value={prefs.vegan} onValueChange={(v) => updatePref("vegan", v)} />
              </View>
              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Halal</Text>
                <Switch value={prefs.halal} onValueChange={(v) => updatePref("halal", v)} />
              </View>
              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Gluten-free</Text>
                <Switch value={prefs.glutenFree} onValueChange={(v) => updatePref("glutenFree", v)} />
              </View>

              <View style={{ marginTop: 8 }}>
                <Text style={styles.prefLabel}>Allergies (comma-separated)</Text>
                <TextInput
                  placeholder="e.g., peanuts, shellfish"
                  value={prefs.allergies}
                  onChangeText={(t) => updatePref("allergies", t)}
                  style={styles.input}
                  multiline
                />
              </View>

              <View style={[styles.notice, { marginTop: 10 }]}>
                <Text style={styles.noticeTitle}>Heads up</Text>
                <Text style={styles.noticeBody}>
                  Saved locally for now. We’ll sync to your profile once the API is connected.
                </Text>
              </View>
            </Card> */}
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Dietary Preferences</Text>

                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  {dietLoading ? (
                    <View style={styles.badge}><Text style={styles.badgeTxt}>Loading…</Text></View>
                  ) : dietSaving ? (
                    <View style={[styles.badge, { backgroundColor: "#fff7ed", borderColor: "#fed7aa" }]}>
                      <Text style={[styles.badgeTxt, { color: "#9a3412" }]}>Saving…</Text>
                    </View>
                  ) : dietError ? (
                    <View style={[styles.badge, { backgroundColor: "#fef2f2", borderColor: "#fecaca" }]}>
                      <Text style={[styles.badgeTxt, { color: "#991b1b" }]}>Offline</Text>
                    </View>
                  ) : (
                    <View style={[styles.badge, { backgroundColor: "#ecfdf5", borderColor: "#bbf7d0" }]}>
                      <Text style={[styles.badgeTxt, { color: "#065f46" }]}>Synced</Text>
                    </View>
                  )}
                </View>
              </View>

              {dietError ? (
                <View style={[styles.notice, { backgroundColor: "#fef2f2", borderColor: "#fecaca" }]}>
                  <Text style={[styles.noticeTitle, { color: "#991b1b" }]}>Couldn’t sync</Text>
                  <Text style={[styles.noticeBody, { color: "#991b1b" }]}>{dietError}</Text>
                </View>
              ) : null}

              {dietLoading ? (
                <View style={{ paddingVertical: 12, alignItems: "center" }}>
                  <ActivityIndicator />
                </View>
              ) : (
                <>
                  <View style={styles.prefRow}>
                    <Text style={styles.prefLabel}>Vegetarian</Text>
                    <Switch value={prefs.vegetarian} onValueChange={(v) => updatePref("vegetarian", v)} />
                  </View>
                  <View style={styles.prefRow}>
                    <Text style={styles.prefLabel}>Vegan</Text>
                    <Switch value={prefs.vegan} onValueChange={(v) => updatePref("vegan", v)} />
                  </View>
                  <View style={styles.prefRow}>
                    <Text style={styles.prefLabel}>Halal</Text>
                    <Switch value={prefs.halal} onValueChange={(v) => updatePref("halal", v)} />
                  </View>
                  <View style={styles.prefRow}>
                    <Text style={styles.prefLabel}>Gluten-free</Text>
                    <Switch value={prefs.glutenFree} onValueChange={(v) => updatePref("glutenFree", v)} />
                  </View>

                  {/* <View style={{ marginTop: 8 }}>
                    <Text style={styles.prefLabel}>Allergies (comma-separated)</Text>
                    <TextInput
                      placeholder="e.g., nuts, dairy"
                      value={allergyText}
                      onChangeText={updateAllergiesText}
                      style={styles.input}
                      multiline
                    />
                  </View> */}
                </>
              )}
            </Card>

          </View>
        </View>

        {/* Account */}
        <Card style={styles.block}>
          <Text style={styles.sectionTitle}>Account</Text>

          {!user ? (
            <>
              {/* Friendly guest info banner */}
              <View style={styles.infoBanner}>
                <Text style={styles.infoText}>
                  You’re browsing as a guest. Log in to save your progress and sync across devices.
                </Text>
              </View>

              <View style={{ gap: 12, marginTop: 8 }}>
                <Link href="/login?next=/profile" asChild>
                  <Pressable style={styles.primary}>
                    <Text style={styles.primaryText}>Log in</Text>
                  </Pressable>
                </Link>
                <Link href="/signup?next=/profile" asChild>
                  <Pressable style={styles.outline}>
                    <Text style={styles.outlineText}>Create account</Text>
                  </Pressable>
                </Link>
              </View>
            </>
          ) : (
            <>
              {user.email ? (
                <Text style={{ fontSize: 16, color: colors.subtext, marginBottom: 8 }}>
                  Signed in as {user.email}
                </Text>
              ) : null}
              {/* <Pressable
                style={[styles.primary, { backgroundColor: "#e11d48" }]}
                onPress={handleSignOut}
                accessibilityRole="button"
              >
                <Text style={styles.primaryText}>Sign out</Text>
              </Pressable> */}
              <Pressable
                style={[styles.primary, { backgroundColor: "#e11d48", opacity: signingOut ? 0.6 : 1 }]}
                onPress={handleSignOut}
                disabled={signingOut}
                accessibilityRole="button"
              >
                <Text style={styles.primaryText}>{signingOut ? "Signing out…" : "Sign out"}</Text>
              </Pressable>

            </>
          )}
        </Card>

        {/* Spacer so last card isn't under the tab bar */}
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

/* helpers */
// type Task = { id: string; label: string; done: boolean };
function dayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
function getTodayCompletion(): number {
  try {
    const arr = store.get<Task[]>("tasks:" + dayKey(), []);
    if (!arr.length) return 0;
    const done = arr.filter((x) => x.done).length;
    return Math.round((done / arr.length) * 100);
  } catch {
    return 0;
  }
}
function getNiceName(displayName?: string | null, email?: string | null) {
  if (displayName && displayName.trim()) return displayName.trim();
  if (email) {
    const base = (email.split("@")[0] || "there").replace(/[._-]+/g, " ");
    return base[0].toUpperCase() + base.slice(1);
  }
  return "there";
}
function initials(s: string) {
  return (
    s
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}
function CardHeader({
  title,
  badgeText,
  onRefresh,
}: {
  title: string;
  badgeText?: string;
  onRefresh?: () => void;
}) {
  return (
    <View style={styles.cardHeader}>
      <Text style={styles.cardTitle}>{title}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {badgeText ? (
          <View style={styles.badge}>
            <Text style={styles.badgeTxt}>{badgeText}</Text>
          </View>
        ) : null}
        {onRefresh ? (
          <Pressable onPress={onRefresh} accessibilityRole="button">
            <Text style={styles.refreshTxt}>Refresh</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Metric({
  label,
  value,
  subvalue,
  accessibilityLabel,
}: {
  label: string;
  value: string | number;
  subvalue?: string;
  accessibilityLabel?: string;
}) {
  return (
    <View style={styles.metricCard} accessibilityLabel={accessibilityLabel || label}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      {subvalue ? <Text style={styles.metricSub}>{subvalue}</Text> : null}
    </View>
  );
}


/* styles */
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  container: { alignItems: "center", padding: 16, gap: 16 },

  // Header card: gentle tint + subtle shadow
  headerCard: {
    width: "100%",
    maxWidth: 1040,
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F8FAFF",         // soft indigo-tint
    borderColor: "#E5E7EB",
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  avatarCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    borderColor: "#E0E7FF",
    borderWidth: 1,
    marginBottom: 6,
  },
  avatarText: { fontSize: 28, fontWeight: "700", color: colors.indigo },
  name: { fontSize: 22, fontWeight: "600", color: colors.text },
  email: { fontSize: 16, color: colors.subtext },

  // Guest badge chip
  guestBadge: {
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "#E0E7FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },
  guestBadgeText: { fontSize: 12, color: "#3730A3" },

  // Primary CTA button styles reused below
  primary: {
    backgroundColor: colors.indigo,
    padding: 16,
    borderRadius: radius.md,
    alignItems: "center",
  },
  primaryText: { color: "white", fontSize: 18, fontWeight: "700" },

  primaryButton: {
    marginTop: 6,
    backgroundColor: colors.indigo,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  primaryButtonText: { color: "white", fontSize: 16, fontWeight: "600" },

  // Content blocks match container width
  block: {
    width: "100%",
    maxWidth: 1040,
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.text },

  statsRow: { flexDirection: "row", gap: 12, flexWrap: "wrap", justifyContent: "center", width: "100%" },
  statCard: {
    flexGrow: 1,
    minWidth: 220,
    padding: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
  },
  statLabel: { fontSize: 14, color: "#6B7280", marginBottom: 6 },
  statValue: { fontSize: 26, fontWeight: "700", color: colors.text },

  outlineBtn: {
    alignSelf: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
  },
  outlineText: { fontSize: 16, color: colors.text, fontWeight: "600" },
  outline: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
  },

  // Guest info banner
  infoBanner: {
    borderRadius: radius.md,
    backgroundColor: "#F1F5FF",
    borderWidth: 1,
    borderColor: "#DBEAFE",
    padding: 12,
    marginTop: 4,
  },
  infoText: { fontSize: 14, color: "#1E3A8A" },
  // Rewards
  rewardsRow: {
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
    width: "100%",
  },
  rewardMetric: {
    flexGrow: 1,
    minWidth: 160,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FAFAFF",
  },
  rewardLabel: { fontSize: 12, color: colors.subtext, marginBottom: 6 },
  rewardValue: { fontSize: 22, fontWeight: "700", color: colors.text },

  // progressWrap: { width: "100%", gap: 6, marginTop: 4 },
  // progressTrack: {
  //   height: 10,
  //   backgroundColor: "#E5E7EB",
  //   borderRadius: 999,
  //   overflow: "hidden",
  // },
  // progressFill: {
  //   height: 10,
  //   backgroundColor: colors.indigo,
  //   borderRadius: 999,
  // },
  // progressText: { fontSize: 12, color: colors.subtext },

  // Dietary
  prefRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  prefLabel: { fontSize: 16, color: colors.text },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    fontSize: 16,
    minHeight: 44,
    backgroundColor: "#FFFFFF",
  },
  // Grid (mirrors leaderboard)
  grid: {
    width: "100%",
    maxWidth: 1040,
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
  },
  col: {
    flexBasis: 0,
    flexGrow: 1,
    minWidth: 320,
    gap: 12,
  },

  // Card look aligned to leaderboard
  card: {
    width: "100%",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 12,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  cardTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },
  badgeTxt: { fontSize: 12, color: "#3730A3", fontWeight: "600" },
  refreshTxt: { color: "#2563eb", fontWeight: "700" },

  // Metrics (dashboard tiles)
  metricRow: {
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
    width: "100%",
  },
  metricCard: {
    flexGrow: 1,
    minWidth: 160,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FAFAFF",
  },
  metricLabel: { fontSize: 12, color: colors.subtext, marginBottom: 6 },
  metricValue: { fontSize: 24, fontWeight: "700", color: colors.text },
  metricSub: { fontSize: 12, color: colors.subtext },

  // Notices (soft info banners)
  notice: {
    marginTop: 8,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: "#F1F5FF",
    borderWidth: 1,
    borderColor: "#DBEAFE",
    gap: 4,
  },
  noticeTitle: { fontSize: 14, fontWeight: "700", color: "#1E3A8A" },
  noticeBody: { fontSize: 13, color: "#1E3A8A" },

  // Progress
  progressWrap: { width: "100%", gap: 6, marginTop: 4 },
  progressTrack: {
    height: 10,
    backgroundColor: "#E5E7EB",
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: 10,
    backgroundColor: colors.indigo,
    borderRadius: 999,
  },
  progressText: { fontSize: 12, color: colors.subtext },

});
