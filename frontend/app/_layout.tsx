


// app/layout.tsx
import { Inter_400Regular, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { Lexend_500Medium, Lexend_700Bold } from "@expo-google-fonts/lexend";
import { Stack, router, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { onAuthStateChanged } from "firebase/auth";
import React, { useEffect, useRef } from "react";
import { Platform, SafeAreaView, StyleSheet, View, LogBox } from "react-native";

import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { ActivityIndicator } from "react-native";
import { api } from "../lib/api";
import { auth } from "../lib/firebase";
import { getWebFcmToken } from "../lib/webPush";
import { AuthProvider, useAuth } from "../providers/AuthProvider";
import { colors } from "../theme";
import { useOnboardingStatus } from "./hooks/useOnboardingStatus";

LogBox.ignoreAllLogs();

// Set notification handler
// Set notification handler
Notifications.setNotificationHandler({
  handleNotification: async (): Promise<Notifications.NotificationBehavior> => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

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

const PUBLIC_ENTRY_ROUTES = [
  "/", "/index", "/login", "/signup",
  "/onboarding", "/onboarding/", "/onboarding/index",
  "/onboarding/setup"
];

const PROFILE_ROUTE = "/onboarding/profile-wizard";
const FRAILTY_ROUTE = "/frailty"; // adjust to your actual frailty path
const HOME_ROUTE = "/home";

// helpers
const is = (a: string, b: string) => a === b;
const within = (path: string, base: string) => path === base || path.startsWith(base);

function Splash() {
  return (
    <View style={{ flex:1, alignItems:"center", justifyContent:"center" }}>
      <ActivityIndicator />
    </View>
  );
}

function RedirectGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { state } = useOnboardingStatus();
  const pathname = usePathname();
  const redirectedRef = useRef(false);

  // compute render state, but DO NOT return yet
  const showSplash = !!user && state === "loading";

  useEffect(() => {
    if (!user) return;                 // unauthenticated → no redirects here
    if (redirectedRef.current) return; // avoid loops
    if (state === "loading") return;   // wait until we know onboarding status

    // 1) Enforce prerequisites first
    if (state === "needsProfile") {
      if (pathname !== PROFILE_ROUTE && !pathname.startsWith("/onboarding")) {
        redirectedRef.current = true;
        router.replace(PROFILE_ROUTE);
      }
      return;
    }

    if (state === "needsFrailty") {
      if (pathname !== FRAILTY_ROUTE && !pathname.startsWith("/onboarding")) {
        redirectedRef.current = true;
        router.replace(FRAILTY_ROUTE);
      }
      return;
    }

    // 2) When ready, only push away from public entry points
    if (state === "ready") {
      const onPublicEntry = PUBLIC_ENTRY_ROUTES.some(
        (p) => pathname === p || pathname.startsWith(p)
      );
      if (onPublicEntry && pathname !== HOME_ROUTE) {
        redirectedRef.current = true;
        router.replace(HOME_ROUTE);
      }
    }
  }, [user, state, pathname]);

  // now it’s safe to return
  if (showSplash) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return <>{children}</>;
}


export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_700Bold, Lexend_700Bold, Lexend_500Medium,
  });
  const postedRef = useRef<string | null>(null);

  // Register for notifications
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;

      try {
        let token: string | null | undefined;

        if (Platform.OS === 'web') {
          token = await getWebFcmToken();
        } else {
          token = await registerForPushNotificationsAsync();
        }

        if (!token) {
          console.log('No token received');
          return;
        }

        if (postedRef.current === token) {
          console.log('Token already registered');
          return;
        }

        await api.post("/notifications/fcm-token/register", { token });
        postedRef.current = token;
        console.log("[FCM] Token registered successfully:", token);
      } catch (err) {
        console.log("[FCM] Register failed:", err);
      }
    });

    return () => unsub();
  }, []);

  // Listen for notifications while app is open
  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
    });

    return () => {
      subscription.remove();
      responseSubscription.remove();
    };
  }, []);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <AuthProvider>
        <RedirectGate>
          <View style={{ flex: 1 }}>
            <Stack screenOptions={{ headerShown: false }} />
          </View>
        </RedirectGate>
      </AuthProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
});