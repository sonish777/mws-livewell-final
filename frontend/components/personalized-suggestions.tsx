
// // components/PersonalizedMessagesRN.tsx
// import { Ionicons } from "@expo/vector-icons";
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import * as React from "react";
// import { useCallback, useEffect, useMemo, useState } from "react";
// import {
//   FlatList,
//   ListRenderItemInfo,
//   Platform,
//   Pressable,
//   StyleSheet,
//   Text,
//   View,
//   ViewStyle,
//   useWindowDimensions,
//   ScrollView 
// } from "react-native";

// // adjust if paths differ
// import { api } from "../lib/api";
// import { authReady } from "../lib/authReady";

// /** Types (same as your spec) */
// interface Goal {
//   action_template_id: string;
//   title: string;
//   description: string;
//   category: string;
//   target_value: string;
//   target_unit: string;
//   frequency: string;
//   difficulty_level: string;
//   next_due_date: string;
// }
// export interface PersonalizedMessage {
//   _id: string;
//   user_id: string;
//   text: string;
//   type: "update" | "encourage" | "reminder" | "achievement" | "alert";
//   goal?: Goal;
//   seen: boolean;
//   status: string; // created | accepted | ignored | ...
//   createdAt: string;
//   updatedAt: string;
// }
// interface Props {
//   messages?: PersonalizedMessage[];
//   onMessageAction?: (messageId: string, action: "accept" | "ignore" | "dismiss" | "seen") => void;
//   limit?: number;
//   containerStyle?: ViewStyle;
// }

// /** Helpers */
// function formatWhen(s: string) {
//   const d = new Date(s);
//   if (isNaN(d.getTime())) return s;
//   const diff = Math.max(0, Date.now() - d.getTime());
//   const m = Math.floor(diff / 60000);
//   const h = Math.floor(diff / 3600000);
//   const days = Math.floor(diff / 86400000);
//   if (m < 1) return "Just now";
//   if (m < 60) return `${m} min ago`;
//   if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
//   if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
//   return d.toLocaleDateString();
// }
// function formatTarget(goal: Goal) {
//   const v = goal.target_value;
//   const u = (goal.target_unit || "").toLowerCase();
//   if (u === "minutes" || u === "min") return `${v} minutes`;
//   if (u === "dose" || u === "doses") return v === "1" ? "1 dose" : `${v} doses`;
//   if (u === "glass" || u === "glasses") return v === "1" ? "1 glass" : `${v} glasses`;
//   return `${v} ${goal.target_unit ?? ""}`.trim();
// }
// function palette(type: PersonalizedMessage["type"]) {
//   // subtle white card with accent-colored icon
//   switch (type) {
//     case "encourage":  return { bg: "#FFFFFF", icon: "#059669", border: "#E5E7EB" };
//     case "reminder":   return { bg: "#FFFFFF", icon: "#2563EB", border: "#E5E7EB" };
//     case "alert":      return { bg: "#FFFFFF", icon: "#DC2626", border: "#E5E7EB" };
//     case "achievement":return { bg: "#FFFFFF", icon: "#7C3AED", border: "#E5E7EB" };
//     default:           return { bg: "#FFFFFF", icon: "#EA580C", border: "#E5E7EB" };
//   }
// }
// function iconNameFor(msg: PersonalizedMessage) {
//   const cat = msg.goal?.category?.toLowerCase() || "";
//   if (cat.includes("hydration") || cat.includes("water")) return "water-outline" as const;
//   if (cat.includes("activity") || cat.includes("walk") || cat.includes("exercise")) return "walk-outline" as const;
//   if (cat.includes("vaccination") || cat.includes("health")) return "heart" as const;
//   switch (msg.type) {
//     case "encourage":    return "heart" as const;
//     case "reminder":     return "notifications-outline" as const;
//     case "alert":        return "alert-circle" as const;
//     case "achievement":  return "checkmark-circle" as const;
//     default:             return "notifications-outline" as const;
//   }
// }

// const STORAGE_MESSAGES = "lw:personalized-messages";
// const STORAGE_DISMISSED = "lw:dismissed-message-ids";

// /** API helper: PATCH status */
// async function patchSuggestionStatus(id: string, status: string): Promise<PersonalizedMessage> {
//   await authReady();
//   // Body is { status: "accepted" | "ignored" | ... }
//   return api.patch<PersonalizedMessage>(`/personalized-suggestions/${id}/status`, { status });
// }

// /** Component */
// export function PersonalizedMessagesRN({ messages, onMessageAction, limit, containerStyle }: Props) {
//   const [items, setItems] = useState<PersonalizedMessage[]>([]);
//   const [dismissed, setDismissed] = useState<Set<string>>(new Set());
//   const [loading, setLoading] = useState(false);
//   const [err, setErr] = useState<string | null>(null);
//   const [busyMap, setBusyMap] = useState<Record<string, boolean>>({}); // per-item in-flight

//   const { width } = useWindowDimensions();
//   const isPhone = width < 600;
//   const compact = width < 380;

