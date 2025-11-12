// app/leaderboard/LeaderboardScreen.tsx
import { useRouter } from "expo-router";
import * as React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { api } from "../../lib/api";
import { useAuth } from "../../providers/AuthProvider";
import { useFocusEffect } from "@react-navigation/native";

type Badge = {
  key: string;
  title: string;
  icon: string;
  points: number;
  category: string;
};

type UserAchievement = {
  _id: string;
  user_id: string;
  achievement_id: {
    _id: string;
    key: string;
    title: string;
    description: string;
    icon: string;
    points: number;
    category: string;
    type: string;
  };
  earned_at: string;
  seen: boolean;
};

type Achievement = {
  _id: string;
  key: string;
  title: string;
  description: string;
  icon: string;
  points: number;
  category: string;
  type: string;
  is_active: boolean;
  is_hidden: boolean;
};

type UserAchievementsResponse = {
  achievements: UserAchievement[];
  totalPoints: number;
  progress: {
    total: number;
    earned: number;
    percentage: number;
  };
};

type AllAchievementsResponse = {
  count: number;
  achievements: Achievement[];
};

type WeeklyPayload = {
  start: string;
  end: string;
  leaderboard: Array<{
    userId: string;
    name?: string;
    rank?: number;
    checkinsThisWeek?: number;
    goalsCompletedThisWeek?: number;
    score?: number;
    achievementPoints?: number;
    totalAchievements?: number;
    topBadges?: Badge[];
    isCurrentUser?: boolean;
  }>;
};

interface Person {
  id: string;
  name: string;
  avatar: string;
  checkIns: number;
  goalStreak: number;
  score: number;
  rank: number;
  achievementPoints: number;
  totalAchievements: number;
  topBadges: Badge[];
  isCurrentUser?: boolean;
}

interface WeeklyMilestone {
  title: string;
  description: string;
  icon: string;
  earned: boolean;
}

