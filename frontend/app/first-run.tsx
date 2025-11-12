import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { ActivityIndicator, SafeAreaView, Text } from "react-native";
import { api } from "../lib/api";
import { useAuth } from "../providers/AuthProvider";

// Server should expose or you can fallback to local flags if needed.
type ProfileFlags = { frailtyCompleted?: boolean; dietaryCompleted?: boolean };

export default function FirstRun() {
  const { user } = useAuth();
  const { cameFrom } = useLocalSearchParams(); // optional

  React.useEffect(() => {
    let done = false;
    (async () => {
      if (!user) { router.replace("/login?next=/first-run"); return; }
      try {
        // You can also read from `/users/profile` if you already have it
        const flags = await api.get<ProfileFlags>("/users/first-run-flags");
        if (done) return;

        if (!flags?.frailtyCompleted) {
          router.replace("/frailty"); // your existing index (questionnaire)
          return;
        }
        if (!flags?.dietaryCompleted) {
          router.replace("/dietary/setup");
          return;
        }
        router.replace("/home");
      } catch {
        // Fail-safe: if API is down, at least send them to frailty first
        router.replace("/frailty");
      }
    })();
    return () => { done = true; };
  }, [user]);

  return (
    <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator />
      <Text style={{ marginTop: 8 }}>Preparing your first-time setup…</Text>
    </SafeAreaView>
  );
}
