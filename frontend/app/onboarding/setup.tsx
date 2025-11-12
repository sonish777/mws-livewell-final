// app/onboarding/setup.tsx
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";

import { getAuth, onIdTokenChanged, updateProfile } from "firebase/auth";
import { onMessage } from "firebase/messaging";

import { api } from "../../lib/api"; // token-aware helper
import { store } from "../../lib/storage";
import { useAuth } from "../../providers/AuthProvider";
import { colors, radius } from "../../theme";
import { getWebFcmToken } from "../../lib/webPush";
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

type Tab = "login" | "signup";

/** Wait for a fresh Firebase ID token (avoids “API before token” race) */
async function waitForFreshToken(timeoutMs = 10000): Promise<string> {
    const auth = getAuth();

    if (auth.currentUser) {
        try {
            return await auth.currentUser.getIdToken(true);
        } catch {}
    }
    return new Promise((resolve, reject) => {
        let unsub = () => {};
        const to = setTimeout(() => {
            try {
                unsub();
            } catch {}
            reject(new Error("Timed out waiting for ID token"));
        }, timeoutMs);

        unsub = onIdTokenChanged(auth, async (user) => {
            if (!user) return;
            try {
                const t = await user.getIdToken(true);
                clearTimeout(to);
                unsub();
                resolve(t);
            } catch {
                // keep listening
            }
        });
    });
}

async function registerForPushNotificationsAsync() {
  let token;

  // Check if physical device (more reliable than Constants.isDevice)
  if (!Device.isDevice) {
    console.warn("Must use physical device for Push Notifications");
    return null;
  }

  if (Platform.OS === 'android') {
    // Set up Android notification channel
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  // Request permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Failed to get push token for push notification!');
    return null;
  }

  // Get FCM token
  try {
    const pushTokenData = await Notifications.getDevicePushTokenAsync();
    token = pushTokenData.data;
    console.log('FCM Token:', token);
  } catch (error) {
    console.log('Error getting FCM token:', error);
    return null;
  }

  return token;
}


