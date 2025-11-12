
// import Constants from "expo-constants";
// import { FirebaseApp, getApps, initializeApp } from "firebase/app";
// import {
//   type Auth,
//   browserLocalPersistence,
//   getAuth,
//   initializeAuth,
//   setPersistence,
// } from "firebase/auth";
// // import { getReactNativePersistence } from "firebase/auth/react-native"; 
// import { Platform } from "react-native";

// const cfg = (Constants?.expoConfig?.extra as any)?.firebase;
// if (!cfg?.apiKey) {
//   console.warn("Firebase config missing in app.config.ts -> extra.firebase");
// }

// let app: FirebaseApp;
// if (!getApps().length) {
//   app = initializeApp(cfg);
// } else {
//   app = getApps()[0]!;
// }

// let auth: Auth;

// // Use native persistence on iOS/Android, browser persistence on web.
// if (Platform.OS === "web") {
//   auth = getAuth(app);
//   setPersistence(auth, browserLocalPersistence);
// } else {
//   auth = initializeAuth(app, {
//     // persistence: getReactNativePersistence(AsyncStorage),
//   });
// }

// export { app, auth };


// check on web only for now
import Constants from "expo-constants";
import { Platform } from "react-native";
import { getApp, getApps, initializeApp } from "firebase/app";
// @ts-ignore - experimental API
import { getAuth, initializeAuth, browserLocalPersistence, getReactNativePersistence } from "firebase/auth";
// import AsyncStorage from "@react-native-async-storage/async-storage";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = (Constants?.expoConfig?.extra as any)?.firebase;
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth: any;

if (Platform.OS === "web") {
    // ✅ Web SDK persistence
    auth = getAuth(app);
    (async () => {
        await auth.setPersistence?.(browserLocalPersistence);
    })();
} else {
    // ✅ Native environment (Expo Go)
    // Use initializeAuth() so it doesn't try to use browser APIs
    console.log('Initializing auth for native environment');
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
    });
}
export { app, auth };