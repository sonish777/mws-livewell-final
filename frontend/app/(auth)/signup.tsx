import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { getAuth, updateProfile } from "firebase/auth";
import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "../../lib/api";
import { useAuth } from "../../providers/AuthProvider";

export default function Signup() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { signUp } = useAuth();

  const [displayName, setDisplayName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      // 1) Create Firebase user
      await signUp(email.trim(), password);

      // 2) Ensure Firebase profile has displayName
      const auth = getAuth();
      if (auth.currentUser && displayName.trim()) {
        await updateProfile(auth.currentUser, { displayName: displayName.trim() });
      }

      // 3) Call your Nest signup API (idempotent); api helper injects Bearer token
      try {
        await api.post("/auth/signup", { displayName: displayName.trim() || undefined });
      } catch (e: any) {
        // Treat “User already exists” as success (your backend returns that sometimes)
        if (!/User already exists/i.test(String(e?.message))) {
          throw e;
        }
      }

      // 4) Navigate
      // const target = typeof next === "string" && next.startsWith("/") ? next : "/home";
      // router.replace(target);
    } catch (e: any) {
      setError(e?.message ?? "Sign-up failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.h1}>Create account</Text>

      <TextInput
        style={styles.input}
        placeholder="Full name (display name)"
        autoCapitalize="words"
        value={displayName}
        onChangeText={setDisplayName}
      />

      <TextInput
        style={styles.input}
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Choose a password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {error ? <Text style={styles.err}>{error}</Text> : null}

      <Pressable
        style={[styles.primary, loading && { opacity: 0.7 }]}
        onPress={onSubmit}
        disabled={loading}
        accessibilityLabel="Sign up"
      >
        <Text style={styles.primaryText}>{loading ? "Creating…" : "Sign up"}</Text>
      </Pressable>

      <Link
        href={{ pathname: "/login", params: typeof next === "string" ? { next } : undefined }}
        style={{ marginTop: 16 }}
      >
        <Text style={{ color: "#4F46E5", fontSize: 18 }}>Already have an account? Log in</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 12, justifyContent: "center" },
  h1: { fontSize: 30, fontWeight: "800", color: "#0F172A", marginBottom: 12 },
  input: {
    fontSize: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    backgroundColor: "white",
  },
  primary: { marginTop: 8, backgroundColor: "#4F46E5", padding: 16, borderRadius: 16, alignItems: "center" },
  primaryText: { color: "white", fontSize: 20, fontWeight: "800" },
  err: { color: "#DC2626", fontSize: 14, marginTop: 4 },
});
