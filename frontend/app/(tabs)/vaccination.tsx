// // 
// import { Link } from "expo-router";
// import React from "react";
// import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
// import Card from "../../components/Card";
// import { ProgressBar } from "../../components/ProgressBar";
// import { colors, radius } from "../../theme";

// export default function Dashboard() {
//   // --- Static demo data (swap for API later) ---
//   const frailtyHistory = [
//     { id: "r4", date: "Aug 20", score: 1, cat: "Non-Frail" },
//     { id: "r3", date: "Jul 20", score: 2, cat: "Pre-Frail" },
//     { id: "r2", date: "Jun 20", score: 2, cat: "Pre-Frail" },
//     { id: "r1", date: "May 20", score: 3, cat: "Frail" },
//   ];

//   const appointments = [
//     { id: "a1", title: "GP Follow-up", when: "Tue, 10:30 AM", where: "City Clinic" },
//     { id: "a2", title: "Physio Session", when: "Fri, 2:00 PM", where: "River Physio" },
//   ];

//   const reminders = [
//     { id: "rem1", text: "Refill hypertension medication", due: "in 3 days" },
//     { id: "rem2", text: "Book annual blood work", due: "next week" },
//   ];

//   const medsToday = [
//     { id: "m1", name: "Atorvastatin 20mg", time: "8:00 AM", taken: true },
//     { id: "m2", name: "Metformin 500mg", time: "8:00 AM", taken: false },
//     { id: "m3", name: "Vitamin D 1000 IU", time: "6:00 PM", taken: false },
//   ];

//   const hydration = { consumed: 5, target: 8 }; // glasses
//   // const sleep = { durationHrs: 7.2, quality: 78 };
//   // const activity = { steps: 3560, activeMin: 24 };

//   const journal = [
//     { id: "j1", when: "Today, 9:20 AM", text: "Mild knee pain; better after stretching." },
//     { id: "j2", when: "Yesterday, 6:10 PM", text: "Mood: good. Short walk in the park." },
//   ];

//   const eduTip =
//     "Micro-breaks every 45–60 minutes can improve balance and reduce stiffness. Stand up, stretch calves and hips.";

//   const hydrationPct = Math.min(100, Math.round((hydration.consumed / hydration.target) * 100));

//   const weekLabel = React.useMemo(() => {
//     const d = new Date();
//     const day = d.getDay();
//     const diffToMon = (day + 6) % 7;
//     const monday = new Date(d); monday.setDate(d.getDate() - diffToMon);
//     const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
//     const fmt = (x: Date) => x.toLocaleDateString([], { month: "short", day: "numeric" });
//     return `Week of ${fmt(monday)}–${fmt(sunday)}`;
//   }, []);

//   return (
//     <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
//       {/* Leaderboard-style hero */}
//       <Card style={styles.heroCard}>
//         <View style={styles.heroTop}>
//           <Text style={styles.heroTitle}>Wellness Dashboard</Text>
//           <View style={styles.badge}><Text style={styles.badgeTxt}>{weekLabel}</Text></View>
//         </View>
//         <Text style={styles.heroSub}>Your weekly health snapshot at a glance</Text>
//       </Card>

//       {/* Grid layout: two columns on wide, one on narrow */}
//       <View style={styles.grid}>

//         {/* LEFT COLUMN */}
//         <View style={styles.col}>
//           {/* Frailty trajectory */}
//           <Card style={styles.section}>
//             <View style={styles.cardHeader}>
//               <Text style={styles.sectionTitle}>Frailty trajectory</Text>
//               <View style={[styles.badge, { backgroundColor: "#f1f5f9", borderColor: "#e5e7eb" }]}>
//                 <Text style={[styles.badgeTxt, { color: "#0f172a" }]}>Recent results</Text>
//               </View>
//             </View>

//             <View style={{ gap: 10 }}>
//               {frailtyHistory.map((r) => (
//                 <View key={r.id} style={[styles.rowCard, styles.rowCardDefault]}>
//                   <View style={styles.rowLeft}>
//                     <View style={[styles.avatarCircle, { backgroundColor: "#eef2ff" }]}>
//                       <Text style={{ fontSize: 16 }}>📊</Text>
//                     </View>
//                     <View>
//                       <Text style={styles.itemTitle}>{r.date}</Text>
//                       <Text style={styles.meta}>Category: {r.cat}</Text>
//                     </View>
//                   </View>
//                   <View style={styles.rowRight}>
//                     <Text style={styles.scorePill}>{r.score}</Text>
//                   </View>
//                 </View>
//               ))}
//             </View>

