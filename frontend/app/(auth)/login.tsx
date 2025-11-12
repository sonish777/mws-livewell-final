import { Link, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../../providers/AuthProvider";

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { next } = useLocalSearchParams<{ next?: string }>();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      // if ?next=/something is present, go there; else go /home
      const target = typeof next === "string" && next.startsWith("/") ? next : "/home";
      router.replace(target);
    } catch (e: any) {
      setError(e?.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  // return (

  //   <View style={styles.container}>
  //     <Text style={styles.h1}>Log in</Text>

  //     <TextInput
  //       style={styles.input}
  //       placeholder="you@example.com"
  //       autoCapitalize="none"
  //       keyboardType="email-address"
  //       value={email}
  //       onChangeText={setEmail}
  //     />

  //     <TextInput
  //       style={styles.input}
  //       placeholder="••••••••"
  //       secureTextEntry
  //       value={password}
  //       onChangeText={setPassword}
  //     />

  //     {error ? <Text style={styles.err}>{error}</Text> : null}

  //     <Pressable
  //       style={[styles.primary, loading && { opacity: 0.7 }]}
  //       onPress={onSubmit}
  //       disabled={loading}
  //       accessibilityLabel="Log in"
  //     >
  //       <Text style={styles.primaryText}>{loading ? "Logging in…" : "Log in"}</Text>
  //     </Pressable>

  //     {/* carry `next` through to signup if present */}
  //     <Link
  //       href={{ pathname: "/signup", params: typeof next === "string" ? { next } : undefined }}
  //       style={{ marginTop: 16 }}
  //     >
  //       <Text style={{ color: "#4F46E5", fontSize: 18 }}>Create an account</Text>
  //     </Link>
  //   </View>
  // );
  return (
    <View style={styles.container}>
      {/* Welcome + Motivation */}
      <View style={styles.greetingBlock}>
        <Text style={styles.welcome}>Welcome to LiveWell 👋</Text>
        <Text style={styles.motivation}>
          Let’s take a small step today towards a healthier, happier you.
        </Text>
      </View>

      <Text style={styles.h1}>Log in</Text>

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
        placeholder="••••••••"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {error ? <Text style={styles.err}>{error}</Text> : null}

      <Pressable
        style={[styles.primary, loading && { opacity: 0.7 }]}
        onPress={onSubmit}
        disabled={loading}
        accessibilityLabel="Log in"
      >
        <Text style={styles.primaryText}>
          {loading ? "Logging in…" : "Log in"}
        </Text>
      </Pressable>

      <Link
        href={{
          pathname: "/signup",
          params: typeof next === "string" ? { next } : undefined,
        }}
        style={{ marginTop: 16 }}
        asChild
      >
        <Text style={{ color: "#4F46E5", fontSize: 18 }}>
          Create an account
        </Text>
      </Link>
    </View>
  );

}

const styles = StyleSheet.create({

  // err: { color: "#DC2626", fontSize: 14, marginTop: 4 },
  container: { flex: 1, padding: 20, gap: 12, justifyContent: "center" },

  greetingBlock: {
    marginBottom: 20,
    alignItems: "center",
  },
  welcome: {
    fontSize: 24,
    fontWeight: "600",
    color: "#1E293B", // slate-800
    textAlign: "center",
  },
  motivation: {
    marginTop: 6,
    fontSize: 16,
    fontWeight: "400",
    color: "#64748B", // slate-500
    textAlign: "center",
  },

  h1: { fontSize: 28, fontWeight: "700", color: "#0F172A", marginBottom: 12 },

  label: { fontSize: 18, color: "#334155" },

  input: {
    fontSize: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    backgroundColor: "white",
  },

  primary: {
    marginTop: 8,
    backgroundColor: "#4F46E5",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  primaryText: { color: "white", fontSize: 20, fontWeight: "700" },

  err: { color: "#DC2626", fontSize: 14, marginTop: 4 },
});
