// app/onboarding/complete.tsx
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { store } from "../../lib/storage";
import { colors, radius } from "../../theme";

export default function PostSignupComplete() {
  const { name, next } = useLocalSearchParams<{ name?: string; next?: string }>();
  // const savedName = store.get<string>("profile:name", "");
  // const name = qpName || "";
    // (typeof qpName === "string" && qpName.trim()) ||
    // // (savedName?.trim() ?? "") ||
    // "Friend";

  const goUpdateProfile = () => {
    
    const params: Record<string, string> = { name: name || "" };
    console.log("🚀 ~ goUpdateProfile ~ params.name:", params.name)
    if (typeof next === "string" && next.startsWith("/")) params.next = next;
    router.push({ pathname: "/onboarding/profile-wizard", params });
  };

  const skipForNow = () => {
    const target = typeof next === "string" && next.startsWith("/") ? next : "/home";
    router.replace(target);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={{ alignItems: "center", padding: 16 }}>
        <View style={styles.card}>
          <View style={styles.heroIconWrap}><Text style={{ fontSize: 26 }}>💚</Text></View>
          <Text style={styles.title}>You&apos;re All Set, {name}!</Text>
          <Text style={styles.subtitle}>Let&apos;s complete a few steps to set you up</Text>

          <View style={styles.recoWrap}>
            <Text style={styles.recoTitle}>Get started with LiveWell</Text>
            {[
              ["🟣", "Complete Your Profile", "Add your age, medical conditions, and emergency contacts"],
              ["🔗", "Add Your Medications", "Keep track of your medications and dosages"],
              ["📞", "Set Emergency Contacts", "Add contacts who can be reached in case of emergency"],
              ["✅", "Daily Wellness Check-in", "Start tracking your mood, hydration, and activity"],
            ].map(([icon, title, sub], i) => (
              <Pressable key={i} onPress={goUpdateProfile} style={({ pressed }) => [
                styles.taskRow,
                pressed && { backgroundColor: "#F3F4F6" } // light feedback on press
              ]}>
                <View style={styles.taskIconBadge}>
                  <Text style={{ fontSize: 16 }}>{icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.taskTitle}>{title}</Text>
                  <Text style={styles.taskSub}>{sub}</Text>
                </View>
              </Pressable>
            ))}
          </View>

          <Pressable style={styles.primaryBtn} onPress={goUpdateProfile}>
            <Text style={styles.primaryTxt}>Update Profile</Text>
          </Pressable>

          {/* <Pressable onPress={skipForNow} style={{ marginTop: 10 }}>
            <Text style={styles.laterLink}>I&apos;ll do this later</Text>
          </Pressable> */}

          <Text style={styles.footerHint}>
            You can always update your information from your profile page
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F8FAFF" },
  card: {
    width: "100%", maxWidth: 520, backgroundColor: "#FFFFFF",
    borderRadius: radius.lg, borderWidth: 1, borderColor: "#E5E7EB",
    padding: 18, gap: 12, shadowColor: "#000", shadowOpacity: 0.05,
    shadowRadius: 10, elevation: 2,
  },
  heroIconWrap: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: "#E8FFF0",
    alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 6,
  },
  title: { fontSize: 24, fontWeight: "700", color: colors.text, textAlign: "center", marginTop: 6 },
  subtitle: { fontSize: 14, color: colors.subtext, textAlign: "center" },
  recoWrap: { marginTop: 10, padding: 14, borderRadius: radius.md, backgroundColor: "#F5F7FF", gap: 10 },
  recoTitle: { fontSize: 18, color: colors.subtext, marginBottom: 4, fontWeight: "600", textAlign: "center" },
  taskRow: {
    flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFFFFF",
    borderWidth: 1, borderColor: "#E5E7EB", borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 12,
  },
  taskIconBadge: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: "#F1F5FF",
    alignItems: "center", justifyContent: "center",
  },
  taskTitle: { fontSize: 15, fontWeight: "600", color: colors.text },
  taskSub: { fontSize: 13, color: colors.subtext, marginTop: 2 },
  primaryBtn: { backgroundColor: colors.indigo, borderRadius: radius.md, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  primaryTxt: { color: "#fff", fontSize: 16, fontWeight: "700" },
  laterLink: { color: "#4F46E5", textDecorationLine: "underline", fontSize: 14, textAlign: "center" },
  footerHint: { textAlign: "center", color: colors.subtext, marginTop: 12, fontSize: 12 },
});
