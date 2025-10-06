import 'react-native-gesture-handler';
import React, { useState, useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, getDoc } from 'firebase/firestore'; // Import getDoc
import { auth, db } from './firebaseConfig';
import { registerForPushNotificationsAsync } from './services/pushNotifications'; // Import our function

import BottomTabNavigator from './navigation/BottomTabNavigator';
import LoginScreen from './screens/LoginScreen';
import SignUpScreen from './screens/SignUpScreen';
import CreateProfileScreen from './screens/CreateProfileScreen';

const Stack = createNativeStackNavigator();

const AuthStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }}/>
    <Stack.Screen name="SignUp" component={SignUpScreen} options={{ title: 'Register' }}/>
  </Stack.Navigator>
);

export default function App() {
  const [user, setUser] = useState(null);
  const [profileExists, setProfileExists] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setLoading(false);
      }
    });
    return unsubscribeAuth;
  }, []);

  useEffect(() => {
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      const unsubscribeProfile = onSnapshot(userDocRef, async (doc) => { // Make this async
        const userDocExists = doc.exists();
        setProfileExists(userDocExists);

        // --- THIS IS THE FIX ---
        // If the user is logged in and their profile exists, check for a push token.
        if (userDocExists) {
          const userData = doc.data();
          if (!userData.pushToken) {
            // If no push token, get one and save it.
            await registerForPushNotificationsAsync(user);
          }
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
    <NavigationContainer>
      {user ? (
        profileExists ? <BottomTabNavigator /> : <CreateProfileScreen />
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
}