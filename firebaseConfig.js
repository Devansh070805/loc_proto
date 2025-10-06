// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { initializeAuth, getReactNativePersistence } from "firebase/auth"; // Corrected import
import { getFirestore } from "firebase/firestore";
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage'; // New import

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAafWXP7S0E-A4iebeWpEVketHX9wo6-RY",
  authDomain: "wyb-app-71bdd.firebaseapp.com",
  projectId: "wyb-app-71bdd",
  storageBucket: "wyb-app-71bdd.firebasestorage.app",
  messagingSenderId: "679389575619",
  appId: "1:679389575619:web:d253b220a83b8409cda576",
  measurementId: "G-J2N30LGKSD"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// 1. FIX: Conditionally initialize Analytics to prevent the DOM error
async function initializeAnalytics() {
  if (await isSupported()) {
    getAnalytics(app);
  } else {
    console.log("Analytics skipped: Environment not supported (React Native).");
  }
}
initializeAnalytics();

// 2. FIX: Initialize Auth with AsyncStorage for persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});

// Initialize Firestore
export const db = getFirestore(app);

console.log("Firebase config loaded. Auth object is:", auth);