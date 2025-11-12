/* public/firebase-messaging-sw.js */
importScripts('https://www.gstatic.com/firebasejs/10.12.4/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.4/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDYSt9ngsLR-scaDfaDQt1sQg-MD5SMZlQ",
  authDomain: "livewell-a.firebaseapp.com",
  projectId: "livewell-a",
  storageBucket: "livewell-a.firebasestorage.app",
  messagingSenderId: "BKKzlywkkkzowizvuS0nNuX83rNkeyFGYA-6r5reFeF5jes731pHRA2CJ6S1jr_-3g_rCY-EdLQBWY3dsAA6Vho",
  appId: "1:388311359533:web:594dde2385b91ab32318a4",
});

// Background messages
const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || "New message";
  const options = {
    body: payload?.notification?.body,
    icon: "/favicon.ico",
  };
  self.registration.showNotification(title, options);
});