export default function LeaderboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const authReady = user !== undefined;

  const [rows, setRows] = React.useState<Person[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [serverWeekLabel, setServerWeekLabel] = React.useState<string | null>(null);
  const [allTimeRows, setAllTimeRows] = React.useState<Person[]>([]);
  const [allTimeLoading, setAllTimeLoading] = React.useState(false);
  const [allTimeError, setAllTimeError] = React.useState<string | null>(null);

  const localWeekLabel = React.useMemo(() => {
    const d = new Date();
    const day = d.getDay();
    const diffToMon = (day + 6) % 7;
    const monday = new Date(d); monday.setDate(d.getDate() - diffToMon);
    const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    const fmt = (x: Date) => x.toLocaleDateString([], { month: "short", day: "numeric" });
    return `Week of ${fmt(monday)}–${fmt(sunday)}`;
  }, []);

  function weekLabelFromServer(startISO?: string, endISO?: string) {
    if (!startISO || !endISO) return null;
    const start = new Date(startISO);
    const end = new Date(endISO);
    const fmt = (d: Date) => d.toLocaleDateString([], { month: "short", day: "numeric" });
    return `Week of ${fmt(start)}–${fmt(end)}`;
  }

  function sortRows(a: Person, b: Person) {
    return (
      (b.score ?? 0) - (a.score ?? 0) ||
      (b.checkIns ?? 0) - (a.checkIns ?? 0) ||
      (b.goalStreak ?? 0) - (a.goalStreak ?? 0)
    );
  }

  function anonymize(userId: string) {
    if (!userId) return "Member";
    return `Member ${userId.slice(-4)}`;
  }
  function safeName(n?: string) {
    if (!n) return undefined;
    const trimmed = n.trim();
    if (!trimmed) return undefined;
    if (trimmed.includes("@")) return trimmed.split("@")[0];
    return trimmed;
  }

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<WeeklyPayload>("/leaderboard/weekly");
      const { start, end, leaderboard } = res ?? {};
      setServerWeekLabel(weekLabelFromServer(start, end));

      const mapped: Person[] = (leaderboard ?? [])
        .map((r) => {
          const isMe =
            !!user && (r.isCurrentUser === true || r.userId === (user as any).uid);
          const displayName = isMe ? "You" : (safeName(r.name) || anonymize(r.userId));
          return {
            id: r.userId,
            name: displayName,
            avatar: isMe ? "🫶" : "👤",
            checkIns: Math.min(7, r.checkinsThisWeek ?? 0),
            goalStreak: Math.min(7, r.goalsCompletedThisWeek ?? 0),
            score: r.score ?? 0,
            rank: r.rank ?? 0,
            achievementPoints: r.achievementPoints ?? 0,
            totalAchievements: r.totalAchievements ?? 0,
            topBadges: r.topBadges ?? [],
            isCurrentUser: isMe,
          };
        })
        .sort(sortRows)
        .map((p, i) => ({ ...p, rank: p.rank || i + 1 }));

      setRows(mapped);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load leaderboard");
      setRows([]);
      setServerWeekLabel(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadAllTime = React.useCallback(async () => {
    setAllTimeLoading(true);
    setAllTimeError(null);

    try {
      const res = await api.get<{ leaderboard: any[] }>("/leaderboard/all-time");
      const mapped: Person[] = (res?.leaderboard ?? [])
        .map((r) => {
          const isMe = !!user && (r.isCurrentUser === true || r.userId === (user as any).uid);
          return {
            id: r.userId,
            name: isMe ? "You" : (safeName(r.name) || anonymize(r.userId)),
            avatar: isMe ? "🫶" : "👤",
            checkIns: 0, // not available in all-time
            goalStreak: 0, // not available
            score: 0, // optional
            rank: r.rank ?? 0,
            achievementPoints: r.achievementPoints ?? 0,
            totalAchievements: r.totalAchievements ?? 0,
            topBadges: r.badges ?? [],
            isCurrentUser: isMe,
          };
        })
        .sort(sortRows)
        .map((p, i) => ({ ...p, rank: p.rank || i + 1 }));

      setAllTimeRows(mapped);
    } catch (e: any) {
      setAllTimeError(e?.message ?? "Failed to load all-time leaderboard");
      setAllTimeRows([]);
    } finally {
      setAllTimeLoading(false);
    }
  }, [user]);


  React.useEffect(() => {
    if (!authReady) return;
    load();
    loadAllTime();
  }, [authReady, load, loadAllTime]);

  useFocusEffect(
    React.useCallback(() => {
      if (authReady) {
        load();
        loadAllTime();
      }
    }, [authReady, load, loadAllTime])
  );

  if (!authReady) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#f9fafb" }}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Preparing your Leaderboard...</Text>
      </View>
    );
  }

  const achievements: WeeklyMilestone[] = [
    { title: "Weekly Checker", description: "Completed all 7 check-ins", icon: "🗓️", earned: !!rows.find(p => p.isCurrentUser && p.checkIns >= 7) },
    { title: "Goal Streak", description: "Marked goals complete 5+ days", icon: "✅", earned: !!rows.find(p => p.isCurrentUser && p.goalStreak >= 5) },
    { title: "Top 3", description: "Finished on the podium", icon: "🥉", earned: !!rows.find(p => p.isCurrentUser && p.rank <= 3) },
    { title: "Consistency", description: "Check-in ≥4 days", icon: "📈", earned: !!rows.find(p => p.isCurrentUser && p.checkIns >= 4) },
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backTxt}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Community Health Board</Text>
        <View style={{ width: 64 }} />
      </View>

      {/* Subheader */}
      <View style={{ alignItems: "center", marginBottom: 8 }}>
        {/* <Text style={styles.sub1}>Celebrating healthy habits together!</Text> */}
        <Text style={styles.sub2}>Everyone's wellness journey matters</Text>
      </View>

      {/* Dashboard-like responsive grid */}
      <View style={styles.grid}>
        {/* LEFT COLUMN */}
        <View style={styles.col}>
          {/* --- THIS WEEK'S HEALTH HEROES --- */}
          <View style={[styles.card]}>
            {/* <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>This Week's Health Heroes</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={styles.badge}>
                  <Text style={styles.badgeTxt}>{serverWeekLabel ?? localWeekLabel}</Text>
                </View>
                <Pressable onPress={load} accessibilityRole="button">
                  <Text style={{ color: "#2563eb", fontWeight: "700" }}>Refresh</Text>
                </Pressable>
              </View>
            </View> */}

            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>This Week's Health Heroes</Text>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8, gap: 8 }}>
                <View style={[styles.badge, { flex: 1 }]}>
                  <Text style={styles.badgeTxt} numberOfLines={1}>{serverWeekLabel ?? localWeekLabel}</Text>
                </View>
                <Pressable onPress={load} accessibilityRole="button">
                  <Text style={{ color: "#2563eb", fontWeight: "700" }}>Refresh</Text>
                </Pressable>
              </View>
            </View>

            {loading && (
              <View style={{ padding: 12, alignItems: "center" }}>
                <ActivityIndicator />
              </View>
            )}

            {!!error && !loading && (
              <View style={{ padding: 12 }}>
                <Text style={{ color: "#991b1b" }}>Couldn't load leaderboard: {error}</Text>
              </View>
            )}

            {!loading && !error && (
              <View style={{ gap: 12 }}>
                {rows.map((p, idx) => (
                  <View
                    key={p.id}
                    style={[styles.rowCard, p.isCurrentUser ? styles.rowCardActive : styles.rowCardDefault]}
                    accessibilityLabel={`${p.name}, rank ${p.rank}`}
                  >
                    <View style={styles.rowLeft}>
                      <View style={[styles.rankCircle, rankColor(idx)]}>
                        <Text style={styles.rankTxt}>{p.rank}</Text>
                      </View>
                      <View style={styles.avatarBlock}>
                        <View style={styles.avatarCircle}><Text style={{ fontSize: 26 }}>{p.avatar}</Text></View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.personName}>
                            {p.name}
                            {p.isCurrentUser ? <Text style={{ color: "#2563eb" }}> (You!)</Text> : null}
                          </Text>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2, flexWrap: "wrap" }}>
                            <Text style={{ fontSize: 12, color: "#6b7280" }}>Score: {p.score}</Text>
                            {p.achievementPoints > 0 && (
                              <View style={styles.miniAchievementBadge}>
                                <Text style={styles.miniAchievementText}>🏆 {p.achievementPoints}</Text>
                              </View>
                            )}
                          </View>
                          {p.topBadges.length > 0 && (
                            <View style={{ flexDirection: "row", gap: 4, marginTop: 4, flexWrap: "wrap" }}>
                              {p.topBadges.slice(0, 2).map((badge, i) => (
                                <View key={i} style={styles.topBadgeInline}>
                                  <Text style={{ fontSize: 10 }}>{badge.icon}</Text>
                                  <Text style={styles.topBadgeInlineText} numberOfLines={1}>{badge.title}</Text>
                                </View>
                              ))}
                              {p.topBadges.length > 2 && (
                                <View style={[styles.topBadgeInline, { backgroundColor: "#e5e7eb" }]}>
                                  <Text style={styles.topBadgeInlineText}>+{p.topBadges.length - 2}</Text>
                                </View>
                              )}
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                    <View style={styles.rowRight}>
                      <Stat label="Check-ins" value={`${p.checkIns}/7`} valueStyle={{ color: "#2563eb" }} />
                      <Stat label="Goals" value={`${p.goalStreak}/7`} valueStyle={{ color: "#7c3aed" }} />
                    </View>
                  </View>
                ))}

                {rows.length === 0 && (
                  <View style={{ padding: 12 }}>
                    <Text style={{ color: "#6b7280" }}>
                      No weekly data yet. Start checking in and marking goals complete!
                    </Text>
                  </View>
                )}
              </View>
            )}

            {!loading && !error && rows.find(r => r.isCurrentUser) && (
              <View style={styles.notice}>
                <Text style={styles.noticeTitle}>Great Job!</Text>
                <Text style={styles.noticeBody}>
                  Keep up your daily check-ins and goal streak to climb the board.
                </Text>
              </View>
            )}
          </View>
          {/* --- TOP 5 ALL-TIME --- */}
          {/* TOP 5 ALL-TIME LEADERBOARD - BENTO GRID */}
          <View style={[styles.card, { marginBottom: 16 }]}>
            <Text style={styles.cardTitle}>Top {Math.min(allTimeRows.filter(u => u.achievementPoints > 0).length, 5)} All-Time</Text>

            {allTimeLoading && (
              <View style={{ padding: 12, alignItems: "center" }}>
                <ActivityIndicator />
              </View>
            )}

            {!!allTimeError && !allTimeLoading && (
              <View style={{ padding: 12 }}>
                <Text style={{ color: "#991b1b" }}>Couldn't load leaderboard: {allTimeError}</Text>
              </View>
            )}

            {!allTimeLoading && !allTimeError && allTimeRows.filter(u => u.achievementPoints > 0).length > 0 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
                {allTimeRows
                  .filter(u => u.achievementPoints > 0)
                  .slice(0, 5)
                  .map((p, idx) => (
                    <View
                      key={p.rank}
                      style={{
                        width: '48%',
                        padding: 12,
                        marginBottom: 12,
                        borderRadius: 12,
                        backgroundColor: p.isCurrentUser ? "#dbeafe" : "#f9fafb",
                        borderWidth: 1,
                        borderColor: "#e5e7eb",
                      }}
                    >
                      {/* Rank */}
                      <View style={[styles.rankCircle, rankColor(idx), { alignSelf: "flex-start" }]}>
                        <Text style={styles.rankTxt}>{p.rank}</Text>
                      </View>

                      {/* Avatar */}
                      <View style={[styles.avatarCircle, { marginVertical: 8, alignSelf: "center" }]}>
                        <Text style={{ fontSize: 28 }}>{p.avatar ?? p.name[0]}</Text>
                      </View>

                      {/* Name */}
                      <Text
                        style={{
                          fontWeight: "700",
                          fontSize: 18,
                          textAlign: "center",
                          marginBottom: 4,
                          flexShrink: 1,
                        }}
                      // numberOfLines={1}
                      >
                        {p.name}
                        {p.isCurrentUser ? " (You!)" : ""}
                      </Text>

                      {/* Achievement Points */}
                      <Text style={{ fontSize: 15, color: "#2563eb", textAlign: "center", marginBottom: 4 }}>
                        🏆 {p.achievementPoints} pts
                      </Text>

                      {/* Badges */}
                      {p.topBadges.length > 0 && (
                        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 4 }}>
                          {p.topBadges.map((b, i) => (
                            <View
                              key={i}
                              style={{
                                maxWidth: 60,
                                paddingHorizontal: 2,
                                paddingVertical: 1,
                                backgroundColor: "#f3f4f6",
                                borderRadius: 6,
                                flexDirection: "row",
                                alignItems: "center",
                              }}
                            >
                              <Text style={{ fontSize: 18, marginRight: 2 }}>{b.icon}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
              </View>
            )}

            {!allTimeLoading && !allTimeError && allTimeRows.filter(u => u.achievementPoints > 0).length === 0 && (
              <View style={{ padding: 12 }}>
                <Text style={{ color: "#6b7280" }}>No all-time leaderboard data yet.</Text>
              </View>
            )}
          </View>

        </View>

        {/* RIGHT COLUMN remains the same */}
        <View style={styles.col}>
          {rows.find(r => r.isCurrentUser) && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>My Badges & Achievements</Text>
              <UserBadgesSection rows={rows} />
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Weekly Milestones</Text>
            <View style={{ gap: 10 }}>
              {achievements.map((a, i) => (
                <View key={i} style={[styles.achRow, a.earned ? styles.achEarned : styles.achNotEarned]}>
                  <Text style={{ fontSize: 22, marginRight: 8 }}>{a.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.achTitle, { color: a.earned ? "#166534" : "#4b5563" }]}>{a.title}</Text>
                    <Text style={[styles.achDesc, { color: a.earned ? "#16a34a" : "#6b7280" }]}>{a.description}</Text>
                  </View>
                  {a.earned ? <Text style={{ fontSize: 20, color: "#16a34a" }}>✓</Text> : null}
                </View>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Your Week</Text>
            <WeeklySummary rows={rows} />
          </View>

          <View style={[styles.card, { backgroundColor: "#eef2ff", borderColor: "#c7d2fe" }]}>
            <View style={{ alignItems: "center" }}>
              <Text style={{ fontSize: 28, marginBottom: 6 }}>🌟</Text>
              <Text style={[styles.sectionTitle, { color: "#3730a3", marginBottom: 6 }]}>You're Amazing!</Text>
              <Text style={{ fontSize: 16, color: "#4338ca", textAlign: "center" }}>
                Every healthy choice you make is a victory worth celebrating.
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

}

function UserBadgesSection({ rows }: { rows: Person[] }) {
  const mine = rows.find(r => r.isCurrentUser);
  const [allAchievements, setAllAchievements] = React.useState<UserAchievementsResponse | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!mine) return;

    const loadAchievements = async () => {
      setLoading(true);
      try {
        const data = await api.get<UserAchievementsResponse>("/achievements/user");
        setAllAchievements(data);
      } catch (error) {
        console.log("Failed to load achievements:", error);
      } finally {
        setLoading(false);
      }
    };

    loadAchievements();
  }, [mine]);

  useFocusEffect(
    React.useCallback(() => {
      if (!mine) return;

      const loadAchievements = async () => {
        setLoading(true);
        try {
          const data = await api.get<UserAchievementsResponse>("/achievements/user");
          setAllAchievements(data);
        } catch (error) {
          console.log("Failed to load achievements:", error);
        } finally {
          setLoading(false);
        }
      };

      loadAchievements();
    }, [mine])
  );

  if (!mine) return null;

  const displayData = allAchievements || {
    totalPoints: mine.achievementPoints,
    progress: { total: 12, earned: mine.totalAchievements, percentage: 0 },
    achievements: mine.topBadges.map(b => ({
      _id: b.key,
      user_id: mine.id,
      achievement_id: {
        _id: b.key,
        key: b.key,
        title: b.title,
        description: "",
        icon: b.icon,
        points: b.points,
        category: b.category,
        type: "milestone"
      },
      earned_at: new Date().toISOString(),
      seen: false
    }))
  };

  // Sort by points (highest first) and date (most recent first)
  const sortedAchievements = [...displayData.achievements].sort((a, b) => {
    const pointsDiff = b.achievement_id.points - a.achievement_id.points;
    if (pointsDiff !== 0) return pointsDiff;
    return new Date(b.earned_at).getTime() - new Date(a.earned_at).getTime();
  });

  return (
    <View>
      {/* Achievement Summary */}
      <View style={styles.achievementSummary}>
        <View style={styles.achievementStat}>
          <Text style={styles.achievementStatValue}>{displayData.progress.earned}</Text>
          <Text style={styles.achievementStatLabel}>Achievements Unlocked</Text>
        </View>
        <View style={styles.achievementStat}>
          <Text style={[styles.achievementStatValue, { color: "#d97706" }]}>{displayData.totalPoints}</Text>
          <Text style={styles.achievementStatLabel}>Total Points</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={{ marginTop: 12, marginBottom: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: "#6b7280" }}>
            Progress: {displayData.progress.earned}/{displayData.progress.total}
          </Text>
          <Text style={{ fontSize: 13, fontWeight: "700", color: "#2563eb" }}>
            {displayData.progress.percentage}%
          </Text>
        </View>
        <View style={[styles.progressBarBg, { backgroundColor: "#e5e7eb" }]}>
          <View
            style={[
              styles.progressBarFill,
              { backgroundColor: "#2563eb", width: `${displayData.progress.percentage}%` }
            ]}
          />
        </View>
      </View>

      {loading && (
        <View style={{ padding: 12, alignItems: "center" }}>
          <ActivityIndicator size="small" />
        </View>
      )}

      {/* All Badges */}
      {!loading && sortedAchievements.length > 0 && (
        <View style={{ marginTop: 4 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: "#6b7280", marginBottom: 8 }}>
            Your Badges ({sortedAchievements.length})
          </Text>
          <View style={{ gap: 8 }}>
            {sortedAchievements.map((achievement) => {
              const badge = achievement.achievement_id;
              return (
                <View key={achievement._id} style={styles.badgeCard}>
                  <Text style={{ fontSize: 28 }}>{badge.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.badgeTitle}>{badge.title}</Text>
                    <Text style={styles.badgeDescription}>{badge.description}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <View style={[styles.categoryPill, getCategoryColor(badge.category)]}>
                        <Text style={styles.categoryText}>{badge.category}</Text>
                      </View>
                      <Text style={styles.badgePoints}>+{badge.points} pts</Text>
                      <Text style={{ fontSize: 11, color: "#9ca3af" }}>
                        • {new Date(achievement.earned_at).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {!loading && sortedAchievements.length === 0 && (
        <View style={{ padding: 12, alignItems: "center" }}>
          <Text style={{ fontSize: 32, marginBottom: 6 }}>🎯</Text>
          <Text style={{ fontSize: 14, color: "#6b7280", textAlign: "center" }}>
            Keep checking in and completing goals to earn badges!
          </Text>
        </View>
      )}
    </View>
  );
}

function getCategoryColor(category: string) {
  const cat = category.toLowerCase().replace(/_/g, " ");
  switch (cat) {
    case "consistency": return { backgroundColor: "#dbeafe", borderColor: "#93c5fd" };
    case "growth": return { backgroundColor: "#f3e8ff", borderColor: "#d8b4fe" };
    case "excellence": return { backgroundColor: "#fef3c7", borderColor: "#fde047" };
    case "getting started": return { backgroundColor: "#dcfce7", borderColor: "#86efac" };
    case "engagement": return { backgroundColor: "#fed7aa", borderColor: "#fdba74" };
    default: return { backgroundColor: "#f3f4f6", borderColor: "#d1d5db" };
  }
}

function WeeklySummary({ rows }: { rows: Person[] }) {
  const mine = rows.find(r => r.isCurrentUser);
  const checkIns = Math.min(7, mine?.checkIns ?? 0);
  const goalStreak = Math.min(7, mine?.goalStreak ?? 0);

  return (
    <View>
      <ProgressBlock
        title="Health Check-ins"
        value={`${checkIns}/7`}
        valueColor="#15803d"
        barBg="#bbf7d0"
        barFill="#16a34a"
        widthPct={Math.max(0, Math.min(1, checkIns / 7))}
      />
      <ProgressBlock
        title="Goal Streak"
        value={`${goalStreak}/7`}
        valueColor="#6d28d9"
        barBg="#e9d5ff"
        barFill="#6d28d9"
        widthPct={Math.max(0, Math.min(1, goalStreak / 7))}
      />
    </View>
  );
}

function Stat({ label, value, valueStyle }: { label: string; value: string; valueStyle?: any }) {
  return (
    <View style={{ alignItems: "center" }}>
      <Text style={{ fontSize: 14, color: "#4b5563" }}>{label}</Text>
      <Text style={[{ fontSize: 16, fontWeight: "700" }, valueStyle]}>{value}</Text>
    </View>
  );
}

function ProgressBlock({
  title, value, valueColor, barBg, barFill, widthPct,
}: { title: string; value: string; valueColor: string; barBg: string; barFill: string; widthPct: number }) {
  return (
    <View style={styles.progressBlock}>
      <View style={styles.progressHeader}>
        <Text style={{ fontSize: 14 }}>{title}</Text>
        <Text style={{ fontSize: 16, fontWeight: "700", color: valueColor }}>{value}</Text>
      </View>
      <View style={[styles.progressBarBg, { backgroundColor: barBg }]}>
        <View style={[styles.progressBarFill, { backgroundColor: barFill, width: `${Math.max(0, Math.min(1, widthPct)) * 100}%` }]} />
      </View>
    </View>
  );
}

function rankColor(index: number) {
  switch (index) {
    case 0: return { backgroundColor: "#fef9c3" };
    case 1: return { backgroundColor: "#f3f4f6" };
    case 2: return { backgroundColor: "#ffedd5" };
    default: return { backgroundColor: "#dbeafe" };
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f9fafb" },

  container: { padding: 16, gap: 16, alignItems: "center" },

  headerRow: {
    width: "100%",
    maxWidth: 1100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: { paddingVertical: 8, paddingHorizontal: 4 },
  backTxt: { fontSize: 18, color: "#4b5563" },
  title: { fontSize: 24, fontWeight: "600", textAlign: "center" },
  sub1: { fontSize: 18, color: "#374151" },
  sub2: { fontSize: 16, color: "#6b7280" },

  grid: {
    width: "100%",
    maxWidth: 1100,
    flexDirection: "row",
    gap: 16,
    flexWrap: "wrap",
  },
  col: {
    flex: 1,
    minWidth: 320,
    gap: 12,
  },

  card: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderColor: "#e5e7eb",
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },
  cardHeader: { marginBottom: 12 },
  cardTitle: { fontSize: 18, fontWeight: "500" },

  badge: { backgroundColor: "#dcfce7", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: "#bbf7d0" },
  badgeTxt: { color: "#166534", fontSize: 12, fontWeight: "700" },

  rowCard: { borderRadius: 14, borderWidth: 1, padding: 12, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  rowCardDefault: { backgroundColor: "#ffffff", borderColor: "#e5e7eb" },
  rowCardActive: { backgroundColor: "#eff6ff", borderColor: "#93c5fd" },
  rowLeft: { flexDirection: "row", alignItems: "flex-start", gap: 12, flex: 1, minWidth: 0 },
  rankCircle: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  rankTxt: { fontSize: 22, fontWeight: "800", color: "#1f2937" },
  avatarBlock: { flexDirection: "row", alignItems: "flex-start", gap: 10, flex: 1, minWidth: 0 },
  avatarCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#e5e7eb", alignItems: "center", justifyContent: "center" },
  personName: { fontSize: 16, fontWeight: "700" },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 0 },

  notice: { marginTop: 12, backgroundColor: "#ecfdf5", padding: 12, borderRadius: 12, alignItems: "center" },
  noticeTitle: { fontSize: 16, fontWeight: "700", color: "#065f46", marginBottom: 4 },
  noticeBody: { fontSize: 14, color: "#047857", textAlign: "center" },

  sectionTitle: { fontSize: 18, fontWeight: "500", marginBottom: 8 },

  achRow: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 12, padding: 10 },
  achEarned: { backgroundColor: "#ecfdf5", borderColor: "#bbf7d0" },
  achNotEarned: { backgroundColor: "#f9fafb", borderColor: "#e5e7eb" },
  achTitle: { fontSize: 14, fontWeight: "700" },
  achDesc: { fontSize: 13, fontWeight: "400" },

  progressBlock: { marginTop: 4, marginBottom: 8, backgroundColor: "#f9fafb", borderRadius: 10, padding: 10 },
  progressHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  progressBarBg: { width: "100%", height: 8, borderRadius: 999 },
  progressBarFill: { height: 8, borderRadius: 999 },

  // Badge styles
  miniAchievementBadge: { backgroundColor: "#fef3c7", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: "#fde047" },
  miniAchievementText: { fontSize: 11, fontWeight: "700", color: "#92400e" },
  topBadgeInline: {
    backgroundColor: "#f3f4f6",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    maxWidth: 120,
  },
  topBadgeInlineText: { fontSize: 10, fontWeight: "600", color: "#374151", flexShrink: 1 },

  achievementSummary: { flexDirection: "row", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  achievementStat: { flex: 1, alignItems: "center" },
  achievementStatValue: { fontSize: 24, fontWeight: "800", color: "#2563eb" },
  achievementStatLabel: { fontSize: 12, color: "#6b7280", marginTop: 2, textAlign: "center" },

  badgeCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#f9fafb", borderRadius: 12, padding: 10, borderWidth: 1, borderColor: "#e5e7eb" },
  badgeTitle: { fontSize: 15, fontWeight: "700", color: "#1f2937" },
  badgeDescription: { fontSize: 13, color: "#6b7280", marginTop: 2 },
  categoryPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  categoryText: { fontSize: 11, fontWeight: "700", color: "#374151", textTransform: "capitalize" },
  badgePoints: { fontSize: 12, fontWeight: "700", color: "#d97706" },
  newBadge: { backgroundColor: "#ef4444", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  newBadgeText: { fontSize: 10, fontWeight: "800", color: "#ffffff" },

  // Locked achievements
  lockedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  lockedBadgeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fafafa",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    opacity: 0.8,
  },
  lockedIconContainer: {
    position: "relative",
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  lockOverlay: {
    position: "absolute",
    bottom: -2,
    right: -2,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    padding: 2,
  },
  lockedBadgeTitle: { fontSize: 14, fontWeight: "700", color: "#6b7280" },
  lockedBadgeDescription: { fontSize: 12, color: "#9ca3af", marginTop: 2 },
});