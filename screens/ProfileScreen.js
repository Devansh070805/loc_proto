// screens/ProfileScreen.js

import { MaterialIcons } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';

const ProfileScreen = () => {
  const [userData, setUserData] = useState(null);
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;
    const userDocRef = doc(db, 'users', currentUser.uid);
    const unsub = onSnapshot(userDocRef, (doc) => {
      if (doc.exists()) {
        setUserData(doc.data());
      }
    });
    return () => unsub();
  }, [currentUser]);

  const handleLogout = () => {
    signOut(auth).catch(error => Alert.alert("Logout Error", error.message));
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.container}>
        <Text style={styles.headerTitle}>Profile</Text>
        
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(userData?.name || currentUser?.email || 'U')[0].toUpperCase()}
            </Text>
          </View>
          <Text style={styles.nameText}>{userData?.name || 'User'}</Text>
          <Text style={styles.emailText}>{currentUser?.email}</Text>
        </View>

        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => [styles.btn, styles.btnDestructive, pressed && styles.btnPressed]}
        >
          <MaterialIcons name="logout" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.btnText}>Logout</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F7FB' },
  container: { flex: 1, padding: 16, gap: 16 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#111827' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, alignItems: 'center',
    borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOpacity: 0.06,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: '#BFDBFE',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#111827' },
  nameText: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  emailText: { fontSize: 14, color: '#6B7280', marginTop: 4 },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 12,
    paddingVertical: 12, minHeight: 48, marginTop: 'auto', // Pushes to bottom
  },
  btnDestructive: { backgroundColor: '#3B82F6' },
  btnPressed: { transform: [{ scale: 0.98 }] },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});

export default ProfileScreen;