//   const t = useMemo(() => ({
//     pad: compact ? 10 : 12,
//     gap: compact ? 8 : 10,
//     radius: 14,
//     iconSize: compact ? 22 : 24,
//     iconCircle: compact ? 42 : 46,
//     title: compact ? 18 : 20,
//     msg: compact ? 15 : 16,
//     meta: 12,
//     btnPadV: compact ? 9 : 10,
//     btnPadH: compact ? 10 : 12,
//   }), [compact]);

//   // hydrate & fetch
//   useEffect(() => {
//     let cancelled = false;

//     async function fetchApi() {
//       setLoading(true); setErr(null);
//       try {
//         await authReady();
//         const data = await api.get<PersonalizedMessage[]>("/personalized-suggestions");
//         if (!cancelled) {
//           setItems(data ?? []);
//           AsyncStorage.setItem(STORAGE_MESSAGES, JSON.stringify(data ?? []));
//         }
//       } catch (e: any) {
//         if (!cancelled) {
//           setErr(e?.message ?? "Couldn’t load suggestions");
//           const saved = await AsyncStorage.getItem(STORAGE_MESSAGES);
//           if (saved) {
//             try { setItems(JSON.parse(saved)); }
//             catch { setItems(sampleMessages()); }
//           } else {
//             setItems(sampleMessages());
//           }
//         }
//       } finally {
//         if (!cancelled) setLoading(false);
//       }
//     }

//     (async () => {
//       try {
//         const raw = await AsyncStorage.getItem(STORAGE_DISMISSED);
//         if (raw) setDismissed(new Set(JSON.parse(raw)));
//       } catch {}
//     })();

//     if (messages?.length) {
//       setItems(messages);
//       AsyncStorage.setItem(STORAGE_MESSAGES, JSON.stringify(messages));
//     } else {
//       fetchApi();
//     }

//     return () => { cancelled = true; };
//   }, [messages]);

//   const dataset = useMemo(() => {
//     const arr = items
//       .filter(m => !dismissed.has(m._id))
//       .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
//     return typeof limit === "number" ? arr.slice(0, Math.max(0, limit)) : arr;
//   }, [items, dismissed, limit]);

//   const onDismissLocal = useCallback(async (id: string) => {
//     const next = new Set(dismissed); next.add(id);
//     setDismissed(next);
//     try { await AsyncStorage.setItem(STORAGE_DISMISSED, JSON.stringify(Array.from(next))); } catch {}
//     onMessageAction?.(id, "dismiss");
//   }, [dismissed, onMessageAction]);

//   const markSeen = useCallback((id: string) => {
//     setItems(list => list.map(m => (m._id === id ? { ...m, seen: true } : m)));
//     onMessageAction?.(id, "seen");
//   }, [onMessageAction]);

//   // Accept → PATCH {status:"accepted"} (optimistic)
//   const onAccept = useCallback(async (id: string) => {
//     setBusyMap(m => ({ ...m, [id]: true }));
//     const prev = items;
//     // optimistic
//     setItems(list => list.map(m => (m._id === id ? { ...m, status: "accepted", seen: true } : m)));
//     try {
//       await patchSuggestionStatus(id, "accepted");
//       onMessageAction?.(id, "accept");
//     } catch (e) {
//       // rollback on error
//       setItems(prev);
//     } finally {
//       setBusyMap(m => { const { [id]: _, ...rest } = m; return rest; });
//     }
//   }, [items, onMessageAction]);

//   // Ignore → PATCH {status:"ignored"} (then hide)
//   const onIgnore = useCallback(async (id: string) => {
//     setBusyMap(m => ({ ...m, [id]: true }));
//     try {
//       await patchSuggestionStatus(id, "rejected");
//       onMessageAction?.(id, "ignore");
//       // hide the card after ignoring
//       setItems(list => list.filter(m => m._id !== id));
//       // also persist hidden in dismissed set
//       const next = new Set(dismissed); next.add(id);
//       setDismissed(next);
//       try { await AsyncStorage.setItem(STORAGE_DISMISSED, JSON.stringify(Array.from(next))); } catch {}
//     } finally {
//       setBusyMap(m => { const { [id]: _, ...rest } = m; return rest; });
//     }
//   }, [dismissed, onMessageAction]);

//   const renderItem = useCallback(({ item }: ListRenderItemInfo<PersonalizedMessage>) => {
//     const pal = palette(item.type);
//     const iconName = iconNameFor(item);
//     const busy = !!busyMap[item._id];

//     return (
//       <Pressable
//         key={item._id}
//         onPress={() => !item.seen && markSeen(item._id)}
//         android_ripple={{ color: "#E5E7EB" }}
//         style={[
//           styles.rowCard,
//           {
//             backgroundColor: pal.bg,
//             borderColor: pal.border,
//             padding: t.pad,
//             borderRadius: t.radius,
//             shadowOpacity: Platform.OS === "ios" ? 0.06 : 0,
//             opacity: busy ? 0.7 : 1,
//           },
//         ]}
//       >
//         {/* Left icon */}
//         <View style={[
//           styles.iconCircle,
//           { width: t.iconCircle, height: t.iconCircle, borderRadius: t.iconCircle / 2 }
//         ]}>
//           <Ionicons name={iconName} size={t.iconSize} color={pal.icon} />
//         </View>