//             <Link href="/frailty/result" asChild>
//               <Pressable style={styles.linkBtn}>
//                 <Text style={styles.linkBtnText}>Open latest result</Text>
//               </Pressable>
//             </Link>
//           </Card>

//           {/* Upcoming care & reminders */}
//           <Card style={styles.section}>
//             <View style={styles.cardHeader}>
//               <Text style={styles.sectionTitle}>Upcoming care</Text>
//             </View>

//             <View style={{ gap: 10 }}>
//               {appointments.map((a) => (
//                 <View key={a.id} style={[styles.rowCard, styles.rowCardDefault]}>
//                   <View style={styles.rowLeft}>
//                     <View style={[styles.avatarCircle, { backgroundColor: "#dcfce7" }]}>
//                       <Text style={{ fontSize: 16 }}>🗓️</Text>
//                     </View>
//                     <View style={{ flex: 1 }}>
//                       <Text style={styles.itemTitle}>{a.title}</Text>
//                       <Text style={styles.meta}>{a.when} • {a.where}</Text>
//                     </View>
//                   </View>
//                 </View>
//               ))}
//             </View>

//             <View style={{ height: 10 }} />
//             <View style={styles.rowGap}>
//               <Link href="/appointments" asChild>
//                 <Pressable style={styles.outlineBtn}><Text style={styles.outlineText}>Manage appointments</Text></Pressable>
//               </Link>
//             </View>

//             <View style={{ height: 12 }} />
//             <View style={styles.cardHeader}>
//               <Text style={styles.sectionTitle}>Reminders</Text>
//             </View>

//             <View style={{ gap: 10 }}>
//               {reminders.map((r) => (
//                 <View key={r.id} style={[styles.rowCard, styles.rowCardDefault]}>
//                   <View style={styles.rowLeft}>
//                     <View style={[styles.avatarCircle, { backgroundColor: "#fef9c3" }]}>
//                       <Text style={{ fontSize: 16 }}>🔔</Text>
//                     </View>
//                     <View style={{ flex: 1 }}>
//                       <Text style={styles.itemTitle}>{r.text}</Text>
//                       <Text style={styles.meta}>{r.due}</Text>
//                     </View>
//                   </View>
//                 </View>
//               ))}
//             </View>

//             <View style={{ height: 10 }} />
//             <View style={styles.rowGap}>
//               <Link href="/reminders" asChild>
//                 <Pressable style={styles.outlineBtn}><Text style={styles.outlineText}>Edit reminders</Text></Pressable>
//               </Link>
//             </View>
//           </Card>

//           {/* Symptoms & mood journal */}
//           <Card style={styles.section}>
//             <View style={styles.cardHeader}>
//               <Text style={styles.sectionTitle}>Symptoms & mood journal</Text>
//             </View>

//             <View style={{ gap: 10 }}>
//               {journal.map((j) => (
//                 <View key={j.id} style={[styles.rowCard, styles.rowCardDefault]}>
//                   <View style={styles.rowLeft}>
//                     <View style={[styles.avatarCircle, { backgroundColor: "#fee2e2" }]}>
//                       <Text style={{ fontSize: 16 }}>📝</Text>
//                     </View>
//                     <View style={{ flex: 1 }}>
//                       <Text style={styles.itemTitle}>{j.text}</Text>
//                       <Text style={styles.meta}>{j.when}</Text>
//                     </View>
//                   </View>
//                 </View>
//               ))}
//             </View>

//             <View style={styles.rowGap}>
//               <Link href="/journal/new" asChild>
//                 <Pressable style={styles.primaryBtn}><Text style={styles.primaryText}>Quick log</Text></Pressable>
//               </Link>
//               <Link href="/journal" asChild>
//                 <Pressable style={styles.linkBtn}><Text style={styles.linkBtnText}>Open journal</Text></Pressable>
//               </Link>
//             </View>
//           </Card>
//         </View>

