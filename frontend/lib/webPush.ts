// lib/webPush.ts
import Constants from "expo-constants";
import { getMessaging, getToken, isSupported, Messaging, onMessage } from "firebase/messaging";
import { app } from "./firebase";

let messaging: Messaging | null = null;

function cfg() {
  return (Constants?.expoConfig?.extra as any)?.firebase || {};
}

export async function ensureMessaging(): Promise<Messaging | null> {
  if (!(await isSupported())) return null;
  if (!messaging) messaging = getMessaging(app);
  return messaging;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.register("/firebase-messaging-sw.js");
}

/** Get (or create) the browser's FCM token */
export async function getWebFcmToken(): Promise<string | null> {
  try {
    const supported = await isSupported();
    if (!supported) {
      console.warn("[FCM] Messaging not supported in this browser.");
      return null;
    }

    if (!("serviceWorker" in navigator)) {
      console.warn("[FCM] Service workers not available.");
      return null;
    }

    // Register SW first
    const swReg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    if (!swReg) {
      console.warn("[FCM] SW registration failed (null).");
      return null;
    }

    // Permission
    let perm = Notification.permission;
    if (perm === "default") perm = await Notification.requestPermission();
    if (perm !== "granted") {
      console.warn("[FCM] Notifications permission not granted:", perm);
      return null;
    }

    const { vapidKey } = cfg();
    if (!vapidKey) {
      console.log("[FCM] Missing VAPID key in app.config.ts -> extra.firebase.vapidKey");
      return null;
    }

    messaging = messaging ?? getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swReg,
    });

    if (!token) {
      console.warn("[FCM] getToken() returned null.");
      return null;
    }

    return token;
  } catch (e: any) {
    console.log("[FCM] getToken() error:", e?.code, e?.message, e);
    return null;
  }
}

/** Foreground messages (tab is open) */
export async function onForegroundMessage(cb: (payload: any) => void): Promise<() => void> {
  const msg = await ensureMessaging();
  if (!msg) return () => {};
  return onMessage(msg, cb);
}