//         {/* Content */}
//         <View style={{ flex: 1 }}>
//           <View style={styles.topRow}>
//             <View style={{ flex: 1, paddingRight: 6 }}>
//               {/* (Badges removed per request) */}
//               <Text style={[styles.msgText, { fontSize: t.msg }]} numberOfLines={3}>
//                 {item.text}
//               </Text>
//               <Text style={[styles.meta, { fontSize: t.meta }]}>{formatWhen(item.createdAt)}</Text>
//             </View>

//             {/* Dismiss (local only) */}
//             <Pressable
//               onPress={() => onDismissLocal(item._id)}
//               accessibilityRole="button"
//               hitSlop={12}
//               style={[styles.dismissBtn, { width: 32, height: 32, borderRadius: 16 }]}
//               disabled={busy}
//             >
//               <Ionicons name="close" size={18} color="#6b7280" />
//             </Pressable>
//           </View>

//           {/* Goal block */}
//           {item.goal && (
//             <View style={[styles.goalBox, { padding: t.pad, borderRadius: t.radius - 2 }]}>
//               <Text style={[styles.goalTitle, { fontSize: compact ? 15 : 16 }]} numberOfLines={1}>
//                 {item.goal.title}
//               </Text>
//               <Text style={[styles.goalDesc, { fontSize: compact ? 13 : 14 }]} numberOfLines={3}>
//                 {item.goal.description}
//               </Text>

//               <View style={[styles.goalGrid]}>
//                 <GoalCell label="Target" value={formatTarget(item.goal)} />
//                 <GoalCell label="Frequency" value={item.goal.frequency} />
//                 <GoalCell label="Difficulty" value={item.goal.difficulty_level} />
//                 <GoalCell label="Category" value={item.goal.category} />
//               </View>

//               <View style={{ flexDirection: "row", gap: 10 }}>
//                 <Pressable
//                   onPress={() => onAccept(item._id)}
//                   disabled={busy || item.status === "accepted"}
//                   style={[
//                     styles.primaryBtn,
//                     { paddingVertical: t.btnPadV, paddingHorizontal: t.btnPadH, borderRadius: t.radius - 4 },
//                     (busy || item.status === "accepted") && { opacity: 0.6 },
//                   ]}
//                 >
//                   <Ionicons name="checkmark" size={16} color="#fff" />
//                   <Text style={styles.primaryText}>{item.status === "accepted" ? "Accepted" : "Accept"}</Text>
//                 </Pressable>

//                 <Pressable
//                   onPress={() => onIgnore(item._id)}
//                   disabled={busy}
//                   style={[
//                     styles.secondaryBtn,
//                     { paddingVertical: t.btnPadV, paddingHorizontal: t.btnPadH, borderRadius: t.radius - 4 },
//                     busy && { opacity: 0.6 },
//                   ]}
//                 >
//                   <Text style={styles.secondaryText}>Ignore</Text>
//                 </Pressable>
//               </View>
//             </View>
//           )}
//         </View>
//       </Pressable>
//     );
//   }, [busyMap, markSeen, onDismissLocal, onAccept, onIgnore, t]);

//   return (
//     <View style={[{ width: "100%" }, containerStyle]}>
//       {/* Header new-count removed per request */}
//       <View style={styles.headerRow}>
//         <Text style={[styles.title, { fontSize: t.title }]}>Your Health Tips Today</Text>
//       </View>

//       {loading && dataset.length === 0 ? (
//         <View style={[styles.card, { padding: t.pad }]}>
//           <Text style={{ fontSize: 16, color: "#4b5563" }}>Loading suggestions…</Text>
//         </View>
//       ) : dataset.length === 0 ? (
//         <View style={[styles.card, { padding: 20, alignItems: "center", backgroundColor: "#f9fafb" }]}>
//           <Text style={{ fontSize: 36, marginBottom: 6 }}>✅</Text>
//           <Text style={{ fontSize: 16, color: "#4b5563" }}>You're all caught up!</Text>
//           <Text style={{ fontSize: 14, color: "#6b7280", marginTop: 4 }}>
//             {err ? "Loaded saved tips." : "No new health tips at the moment."}
//           </Text>
//         </View>
//       ) : (
//         <FlatList
//           data={dataset}
//           keyExtractor={(m) => m._id}
//           renderItem={renderItem}
//           contentContainerStyle={{ gap: 10 }}
//           showsVerticalScrollIndicator={false}
//           scrollEnabled={false}
//           removeClippedSubviews
//           initialNumToRender={6}
//           windowSize={7}
//         />
//       )}
//     </View>
//   );
// }