//         {/* RIGHT COLUMN */}
//         <View style={styles.col}>
//           {/* Medications today */}
//           <Card style={styles.section}>
//             <View style={styles.cardHeader}>
//               <Text style={styles.sectionTitle}>Medications today</Text>
//               <View style={[styles.badge, { backgroundColor: "#e0f2fe", borderColor: "#bae6fd" }]}>
//                 <Text style={[styles.badgeTxt, { color: "#075985" }]}>
//                   {medsToday.filter(m => m.taken).length}/{medsToday.length} taken
//                 </Text>
//               </View>
//             </View>

//             <View style={{ gap: 10 }}>
//               {medsToday.map((m) => (
//                 <View key={m.id} style={[styles.rowCard, m.taken ? styles.rowCardTaken : styles.rowCardDefault]}>
//                   <View style={styles.rowLeft}>
//                     <View style={[styles.avatarCircle, m.taken ? { backgroundColor: "#d1fae5" } : { backgroundColor: "#fee2e2" }]}>
//                       <Text style={{ fontSize: 16 }}>{m.taken ? "✅" : "💊"}</Text>
//                     </View>
//                     <View style={{ flex: 1 }}>
//                       <Text style={styles.itemTitle}>{m.name}</Text>
//                       <Text style={styles.meta}>{m.time}</Text>
//                     </View>
//                   </View>
//                   <Text style={[styles.statusPill, m.taken ? styles.statusGood : styles.statusDue]}>
//                     {m.taken ? "Taken" : "Due"}
//                   </Text>
//                 </View>
//               ))}
//             </View>

//             <View style={{ height: 10 }} />
//             <Link href="/medications" asChild>
//               <Pressable style={styles.outlineBtn}><Text style={styles.outlineText}>Open meds</Text></Pressable>
//             </Link>
//           </Card>

//           {/* Hydration */}
//           <Card style={styles.section}>
//             <View style={styles.cardHeader}>
//               <Text style={styles.sectionTitle}>Hydration</Text>
//               <View style={[styles.badge, { backgroundColor: "#dcfce7", borderColor: "#bbf7d0" }]}>
//                 <Text style={[styles.badgeTxt, { color: "#065f46" }]}>{hydration.consumed}/{hydration.target}</Text>
//               </View>
//             </View>

//             <Text style={styles.meta}>{hydrationPct}% of today’s target</Text>
//             <ProgressBar value={hydrationPct} />
//             <View style={styles.rowGap}>
//               <Pressable style={styles.secondaryBtn}><Text style={styles.secondaryText}>+1 glass</Text></Pressable>
//               <Link href="/hydration" asChild>
//                 <Pressable style={styles.linkBtn}><Text style={styles.linkBtnText}>View log</Text></Pressable>
//               </Link>
//             </View>
//           </Card>

//           {/* Education bite */}
//           <Card style={styles.section}>
//             <View style={styles.cardHeader}>
//               <Text style={styles.sectionTitle}>Education bite</Text>
//               <View style={[styles.badge, { backgroundColor: "#fef9c3", borderColor: "#fde68a" }]}>
//                 <Text style={[styles.badgeTxt, { color: "#92400e" }]}>Tip</Text>
//               </View>
//             </View>
//             <Text style={styles.eduText}>{eduTip}</Text>
//             <View style={styles.rowGap}>
//               <Link href="/learn" asChild>
//                 <Pressable style={styles.outlineBtn}><Text style={styles.outlineText}>Read more</Text></Pressable>
//               </Link>
//               <Link href="/frailty" asChild>
//                 <Pressable style={styles.secondaryBtn}><Text style={styles.secondaryText}>Retake check</Text></Pressable>
//               </Link>
//             </View>
//           </Card>
//         </View>
//       </View>
//     </ScrollView>
//   );
// }

// /* ---------- Styles (leaderboard-inspired) ---------- */
// const styles = StyleSheet.create({
//   container: { padding: 16, gap: 16, alignItems: "center" },

//   // hero
//   heroCard: {
//     width: "100%",
//     maxWidth: 1100,
//     padding: 14,
//     backgroundColor: "#ffffff",
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: "#e5e7eb",
//     gap: 4,
//   },
//   heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
//   heroTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
//   heroSub: { fontSize: 14, color: colors.subtext },

