
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

const getFirebaseConfig = () => {
  // 1. Try Environment Variables (Safely)
  try {
    if (typeof process !== 'undefined' && process.env) {
      const envConfig = {
        apiKey: process.env.FIREBASE_API_KEY,
        authDomain: process.env.FIREBASE_AUTH_DOMAIN,
        projectId: process.env.FIREBASE_PROJECT_ID,
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
        messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
        appId: process.env.FIREBASE_APP_ID
      };

      // Check if at least apiKey is present and not a placeholder
      if (envConfig.apiKey && envConfig.apiKey !== "YOUR_API_KEY" && envConfig.apiKey !== "undefined") {
        return envConfig;
      }
    }
  } catch (e) {
    console.warn("Environment variables not accessible");
  }

  // 2. Try Local Storage (User entered via Settings)
  try {
    const localConfigStr = localStorage.getItem('betscout_firebase_config');
    if (localConfigStr) {
      return JSON.parse(localConfigStr);
    }
  } catch (e) {
    console.warn("Failed to parse local firebase config");
  }

  return null;
};

const config = getFirebaseConfig();

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;

if (config) {
  try {
    // Prevent double initialization in some hot-reload environments
    app = getApps().length === 0 ? initializeApp(config) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    console.log("Firebase initialized successfully");
  } catch (error) {
    console.error("Firebase initialization error:", error);
  }
} else {
  console.warn("Firebase configuration missing. App running in offline/local mode.");
}

export { auth, db };
