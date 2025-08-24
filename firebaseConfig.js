// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAafWXP7S0E-A4iebeWpEVketHX9wo6-RY",
  authDomain: "wyb-app-71bdd.firebaseapp.com",
  projectId: "wyb-app-71bdd",
  storageBucket: "wyb-app-71bdd.firebasestorage.app",
  messagingSenderId: "679389575619",
  appId: "1:679389575619:web:d253b220a83b8409cda576",
  measurementId: "G-J2N30LGKSD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);

console.log("Firebase config loaded. Auth object is:", auth);