//   grid: { width: "100%", maxWidth: 1100, flexDirection: "row", gap: 16, flexWrap: "wrap" },
//   col: { flex: 1, minWidth: 320, gap: 16 },
//   section: { gap: 12, backgroundColor: "#ffffff", borderColor: "#e5e7eb", borderWidth: 1, borderRadius: 16, padding: 12 },

//   // card header & badge (matches leaderboard)
//   cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
//   sectionTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
//   badge: { backgroundColor: "#dcfce7", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: "#bbf7d0" },
//   badgeTxt: { color: "#166534", fontSize: 12, fontWeight: "700" },

//   // leaderboard-like row cards
//   rowCard: {
//     borderRadius: 14,
//     borderWidth: 1,
//     padding: 10,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//   },
//   rowCardDefault: { backgroundColor: "#ffffff", borderColor: "#e5e7eb" },
//   rowCardTaken: { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },

//   rowLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
//   avatarCircle: {
//     width: 36, height: 36, borderRadius: 18,
//     alignItems: "center", justifyContent: "center",
//   },
//   rowRight: { flexDirection: "row", alignItems: "center", gap: 8 },

//   itemTitle: { color: colors.text, fontWeight: "700", fontSize: 16 },
//   meta: { color: colors.subtext, fontSize: 13 },

//   scorePill: {
//     backgroundColor: "#eef2ff",
//     color: colors.indigo,
//     fontWeight: "800",
//     paddingVertical: 4,
//     paddingHorizontal: 10,
//     borderRadius: 999,
//     overflow: "hidden",
//     fontSize: 14,
//   },

//   statusPill: {
//     paddingVertical: 4,
//     paddingHorizontal: 10,
//     borderRadius: 999,
//     overflow: "hidden",
//     fontSize: 12,
//     fontWeight: "800",
//   },
//   statusGood: { backgroundColor: "#d1fae5", color: "#065f46" },
//   statusDue: { backgroundColor: "#f1f5f9", color: "#0f172a" },

//   rowGap: { flexDirection: "row", gap: 10, flexWrap: "wrap" },

//   primaryBtn: {
//     backgroundColor: colors.indigo,
//     paddingVertical: 12,
//     paddingHorizontal: 16,
//     borderRadius: radius.md,
//     alignItems: "center",
//   },
//   primaryText: { color: "#fff", fontWeight: "800" },

//   secondaryBtn: {
//     backgroundColor: "#EEF2FF",
//     paddingVertical: 10,
//     paddingHorizontal: 14,
//     borderRadius: radius.md,
//     borderColor: colors.border,
//     borderWidth: 1,
//     alignItems: "center",
//   },
//   secondaryText: { color: colors.indigo, fontWeight: "800" },

//   outlineBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 14, alignItems: "center" },
//   outlineText: { color: colors.text, fontWeight: "800" },

//   linkBtn: { paddingVertical: 8, paddingHorizontal: 6, alignItems: "center" },
//   linkBtnText: { color: colors.indigo, fontWeight: "800" },

//   eduText: { color: colors.text, lineHeight: 20 },
// });
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import Card from "../../components/Card";
import { api } from "../../lib/api";
import { colors, radius } from "../../theme";

interface RecommendedVaccine {
  name: string;
  frequency: string;
  description: string;
  recommended_age: string;
  icon: string;
}

interface VaccinationRecord {
  _id: string;
  user_id: string;
  vaccine_name: string;
  date_received: string;
  next_due_date: string;
  notes?: string;
  status: "up_to_date" | "due_soon" | "overdue";
  provider?: string;
  batch_number?: string;
  createdAt: string;
  updatedAt: string;
}

interface VaccinationFormData {
  vaccine_name: string;
  date_received: string;
  next_due_date: string;
  notes: string;
  provider: string;
  batch_number: string;
}

