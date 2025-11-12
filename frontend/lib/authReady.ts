// lib/authReady.ts
import { getAuth, onAuthStateChanged } from "firebase/auth";

let readyPromise: Promise<void> | null = null;

export function authReady(): Promise<void> {
  if (readyPromise) return readyPromise;
  readyPromise = new Promise<void>((resolve) => {
    const auth = getAuth();
    // Fires once when Firebase knows the current user (logged in or null)
    const unsub = onAuthStateChanged(auth, () => {
      unsub();
      resolve();
    });
  });
  return readyPromise;
}