// /** goal cell */
// function GoalCell({ label, value }: { label: string; value: string }) {
//   return (
//     <View style={styles.goalCell}>
//       <Text style={styles.goalCellLabel}>{label}</Text>
//       <Text style={styles.goalCellValue} numberOfLines={1}>{value}</Text>
//     </View>
//   );
// }

// /** sample fallback (used only if API & storage fail) */
// function sampleMessages(): PersonalizedMessage[] {
//   return [
//     {
//       _id: "sample-1",
//       user_id: "demo",
//       text: "Great job! Do you want to try a 45-min walk now?",
//       type: "update",
//       goal: {
//         action_template_id: "template-1",
//         title: "Daily Walking",
//         description: "Walk at a comfortable pace for 45 minutes inside your home.",
//         category: "Exercise",
//         target_value: "45",
//         target_unit: "minutes",
//         frequency: "Daily",
//         difficulty_level: "Beginner",
//         next_due_date: new Date().toISOString(),
//       },
//       seen: false,
//       status: "created",
//       createdAt: new Date(Date.now() - 3600000).toISOString(),
//       updatedAt: new Date().toISOString(),
//     },
//     {
//       _id: "sample-2",
//       user_id: "demo",
//       text: "Don’t forget your hydration!",
//       type: "encourage",
//       goal: {
//         action_template_id: "template-2",
//         title: "Daily Hydration",
//         description: "Remember to drink water regularly throughout the day.",
//         category: "Hydration",
//         target_value: "8",
//         target_unit: "glasses",
//         frequency: "Daily",
//         difficulty_level: "Beginner",
//         next_due_date: new Date().toISOString(),
//       },
//       seen: false,
//       status: "created",
//       createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
//       updatedAt: new Date().toISOString(),
//     },
//   ];
// }

// /** styles */
// const styles = StyleSheet.create({
//   headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
//   title: { fontWeight: "700", color: "#111827" },

//   card: {
//     width: "100%",
//     backgroundColor: "#ffffff",
//     borderColor: "#e5e7eb",
//     borderWidth: 1,
//     borderRadius: 14,
//   },

//   rowCard: {
//     borderWidth: StyleSheet.hairlineWidth,
//     borderColor: "#E5E7EB",
//     flexDirection: "row",
//     gap: 10,
//     backgroundColor: "#fff",
//     shadowColor: "#000",
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 3 },
//   },
//   iconCircle: {
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: "#fff",
//     borderColor: "#e5e7eb",
//     borderWidth: 1,
//   },

//   topRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 6 },
//   msgText: { fontWeight: "600", color: "#111827" },
//   meta: { color: "#6b7280", marginTop: 4 },

//   dismissBtn: { alignItems: "center", justifyContent: "center", backgroundColor: "#F3F4F6" },

//   goalBox: {
//     marginTop: 10,
//     backgroundColor: "#ffffff",
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: "#E5E7EB",
//     gap: 8,
//   },
//   goalTitle: { fontWeight: "700", color: "#111827" },
//   goalDesc: { color: "#4b5563" },

//   goalGrid: { flexDirection: "row", flexWrap: "wrap" },
//   goalCell: {
//     flexBasis: "48%",
//     backgroundColor: "#F3F4F6",
//     padding: 8,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#E5E7EB",
//     marginBottom: 8,
//   },
//   goalCellLabel: { fontSize: 11, color: "#6b7280" },
//   goalCellValue: { fontSize: 14, fontWeight: "600", color: "#111827", marginTop: 2 },

//   primaryBtn: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 6,
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     borderRadius: 10,
//     backgroundColor: "#4F46E5",
//   },
//   primaryText: { color: "#fff", fontWeight: "700" },

//   secondaryBtn: {
//     flex: 1,
//     alignItems: "center",
//     justifyContent: "center",
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     borderRadius: 10,
//     backgroundColor: "#EEF2FF",
//     borderWidth: 1,
//     borderColor: "#C7D2FE",
//   },
//   secondaryText: { color: "#4F46E5", fontWeight: "700" },
// });

// components/PersonalizedMessagesRN.tsx
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  ListRenderItemInfo,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  useWindowDimensions
} from "react-native";

// adjust if paths differ
import { api } from "../lib/api";
import { authReady } from "../lib/authReady";
import { useFocusEffect } from "expo-router";

/** Types (same as your spec) */
interface Goal {
  action_template_id: string;
  title: string;
  description: string;
  category: string;
  target_value: string;
  target_unit: string;
  frequency: string;
  difficulty_level: string;
  next_due_date: string;
}
export interface PersonalizedMessage {
  _id: string;
  user_id: string;
  text: string;
  type: "update" | "encourage" | "reminder" | "achievement" | "alert";
  goal?: Goal;
  seen: boolean;
  status: string; // created | accepted | ignored | ...
  createdAt: string;
  updatedAt: string;
}
interface Props {
  messages?: PersonalizedMessage[];
  onMessageAction?: (messageId: string, action: "accept" | "ignore" | "dismiss" | "seen") => void;
  limit?: number;
  containerStyle?: ViewStyle;
}