export default function Vaccinations() {
  const router = useRouter();
  const [recommended, setRecommended] = useState<RecommendedVaccine[]>([]);
  const [myVaccinations, setMyVaccinations] = useState<VaccinationRecord[]>([]);
  const [dueSoon, setDueSoon] = useState<VaccinationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showRecommended, setShowRecommended] = useState(false);

  const [formData, setFormData] = useState<VaccinationFormData>({
    vaccine_name: "",
    date_received: "",
    next_due_date: "",
    notes: "",
    provider: "",
    batch_number: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [recData, myData, dueData] = await Promise.all([
        api.get<RecommendedVaccine[]>("/vaccinations/recommended"),
        api.get<VaccinationRecord[]>("/vaccinations"),
        api.get<VaccinationRecord[]>("/vaccinations/due-soon"),
      ]);
      setRecommended(recData);
      setMyVaccinations(myData);
      setDueSoon(dueData);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to load vaccinations");
    } finally {
      setLoading(false);
    }
  };

  const handleAddFromRecommended = (vaccine: RecommendedVaccine) => {
    setFormData({
      vaccine_name: vaccine.name,
      date_received: "",
      next_due_date: "",
      notes: "",
      provider: "",
      batch_number: "",
    });
    setEditingId(null);
    setShowRecommended(false);
    setModalVisible(true);
  };

  const handleAddManual = () => {
    setFormData({
      vaccine_name: "",
      date_received: "",
      next_due_date: "",
      notes: "",
      provider: "",
      batch_number: "",
    });
    setEditingId(null);
    setShowRecommended(true);
    setModalVisible(true);
  };

  const handleEdit = (record: VaccinationRecord) => {
    setFormData({
      vaccine_name: record.vaccine_name,
      date_received: record.date_received ? record.date_received.split("T")[0] : "",
      next_due_date: record.next_due_date ? record.next_due_date.split("T")[0] : "",
      notes: record.notes || "",
      provider: record.provider || "",
      batch_number: record.batch_number || "",
    });
    setEditingId(record._id);
    setShowRecommended(false);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.vaccine_name || !formData.date_received) {
      Alert.alert("Error", "Please fill in vaccine name and date received");
      return;
    }

    // Convert dates to ISO 8601 format
    const payload = {
      vaccine_name: formData.vaccine_name,
      date_received: formData.date_received ? new Date(formData.date_received).toISOString() : "",
      next_due_date: formData.next_due_date ? new Date(formData.next_due_date).toISOString() : undefined,
      notes: formData.notes || undefined,
      provider: formData.provider || undefined,
      batch_number: formData.batch_number || undefined,
    };

    try {
      if (editingId) {
        await api.put(`/vaccinations/${editingId}`, payload);
      } else {
        await api.post("/vaccinations", payload);
      }
      setModalVisible(false);
      loadData();
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to save vaccination");
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      "Delete Vaccination",
      "Are you sure you want to delete this vaccination record?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.del(`/vaccinations/${id}`);
              loadData();
            } catch (error: any) {
              Alert.alert("Error", error.message || "Failed to delete vaccination");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.indigo} />
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
      {/* Hero */}
      {/* Header */}
      <View style={styles.headerRow}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backTxt}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Vaccination Record</Text>
        <View style={{ width: 64 }} />
      </View>
      <Card style={styles.heroCard}>
        <View style={styles.heroTop}>
          <Text style={styles.heroTitle}>Vaccination Management</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeTxt}>Stay Protected</Text>
          </View>
        </View>
        <Text style={styles.heroSub}>Track your immunizations and stay up to date</Text>
      </Card>

      <View style={styles.grid}>
        {/* LEFT COLUMN */}
        <View style={styles.col}>
          {/* Due Soon */}
          {dueSoon.length > 0 && (
            <Card style={styles.section}>
              <View style={styles.cardHeader}>
                <Text style={styles.sectionTitle}>Due Soon</Text>
                <View style={[styles.badge, { backgroundColor: "#fef9c3", borderColor: "#fde68a" }]}>
                  <Text style={[styles.badgeTxt, { color: "#92400e" }]}>{dueSoon.length} upcoming</Text>
                </View>
              </View>

              <View style={{ gap: 10 }}>
                {dueSoon.map((v) => (
                  <View key={v._id} style={[styles.rowCard, styles.rowCardWarning]}>
                    <View style={styles.rowLeft}>
                      <View style={[styles.avatarCircle, { backgroundColor: "#fef9c3" }]}>
                        <Text style={{ fontSize: 16 }}>⏰</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{v.vaccine_name}</Text>
                        <Text style={styles.meta}>Due: {new Date(v.next_due_date).toLocaleDateString()}</Text>
                      </View>
                    </View>
                    <View style={styles.rowRight}>
                      <Text style={[styles.statusPill, styles.statusWarning]}>Due Soon</Text>
                    </View>
                  </View>
                ))}
              </View>
            </Card>
          )}

          {/* My Vaccinations */}
          <Card style={styles.section}>
            <View style={styles.cardHeader}>
              <Text style={styles.sectionTitle}>My Vaccinations</Text>
              <View style={[styles.badge, { backgroundColor: "#e0f2fe", borderColor: "#bae6fd" }]}>
                <Text style={[styles.badgeTxt, { color: "#075985" }]}>{myVaccinations.length} records</Text>
              </View>
            </View>

            {myVaccinations.length === 0 ? (
              <Text style={styles.emptyText}>No vaccination records yet. Add one below!</Text>
            ) : (
              <View style={{ gap: 10 }}>
                {myVaccinations.map((v) => (
                  <View key={v._id} style={[styles.rowCard, styles.rowCardDefault]}>
                    <View style={styles.rowLeft}>
                      <View style={[styles.avatarCircle, { backgroundColor: "#dcfce7" }]}>
                        <Text style={{ fontSize: 16 }}>💉</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{v.vaccine_name}</Text>
                        <Text style={styles.meta}>
                          Received: {new Date(v.date_received).toLocaleDateString()}
                        </Text>
                        {v.next_due_date && (
                          <Text style={styles.meta}>
                            Next: {new Date(v.next_due_date).toLocaleDateString()}
                          </Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.rowActions}>
                      <Pressable onPress={() => handleEdit(v)} style={styles.actionBtn}>
                        <Text style={styles.actionBtnText}>Edit</Text>
                      </Pressable>
                      <Pressable onPress={() => handleDelete(v._id)} style={styles.actionBtn}>
                        <Text style={[styles.actionBtnText, { color: "#dc2626" }]}>Delete</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.rowGap}>
              <Pressable style={styles.primaryBtn} onPress={handleAddManual}>
                <Text style={styles.primaryText}>Add Record</Text>
              </Pressable>
            </View>
          </Card>
        </View>

        {/* RIGHT COLUMN */}
        <View style={styles.col}>
          {/* Recommended Vaccinations */}
          <Card style={styles.section}>
            <View style={styles.cardHeader}>
              <Text style={styles.sectionTitle}>Recommended</Text>
              <View style={[styles.badge, { backgroundColor: "#eef2ff", borderColor: "#e0e7ff" }]}>
                <Text style={[styles.badgeTxt, { color: "#4338ca" }]}>For you</Text>
              </View>
            </View>

            <View style={{ gap: 10 }}>
              {recommended.map((v, idx) => (
                <View key={idx} style={[styles.rowCard, styles.rowCardDefault]}>
                  <View style={styles.rowLeft}>
                    <View style={[styles.avatarCircle, { backgroundColor: "#eef2ff" }]}>
                      <Text style={{ fontSize: 16 }}>{v.icon}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{v.name}</Text>
                      <Text style={styles.meta}>{v.frequency}</Text>
                      <Text style={styles.meta}>{v.description}</Text>
                      <Text style={[styles.meta, { marginTop: 2 }]}>Age: {v.recommended_age}</Text>
                    </View>
                  </View>
                  <Pressable
                    style={styles.addBtn}
                    onPress={() => handleAddFromRecommended(v)}
                  >
                    <Text style={styles.addBtnText}>+ Add</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </Card>
        </View>
      </View>

      {/* Add/Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Vaccination" : "Add Vaccination"}
              </Text>

              {showRecommended && (
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Select Vaccine</Text>
                  <View style={{ gap: 8 }}>
                    {recommended.map((v, idx) => (
                      <Pressable
                        key={idx}
                        style={[
                          styles.vaccineOption,
                          formData.vaccine_name === v.name && styles.vaccineOptionSelected
                        ]}
                        onPress={() => setFormData({ ...formData, vaccine_name: v.name })}
                      >
                        <Text style={{ fontSize: 16 }}>{v.icon}</Text>
                        <Text style={styles.vaccineOptionText}>{v.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}

              {!showRecommended && (
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Vaccine Name *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.vaccine_name}
                    onChangeText={(text) => setFormData({ ...formData, vaccine_name: text })}
                    placeholder="e.g., Influenza (Flu)"
                    editable={!editingId}
                  />
                </View>
              )}

              <View style={styles.formGroup}>
                <Text style={styles.label}>Date Received *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.date_received}
                  onChangeText={(text) => setFormData({ ...formData, date_received: text })}
                  placeholder="YYYY-MM-DD"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Next Due Date</Text>
                <TextInput
                  style={styles.input}
                  value={formData.next_due_date}
                  onChangeText={(text) => setFormData({ ...formData, next_due_date: text })}
                  placeholder="YYYY-MM-DD"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Provider</Text>
                <TextInput
                  style={styles.input}
                  value={formData.provider}
                  onChangeText={(text) => setFormData({ ...formData, provider: text })}
                  placeholder="e.g., Dr. Smith, Adelaide Clinic"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Batch Number</Text>
                <TextInput
                  style={styles.input}
                  value={formData.batch_number}
                  onChangeText={(text) => setFormData({ ...formData, batch_number: text })}
                  placeholder="e.g., LOT123456"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Notes</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.notes}
                  onChangeText={(text) => setFormData({ ...formData, notes: text })}
                  placeholder="Any side effects or observations"
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.modalActions}>
                <Pressable
                  style={[styles.modalBtn, styles.cancelBtn]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable style={[styles.modalBtn, styles.saveBtn]} onPress={handleSave}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16, alignItems: "center" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },

  heroCard: {
    width: "100%",
    maxWidth: 1100,
    padding: 14,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    gap: 4,
  },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroTitle: { fontSize: 20, fontWeight: "500", color: colors.text },
  heroSub: { fontSize: 14, color: colors.subtext },

  grid: { width: "100%", maxWidth: 1100, flexDirection: "row", gap: 16, flexWrap: "wrap" },
  col: { flex: 1, minWidth: 320, gap: 16 },
  section: { gap: 12, backgroundColor: "#ffffff", borderColor: "#e5e7eb", borderWidth: 1, borderRadius: 16, padding: 12 },

  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 18, fontWeight: "500", color: colors.text },
  badge: {
    backgroundColor: "#dcfce7",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#bbf7d0"
  },
  badgeTxt: { color: "#166534", fontSize: 12, fontWeight: "700" },

  rowCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowCardDefault: { backgroundColor: "#ffffff", borderColor: "#e5e7eb" },
  rowCardWarning: { backgroundColor: "#fffbeb", borderColor: "#fde68a" },

  rowLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowActions: { flexDirection: "row", gap: 6 },

  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  itemTitle: { color: colors.text, fontWeight: "700", fontSize: 16 },
  meta: { color: colors.subtext, fontSize: 13 },

  statusPill: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    overflow: "hidden",
    fontSize: 12,
    fontWeight: "800",
  },
  statusWarning: { backgroundColor: "#fef9c3", color: "#92400e" },

  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  actionBtnText: {
    color: colors.indigo,
    fontWeight: "700",
    fontSize: 12,
  },

  addBtn: {
    backgroundColor: colors.indigo,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  addBtnText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 12,
  },

  rowGap: { flexDirection: "row", gap: 10, flexWrap: "wrap" },

  primaryBtn: {
    backgroundColor: colors.indigo,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    alignItems: "center",
    flex: 1,
  },
  primaryText: { color: "#fff", fontWeight: "800" },

  emptyText: {
    color: colors.subtext,
    textAlign: "center",
    paddingVertical: 20,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    width: "100%",
    maxWidth: 500,
    maxHeight: "90%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 16,
  },

  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: "#fff",
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },

  vaccineOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: "#fff",
  },
  vaccineOptionSelected: {
    backgroundColor: "#eef2ff",
    borderColor: colors.indigo,
  },
  vaccineOptionText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    alignItems: "center",
  },
  cancelBtn: {
    backgroundColor: "#f1f5f9",
  },
  cancelBtnText: {
    color: colors.text,
    fontWeight: "800",
  },
  saveBtn: {
    backgroundColor: colors.indigo,
  },
  saveBtnText: {
    color: "#fff",
    fontWeight: "800",
  },
  backBtn: { paddingVertical: 8, paddingHorizontal: 4 },
  backTxt: { fontSize: 18, color: "#4b5563" },
    headerRow: {
    width: "100%",
    maxWidth: 1100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
    title: { fontSize: 24, fontWeight: "600", textAlign: "center" },
});