export default function OnboardingSetup() {
    const params = useLocalSearchParams<{ name?: string; next?: string }>();
    const nextParam = typeof params?.next === "string" && params.next.startsWith("/") ? params.next : undefined;

    const initialName = typeof params?.name === "string" ? params.name : "";
    console.log("🚀 ~ OnboardingSetup ~ initialName:", initialName);

    const [tab, setTab] = React.useState<Tab>("login");
    const [name, setName] = React.useState(initialName);
    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState<string | null>(null);

    const { signIn, signUp, signInAnonymously } = useAuth();

    // Optional: foreground FCM noop hook
    React.useEffect(() => {
        const unsub = onMessage?.(async () => {});
        return () => {
            try {
                (unsub as any)?.();
            } catch {}
        };
    }, []);

    /** Shared post-auth work for *new* accounts */
    async function afterAuthCreatedAccount(cleanName: string | undefined) {
        // Ensure we have a token ready before backend calls
        await waitForFreshToken().catch(() => null);

        // Persist name locally for future screens
        // if (cleanName) store.set("profile:name", cleanName);

        // Idempotent signup in backend (Bearer via api helper)
        try {
            await api.post("/auth/signup", { displayName: cleanName || undefined });

            let token: string | null | undefined;

            // Get or reuse token
            if (Platform.OS === "web") {
                token = await getWebFcmToken();
            } else {
                token = await registerForPushNotificationsAsync();
            }

            if (!token) {
                console.log("No token received");
                return;
            }

            // Try to register the token
            await api.post("/notifications/fcm-token/register", { token });
        } catch (e: any) {
            const msg = String(e?.message || "");
            if (!/already exists/i.test(msg) && !/user already exists/i.test(msg)) {
                throw e;
            }
        }
    }

    function goComplete(cleanName?: string) {
        const params: Record<string, string> = { name: cleanName || "" };
        if (nextParam) params.next = nextParam;
        router.replace({ pathname: "/onboarding/complete", params });
    }

    // async function handleLogin() {
    //   if (busy) return;
    //   setErr(null);
    //   setBusy(true);
    //   try {
    //     await signIn(email.trim(), password);
    //     goComplete(name.trim());
    //   } catch (e: any) {
    //     setErr(e?.message ?? "Login failed");
    //   } finally {
    //     setBusy(false);
    //   }
    // }
    async function handleLogin() {
        if (busy) return;
        setErr(null);
        setBusy(true);
        try {
            await signIn(email.trim(), password);
            //  existing user → go straight to home (or ?next=… if provided)
            await new Promise(resolve => setTimeout(resolve, 300));
            console.log("🚀 ~ handleLogin ~ nextParam:", nextParam)
            router.replace(nextParam ?? "/home");
        } catch (e: any) {
            setErr(e?.message ?? "Login failed");
        } finally {
            setBusy(false);
        }
    }

    async function handleSignup() {
        if (busy) return;
        setErr(null);
        setBusy(true);
        try {
            // 1) Create Firebase user
            await signUp(email.trim(), password);

            // 2) Apply displayName in Firebase profile
            const auth = getAuth();
            const clean = name.trim();
            if (auth.currentUser && clean) {
                try {
                    await updateProfile(auth.currentUser, { displayName: clean });
                } catch {}
            }

            // 3) Backend signup (idempotent) with guaranteed token
            await afterAuthCreatedAccount(clean || undefined);

            // 4) Go to the new "You're All Set" page (carry name + optional next)
            goComplete(clean);
        } catch (e: any) {
            setErr(e?.message ?? "Sign-up failed");
        } finally {
            setBusy(false);
        }
    }

    async function handleGuest() {
        if (busy) return;
        setErr(null);
        setBusy(true);
        try {
            await signInAnonymously();
            router.replace("/home");
        } catch (e: any) {
            setErr(e?.message ?? "Guest sign-in failed");
        } finally {
            setBusy(false);
        }
    }

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView behavior={Platform.select({ ios: "padding", android: undefined })} style={{ flex: 1, width: "100%" }}>
                <View style={styles.card}>
                    <View style={styles.iconCircle}>
                        <Text style={{ fontSize: 26 }}>💙</Text>
                    </View>

                    <Text style={styles.title}>{name?.trim() ? `Welcome, ${name.trim()}!` : "Welcome to LiveWell!"}</Text>
                    <Text style={styles.subtitle}>Create an account to save your progress and sync across devices</Text>

                    {/* Tabs */}
                    {/* <View style={styles.tabs}>
            <Pressable style={[styles.tab, tab === "login" && styles.tabOn]} onPress={() => setTab("login")}>
              <Text style={[styles.tabTxt, tab === "login" && styles.tabTxtOn]}>Login</Text>
            </Pressable>
            <Pressable style={[styles.tab, tab === "signup" && styles.tabOn]} onPress={() => setTab("signup")}>
              <Text style={[styles.tabTxt, tab === "signup" && styles.tabTxtOn]}>Sign Up</Text>
            </Pressable>
          </View> */}

                    {/* Name */}
                    {/* <View style={{ width: "100%", gap: 6 }}>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Layra"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View> */}

                    {/* Tabs */}
                    <View style={styles.tabs}>
                        <Pressable style={[styles.tab, tab === "login" && styles.tabOn]} onPress={() => setTab("login")}>
                            <Text style={[styles.tabTxt, tab === "login" && styles.tabTxtOn]}>Login</Text>
                        </Pressable>
                        <Pressable style={[styles.tab, tab === "signup" && styles.tabOn]} onPress={() => setTab("signup")}>
                            <Text style={[styles.tabTxt, tab === "signup" && styles.tabTxtOn]}>Sign Up</Text>
                        </Pressable>
                    </View>

                    {/* Name — show only in Sign Up */}
                    {tab === "signup" && (
                        <View style={{ width: "100%", gap: 6 }}>
                            <Text style={styles.label}>Your name</Text>
                            <TextInput
                                value={name}
                                onChangeText={setName}
                                placeholder="e.g., Layra"
                                placeholderTextColor="#9CA3AF"
                                style={styles.input}
                            />
                        </View>
                    )}

                    {/* Email */}
                    <View style={{ width: "100%", gap: 6, marginTop: 10 }}>
                        <Text style={styles.label}>Email Address</Text>
                        <TextInput
                            autoCapitalize="none"
                            keyboardType="email-address"
                            placeholder="your@email.com"
                            placeholderTextColor="#9CA3AF"
                            value={email}
                            onChangeText={setEmail}
                            style={styles.input}
                        />
                    </View>

                    {/* Password */}
                    <View style={{ width: "100%", gap: 6 }}>
                        <Text style={styles.label}>Password</Text>
                        <TextInput
                            placeholder="••••••••"
                            placeholderTextColor="#9CA3AF"
                            secureTextEntry
                            value={password}
                            onChangeText={setPassword}
                            style={styles.input}
                        />
                    </View>

                    {err ? (
                        <View style={styles.errorBox}>
                            <Text style={styles.errorTxt}>{err}</Text>
                        </View>
                    ) : null}

                    <Pressable
                        style={[styles.primaryBtn, busy && { opacity: 0.7 }]}
                        onPress={tab === "login" ? handleLogin : handleSignup}
                        disabled={busy}
                    >
                        {busy ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.primaryTxt}>{tab === "login" ? "Login" : "Create account"}</Text>
                        )}
                    </Pressable>

                    {/* <Text style={styles.sepLine}>or</Text> */}

                    {/* <Pressable style={styles.ghostBtn} onPress={handleGuest} disabled={busy}>
            <Text style={styles.ghostTxt}>Continue as Guest</Text>
          </Pressable> */}

                    {/* <Text style={styles.footerHint}>You can create an account later from your profile</Text> */}
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

