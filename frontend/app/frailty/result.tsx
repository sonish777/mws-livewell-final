// import { router, useLocalSearchParams } from "expo-router";
// import React from "react";
// import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
// import Card from "../../components/Card";
// import { colors } from "../../theme";


// export default function FrailtyResult() {
//   const { score, category, id } =
//     useLocalSearchParams<{ score?: string; category?: string; id?: string }>();

//   const s = Number(score ?? 0);
//   const cat = String(category ?? "").trim() || classifyLocal(s);

//   return (
//     <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
//       <Card style={{ alignItems: "center", gap: 10, maxWidth: 720, width: "100%" }}>
//         <Text style={styles.h1}>Your frailty result</Text>

//         <Text style={styles.score}>{Number.isFinite(s) ? s : "-"}</Text>
//         <Text style={styles.category}>{cat}</Text>

//         {id ? <Text style={styles.meta}>Reference: {id}</Text> : null}

//         <Text style={styles.sub}>
//           We’ll use this to personalize your plan. You can revisit this check later from your profile.
//         </Text>

//         {/* ✅ Avoid styling Link/Text directly; wrap Pressable */}
//         {/* <View style={{ marginTop: 12 }}>
//           <Link href="/goals" asChild>
//             <Pressable accessibilityRole="button">
//               <Text style={styles.link}>Choose your goals</Text>
//             </Pressable>
//           </Link>
//         </View> */}
//         <View style={{ marginTop: 20, width: "100%", alignItems: "center" }}>
//           <Pressable
//             onPress={() => router.replace("/goals")}
//             style={styles.cta}
//             accessibilityRole="button"
//           >
//             <Text style={styles.ctaText}>Choose Your Goals</Text>
//           </Pressable>
//         </View>

//       </Card>
//     </ScrollView>
//   );
// }

// function classifyLocal(score: number) {
//   if (!Number.isFinite(score)) return "—";
//   if (score <= 1) return "Non-Frail";
//   if (score === 2) return "Pre-Frail";
//   return "Frail";
// }

// const styles = StyleSheet.create({
//   page: { flex: 1 },
//   pageContent: { alignItems: "center", justifyContent: "center", padding: 16 },
//   h1: { fontSize: 26, fontWeight: "800", color: colors.text },
//   score: { fontSize: 56, fontWeight: "900", color: colors.indigo, lineHeight: 64 },
//   category: { fontSize: 18, fontWeight: "800", color: "#1F2937" },
//   meta: { fontSize: 12, color: "#6B7280" },
//   sub: { color: colors.subtext, textAlign: "center", marginTop: 6 },
//   link: { color: colors.indigo, fontWeight: "800", fontSize: 16 },

//   cta: {
//   backgroundColor: colors.indigo,
//   borderRadius: 12,
//   paddingVertical: 14,
//   paddingHorizontal: 24,
//   width: "100%",
//   maxWidth: 300,
//   alignItems: "center",
//   marginTop: 12,
// },
// ctaText: {
//   color: "white",
//   fontSize: 18,
//   fontWeight: "700",
// },

// });

import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Card from "../../components/Card";
import { colors } from "../../theme";

export default function FrailtyResult() {
  const { score, category, id, next_stage } =
    useLocalSearchParams<{ score?: string; category?: string; id?: string; next_stage?: string }>();

  const s = Number(score ?? 0);
  const cat = String(category ?? "").trim() || classifyLocal(s);
  const rid = String(id ?? "").trim();
  const stage = String(next_stage ?? "");

  // 🔁 Auto-forward if server says to suggest goals
  React.useEffect(() => {
    if (stage === "goal_suggestion") {
      // pass rid + category to the goals page
      router.replace({ pathname: "/goals", params: { rid, category: cat } });
    }
  }, [stage, rid, cat]);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <Card style={{ alignItems: "center", gap: 10, maxWidth: 720, width: "100%" }}>
        <Text style={styles.h1}>Your frailty result</Text>
        <Text style={styles.score}>{Number.isFinite(s) ? s : "-"}</Text>
        <Text style={styles.category}>{cat}</Text>
        {rid ? <Text style={styles.meta}>Reference: {rid}</Text> : null}
        <Text style={styles.sub}>We’ll use this to personalize your plan.</Text>

        {/* Manual CTA in case auto-forward is disabled/slow */}
        <View style={{ marginTop: 16 }}>
          <Pressable
            onPress={() => router.replace({ pathname: "/goals", params: { rid, category: cat } })}
            style={styles.cta}
          >
            <Text style={styles.ctaText}>See Suggested Goals</Text>
          </Pressable>
        </View>
      </Card>
    </ScrollView>
  );
}

function classifyLocal(score: number) {
  if (!Number.isFinite(score)) return "—";
  if (score <= 1) return "Non-Frail";
  if (score === 2) return "Pre-Frail";
  return "Frail";
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pageContent: { alignItems: "center", justifyContent: "center", padding: 16 },
  h1: { fontSize: 26, fontWeight: "500", color: colors.text },
  score: { fontSize: 56, fontWeight: "600", color: colors.indigo, lineHeight: 64 },
  category: { fontSize: 18, fontWeight: "500", color: "#1F2937" },
  meta: { fontSize: 12, color: "#6B7280" },
  sub: { color: colors.subtext, textAlign: "center", marginTop: 6 },
  cta: { backgroundColor: colors.indigo, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 20, alignItems: "center" },
  ctaText: { color: "white", fontSize: 16, fontWeight: "500" },
});