/** Helpers */
function formatWhen(s: string) {
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  const diff = Math.max(0, Date.now() - d.getTime());
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return d.toLocaleDateString();
}
function formatTarget(goal: Goal) {
  const v = goal.target_value;
  const u = (goal.target_unit || "").toLowerCase();
  if (u === "minutes" || u === "min") return `${v} minutes`;
  if (u === "dose" || u === "doses") return v === "1" ? "1 dose" : `${v} doses`;
  if (u === "glass" || u === "glasses") return v === "1" ? "1 glass" : `${v} glasses`;
  return `${v} ${goal.target_unit ?? ""}`.trim();
}
function palette(type: PersonalizedMessage["type"]) {
  // subtle white card with accent-colored icon
  switch (type) {
    case "encourage": return { bg: "#FFFFFF", icon: "#059669", border: "#E5E7EB" };
    case "reminder": return { bg: "#FFFFFF", icon: "#2563EB", border: "#E5E7EB" };
    case "alert": return { bg: "#FFFFFF", icon: "#DC2626", border: "#E5E7EB" };
    case "achievement": return { bg: "#FFFFFF", icon: "#7C3AED", border: "#E5E7EB" };
    default: return { bg: "#FFFFFF", icon: "#EA580C", border: "#E5E7EB" };
  }
}
function iconNameFor(msg: PersonalizedMessage) {
  const cat = msg.goal?.category?.toLowerCase() || "";
  if (cat.includes("hydration") || cat.includes("water")) return "water-outline" as const;
  if (cat.includes("activity") || cat.includes("walk") || cat.includes("exercise")) return "walk-outline" as const;
  if (cat.includes("vaccination") || cat.includes("health")) return "heart" as const;
  switch (msg.type) {
    case "encourage": return "heart" as const;
    case "reminder": return "notifications-outline" as const;
    case "alert": return "alert-circle" as const;
    case "achievement": return "checkmark-circle" as const;
    default: return "notifications-outline" as const;
  }
}

const STORAGE_MESSAGES = "lw:personalized-messages";
const STORAGE_DISMISSED = "lw:dismissed-message-ids";

/** API helper: PATCH status */
async function patchSuggestionStatus(id: string, status: string): Promise<PersonalizedMessage> {
  await authReady();
  // Body is { status: "accepted" | "ignored" | ... }
  return api.patch<PersonalizedMessage>(`/personalized-suggestions/${id}/status`, { status });
}