/* ---------- styles (unchanged) ---------- */
const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: "#F8FAFF",
        alignItems: "center",
        justifyContent: "center",
        padding: 16
    },
    card: {
        width: "100%",
        maxWidth: 480,
        backgroundColor: "#FFFFFF",
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 18,
        gap: 12,
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
        alignSelf: "center"
    },
    iconCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: "#EEF2FF",
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center",
        marginTop: 6
    },
    title: { fontSize: 22, fontWeight: "600", color: colors.text, textAlign: "center", marginTop: 6 },
    subtitle: { fontSize: 14, color: colors.subtext, textAlign: "center" },
    tabs: { marginTop: 6, flexDirection: "row", backgroundColor: "#F3F4F6", borderRadius: radius.md, padding: 4 },
    tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: radius.md },
    tabOn: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E5E7EB" },
    tabTxt: { color: colors.text, fontSize: 15, fontWeight: "500" },
    tabTxtOn: { color: colors.text },
    label: { fontSize: 13, color: colors.text, fontWeight: "500" },
    input: {
        borderWidth: 1,
        borderColor: "#D1D5DB",
        backgroundColor: "#FAFAFA",
        borderRadius: radius.md,
        paddingVertical: 12,
        paddingHorizontal: 14,
        fontSize: 16,
        color: colors.text
    },
    primaryBtn: {
        backgroundColor: colors.indigo,
        borderRadius: radius.md,
        paddingVertical: 14,
        alignItems: "center",
        marginTop: 10
    },
    primaryTxt: { color: "#fff", fontSize: 16, fontWeight: "600" },
    sepLine: { textAlign: "center", color: "#9CA3AF", marginVertical: 6 },
    ghostBtn: {
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#FFFFFF",
        borderRadius: radius.md,
        paddingVertical: 12,
        alignItems: "center"
    },
    ghostTxt: { color: colors.text, fontSize: 16, fontWeight: "600" },
    footerHint: {
        textAlign: "center",
        color: colors.subtext,
        marginTop: 8,
        fontSize: 12
    },
    errorBox: {
        width: "100%",
        backgroundColor: "#FEF2F2",
        borderColor: "#FECACA",
        borderWidth: 1,
        borderRadius: radius.md,
        padding: 10
    },
    errorTxt: { color: "#991B1B", fontSize: 13 }
});
