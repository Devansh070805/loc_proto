import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-gesture-handler';
// --- FIX 1: IMPORT THE 'User' TYPE HERE ---
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';
//import { registerForPushNotificationsAsync } from '../../services/pushNotifications';

import BottomTabNavigator from '../../navigation/BottomTabNavigator';
import CreateProfileScreen from '../../screens/CreateProfileScreen';
import LoginScreen from '../../screens/LoginScreen';
import SignUpScreen from '../../screens/SignUpScreen';

const Stack = createNativeStackNavigator();

const AuthStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }}/>
    <Stack.Screen name="SignUp" component={SignUpScreen} options={{ headerShown: false }}/>
  </Stack.Navigator>
);

export default function App() {
  // --- FIX 2: EXPLICITLY TYPE THE STATE ---
  const [user, setUser] = useState<User | null>(null); 
  const [profileExists, setProfileExists] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser); // This will no longer cause an error
      if (!currentUser) {
        setLoading(false);
      }
    });
    return unsubscribeAuth;
  }, []);

  useEffect(() => {
    if (user) {
      // This will no longer cause an error because TypeScript knows `user` is a 'User' here
      const userDocRef = doc(db, 'users', user.uid); 
      const unsubscribeProfile = onSnapshot(userDocRef, async (doc) => {
        const userDocExists = doc.exists();
        setProfileExists(userDocExists);

        if (userDocExists) {
          const userData = doc.data();
          // if (!userData.pushToken) {
          //   await registerForPushNotificationsAsync(user);
          // }
        }
        
        setLoading(false);
      });
      return unsubscribeProfile;
    } else {
      setProfileExists(false);
    }
  }, [user]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <>
      {user ? (
        profileExists ? <BottomTabNavigator /> : <CreateProfileScreen />
      ) : (
        <AuthStack />
      )}
    </>
  );
}