/** Component */
export function PersonalizedMessagesRN({ messages, onMessageAction, limit, containerStyle }: Props) {
  const [items, setItems] = useState<PersonalizedMessage[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busyMap, setBusyMap] = useState<Record<string, boolean>>({}); // per-item in-flight

  const { width, height } = useWindowDimensions();
  const isPhone = width < 600;
  const compact = width < 380;

   const fetchApi = useCallback(async () => {
    setLoading(true); 
    setErr(null);
    try {
      await authReady();
      const data = await api.get<PersonalizedMessage[]>("/personalized-suggestions");
      setItems(data ?? []);
      AsyncStorage.setItem(STORAGE_MESSAGES, JSON.stringify(data ?? []));
    } catch (e: any) {
      setErr(e?.message ?? "Couldn't load suggestions");
      const saved = await AsyncStorage.getItem(STORAGE_MESSAGES);
      if (saved) {
        try { setItems(JSON.parse(saved)); }
        catch { setItems(sampleMessages()); }
      } else {
        setItems(sampleMessages());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!messages?.length) {
        fetchApi();
      }
    }, [messages, fetchApi])
  );

  const t = useMemo(() => ({
    pad: compact ? 10 : 12,
    gap: compact ? 8 : 10,
    radius: 14,
    iconSize: compact ? 22 : 24,
    iconCircle: compact ? 42 : 46,
    title: compact ? 18 : 20,
    msg: compact ? 15 : 16,
    meta: 12,
    btnPadV: compact ? 9 : 10,
    btnPadH: compact ? 10 : 12,
  }), [compact]);

  // hydrate & fetch
  useEffect(() => {
    let cancelled = false;

    async function fetchApi() {
      setLoading(true); setErr(null);
      try {
        await authReady();
        const data = await api.get<PersonalizedMessage[]>("/personalized-suggestions");
        if (!cancelled) {
          setItems(data ?? []);
          AsyncStorage.setItem(STORAGE_MESSAGES, JSON.stringify(data ?? []));
        }
      } catch (e: any) {
        if (!cancelled) {
          setErr(e?.message ?? "Couldn’t load suggestions");
          const saved = await AsyncStorage.getItem(STORAGE_MESSAGES);
          if (saved) {
            try { setItems(JSON.parse(saved)); }
            catch { setItems(sampleMessages()); }
          } else {
            setItems(sampleMessages());
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_DISMISSED);
        if (raw) setDismissed(new Set(JSON.parse(raw)));
      } catch { }
    })();

    if (messages?.length) {
      setItems(messages);
      AsyncStorage.setItem(STORAGE_MESSAGES, JSON.stringify(messages));
    } else {
      fetchApi();
    }

    return () => { cancelled = true; };
  }, [messages]);

  const dataset = useMemo(() => {
    const arr = items
      .filter(m => !dismissed.has(m._id))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    return typeof limit === "number" ? arr.slice(0, Math.max(0, limit)) : arr;
  }, [items, dismissed, limit]);

  const onDismissLocal = useCallback(async (id: string) => {
    const next = new Set(dismissed); next.add(id);
    setDismissed(next);
    try { await AsyncStorage.setItem(STORAGE_DISMISSED, JSON.stringify(Array.from(next))); } catch { }
    onMessageAction?.(id, "dismiss");
  }, [dismissed, onMessageAction]);

  const markSeen = useCallback((id: string) => {
    setItems(list => list.map(m => (m._id === id ? { ...m, seen: true } : m)));
    onMessageAction?.(id, "seen");
  }, [onMessageAction]);

  // Accept → PATCH {status:"accepted"} (optimistic)
  const onAccept = useCallback(async (id: string) => {
    setBusyMap(m => ({ ...m, [id]: true }));
    const prev = items;
    // optimistic
    setItems(list => list.map(m => (m._id === id ? { ...m, status: "accepted", seen: true } : m)));
    try {
      await patchSuggestionStatus(id, "accepted");
      onMessageAction?.(id, "accept");
    } catch (e) {
      // rollback on error
      setItems(prev);
    } finally {
      setBusyMap(m => { const { [id]: _, ...rest } = m; return rest; });
    }
  }, [items, onMessageAction]);

  // Ignore → PATCH {status:"ignored"} (then hide)
  const onIgnore = useCallback(async (id: string) => {
    setBusyMap(m => ({ ...m, [id]: true }));
    try {
      await patchSuggestionStatus(id, "rejected");
      onMessageAction?.(id, "ignore");
      // hide the card after ignoring
      setItems(list => list.filter(m => m._id !== id));
      // also persist hidden in dismissed set
      const next = new Set(dismissed); next.add(id);
      setDismissed(next);
      try { await AsyncStorage.setItem(STORAGE_DISMISSED, JSON.stringify(Array.from(next))); } catch { }
    } finally {
      setBusyMap(m => { const { [id]: _, ...rest } = m; return rest; });
    }
  }, [dismissed, onMessageAction]);

  const renderItem = useCallback(({ item }: ListRenderItemInfo<PersonalizedMessage>) => {
    const pal = palette(item.type);
    const iconName = iconNameFor(item);
    const busy = !!busyMap[item._id];

    // return (
    //   <Pressable
    //     key={item._id}
    //     onPress={() => !item.seen && markSeen(item._id)}
    //     android_ripple={{ color: "#E5E7EB" }}
    //     style={[
    //       styles.rowCard,
    //       {
    //         backgroundColor: pal.bg,
    //         borderColor: pal.border,
    //         padding: t.pad,
    //         borderRadius: t.radius,
    //         shadowOpacity: Platform.OS === "ios" ? 0.06 : 0,
    //         opacity: busy ? 0.7 : 1,
    //       },
    //     ]}
    //   >
    //     {/* Left icon */}
    //     <View style={[
    //       styles.iconCircle,
    //       { width: t.iconCircle, height: t.iconCircle, borderRadius: t.iconCircle / 2 }
    //     ]}>
    //       <Ionicons name={iconName} size={t.iconSize} color={pal.icon} />
    //     </View>

    //     {/* Content: make scrollable in case of long text/goal (phone-friendly) */}
    //     <ScrollView
    //       style={{ flex: 1, maxHeight: isPhone ? 220 : undefined }}   // keeps card compact on phones
    //       contentContainerStyle={{ paddingRight: 6 }}
    //       nestedScrollEnabled
    //       keyboardShouldPersistTaps="handled"
    //       showsVerticalScrollIndicator={false}
    //     >
    //       <View style={styles.topRow}>
    //         <View style={{ flex: 1, paddingRight: 6 }}>
    //           {/* (Badges removed per request) */}
    //           <Text style={[styles.msgText, { fontSize: t.msg }]} numberOfLines={6}>
    //             {item.text}
    //           </Text>
    //           <Text style={[styles.meta, { fontSize: t.meta }]}>{formatWhen(item.createdAt)}</Text>
    //         </View>

    //         {/* Dismiss (local only) */}
    //         <Pressable
    //           onPress={() => onDismissLocal(item._id)}
    //           accessibilityRole="button"
    //           hitSlop={14}
    //           style={[styles.dismissBtn, { width: 32, height: 32, borderRadius: 16 }]}
    //           disabled={busy}
    //         >
    //           <Ionicons name="close" size={18} color="#6b7280" />
    //         </Pressable>
    //       </View>

    //       {/* Goal block */}
    //       {item.goal && (
    //         <View style={[styles.goalBox, { padding: t.pad, borderRadius: t.radius - 2 }]}>
    //           <Text style={[styles.goalTitle, { fontSize: compact ? 15 : 16 }]} numberOfLines={1}>
    //             {item.goal.title}
    //           </Text>
    //           <Text style={[styles.goalDesc, { fontSize: compact ? 13 : 14 }]} numberOfLines={4}>
    //             {item.goal.description}
    //           </Text>

    //           <View style={[styles.goalGrid]}>
    //             <GoalCell label="Target" value={formatTarget(item.goal)} />
    //             <GoalCell label="Frequency" value={item.goal.frequency} />
    //             <GoalCell label="Difficulty" value={item.goal.difficulty_level} />
    //             <GoalCell label="Category" value={item.goal.category} />
    //           </View>

    //           <View style={{ flexDirection: "row", gap: 10 }}>
    //             <Pressable
    //               onPress={() => onAccept(item._id)}
    //               disabled={busy || item.status === "accepted"}
    //               style={[
    //                 styles.primaryBtn,
    //                 { paddingVertical: t.btnPadV, paddingHorizontal: t.btnPadH, borderRadius: t.radius - 4 },
    //                 (busy || item.status === "accepted") && { opacity: 0.6 },
    //               ]}
    //               hitSlop={6}
    //             >
    //               <Ionicons name="checkmark" size={16} color="#fff" />
    //               <Text style={styles.primaryText}>{item.status === "accepted" ? "Accepted" : "Accept"}</Text>
    //             </Pressable>

    //             <Pressable
    //               onPress={() => onIgnore(item._id)}
    //               disabled={busy}
    //               style={[
    //                 styles.secondaryBtn,
    //                 { paddingVertical: t.btnPadV, paddingHorizontal: t.btnPadH, borderRadius: t.radius - 4 },
    //                 busy && { opacity: 0.6 },
    //               ]}
    //               hitSlop={6}
    //             >
    //               <Text style={styles.secondaryText}>Ignore</Text>
    //             </Pressable>
    //           </View>
    //         </View>
    //       )}
    //     </ScrollView>
    //   </Pressable>
    // );
    return (
      <Pressable
        key={item._id}
        onPress={() => !item.seen && markSeen(item._id)}
        android_ripple={{ color: "#E5E7EB" }}
        style={[
          styles.rowCard,
          {
            backgroundColor: pal.bg,
            borderColor: pal.border,
            padding: t.pad,
            borderRadius: t.radius,
            shadowOpacity: Platform.OS === "ios" ? 0.06 : 0,
            opacity: busy ? 0.7 : 1,
          },
        ]}
      >
        {/* Left icon */}
        <View
          style={[
            styles.iconCircle,
            { width: t.iconCircle, height: t.iconCircle, borderRadius: t.iconCircle / 2 },
          ]}
        >
          <Ionicons name={iconName} size={t.iconSize} color={pal.icon} />
        </View>

        {/* Content (non-scrollable) */}
        <View style={{ flex: 1 }}>
          <View style={styles.topRow}>
            <View style={{ flex: 1, paddingRight: 6 }}>
              <Text style={[styles.msgText, { fontSize: t.msg }]} numberOfLines={6}>
                {item.text}
              </Text>
              <Text style={[styles.meta, { fontSize: t.meta }]}>{formatWhen(item.createdAt)}</Text>
            </View>

            {/* Dismiss (local only) */}
            <Pressable
              onPress={() => onDismissLocal(item._id)}
              accessibilityRole="button"
              hitSlop={14}
              style={[styles.dismissBtn, { width: 32, height: 32, borderRadius: 16 }]}
              disabled={busy}
            >
              <Ionicons name="close" size={18} color="#6b7280" />
            </Pressable>
          </View>

          {/* Goal block */}
          {item.goal && (
            <View style={[styles.goalBox, { padding: t.pad, borderRadius: t.radius - 2 }]}>
              <Text style={[styles.goalTitle, { fontSize: compact ? 15 : 16 }]} numberOfLines={1}>
                {item.goal.title}
              </Text>
              <Text style={[styles.goalDesc, { fontSize: compact ? 13 : 14 }]} numberOfLines={4}>
                {item.goal.description}
              </Text>

              <View style={[styles.goalGrid]}>
                <GoalCell label="Target" value={formatTarget(item.goal)} />
                <GoalCell label="Frequency" value={item.goal.frequency} />
                <GoalCell label="Difficulty" value={item.goal.difficulty_level} />
                <GoalCell label="Category" value={item.goal.category} />
              </View>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <Pressable
                  onPress={() => onAccept(item._id)}
                  disabled={busy || item.status === "accepted"}
                  style={[
                    styles.primaryBtn,
                    { paddingVertical: t.btnPadV, paddingHorizontal: t.btnPadH, borderRadius: t.radius - 4 },
                    (busy || item.status === "accepted") && { opacity: 0.6 },
                  ]}
                  hitSlop={6}
                >
                  <Ionicons name="checkmark" size={16} color="#fff" />
                  <Text style={styles.primaryText}>
                    {item.status === "accepted" ? "Accepted" : "Accept"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => onIgnore(item._id)}
                  disabled={busy}
                  style={[
                    styles.secondaryBtn,
                    { paddingVertical: t.btnPadV, paddingHorizontal: t.btnPadH, borderRadius: t.radius - 4 },
                    busy && { opacity: 0.6 },
                  ]}
                  hitSlop={6}
                >
                  <Text style={styles.secondaryText}>Ignore</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Pressable>
    );

  }, [busyMap, markSeen, onDismissLocal, onAccept, onIgnore, t, isPhone, compact]);

  // Make the WHOLE component scrollable on its own, with a comfy max height
  const listMaxHeight = Math.max(280, Math.floor(height * 0.55));

  return (
    <View style={[{ width: "100%" }, containerStyle]}>
      {/* Header new-count removed per request */}
      <View style={styles.headerRow}>
        <Text style={[styles.title, { fontSize: t.title }]}>Your Health Tips Today</Text>
      </View>

      {loading && dataset.length === 0 ? (
        <View style={[styles.card, { padding: t.pad }]}>
          <Text style={{ fontSize: 16, color: "#4b5563" }}>Loading suggestions…</Text>
        </View>
      ) : dataset.length === 0 ? (
        <View style={[styles.card, { padding: 20, alignItems: "center", backgroundColor: "#f9fafb" }]}>
          <Text style={{ fontSize: 36, marginBottom: 6 }}>✅</Text>
          <Text style={{ fontSize: 16, color: "#4b5563" }}>You're all caught up!</Text>
          <Text style={{ fontSize: 14, color: "#6b7280", marginTop: 4 }}>
            {err ? "Loaded saved tips." : "No new health tips at the moment."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={dataset}
          keyExtractor={(m) => m._id}
          renderItem={renderItem}
          contentContainerStyle={{ gap: 10, paddingBottom: isPhone ? 6 : 0 }}
          showsVerticalScrollIndicator={false}
          // ↓ make the whole content scrollable here
          scrollEnabled
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: listMaxHeight }}
          removeClippedSubviews
          initialNumToRender={6}
          windowSize={7}
        />
      )}
    </View>
  );
}

/** goal cell */
function GoalCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.goalCell}>
      <Text style={styles.goalCellLabel}>{label}</Text>
      <Text style={styles.goalCellValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

/** sample fallback (used only if API & storage fail) */
function sampleMessages(): PersonalizedMessage[] {
  return [
    {
      _id: "sample-1",
      user_id: "demo",
      text: "Great job! Do you want to try a 45-min walk now?",
      type: "update",
      goal: {
        action_template_id: "template-1",
        title: "Daily Walking",
        description: "Walk at a comfortable pace for 45 minutes inside your home.",
        category: "Exercise",
        target_value: "45",
        target_unit: "minutes",
        frequency: "Daily",
        difficulty_level: "Beginner",
        next_due_date: new Date().toISOString(),
      },
      seen: false,
      status: "created",
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "sample-2",
      user_id: "demo",
      text: "Don’t forget your hydration!",
      type: "encourage",
      goal: {
        action_template_id: "template-2",
        title: "Daily Hydration",
        description: "Remember to drink water regularly throughout the day.",
        category: "Hydration",
        target_value: "8",
        target_unit: "glasses",
        frequency: "Daily",
        difficulty_level: "Beginner",
        next_due_date: new Date().toISOString(),
      },
      seen: false,
      status: "created",
      createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

/** styles */
const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  title: { fontWeight: "600", color: "#111827" },

  card: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderColor: "#e5e7eb",
    borderWidth: 1,
    borderRadius: 14,
  },

  rowCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#E5E7EB",
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    // subtle Android elevation
    ...Platform.select({ android: { elevation: 1 } }),
  },
  iconCircle: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderColor: "#e5e7eb",
    borderWidth: 1,
  },

  topRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 6 },
  msgText: { fontWeight: "600", color: "#111827" },
  meta: { color: "#6b7280", marginTop: 4 },

  dismissBtn: { alignItems: "center", justifyContent: "center", backgroundColor: "#F3F4F6" },

  goalBox: {
    marginTop: 10,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    gap: 8,
  },
  goalTitle: { fontWeight: "700", color: "#111827" },
  goalDesc: { color: "#4b5563" },

  goalGrid: { flexDirection: "row", flexWrap: "wrap" },
  goalCell: {
    flexBasis: "48%",
    backgroundColor: "#F3F4F6",
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 8,
  },
  goalCellLabel: { fontSize: 11, color: "#6b7280" },
  goalCellValue: { fontSize: 14, fontWeight: "600", color: "#111827", marginTop: 2 },

  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#4F46E5",
  },
  primaryText: { color: "#fff", fontWeight: "700" },

  secondaryBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },
  secondaryText: { color: "#4F46E5", fontWeight: "700" },
});
