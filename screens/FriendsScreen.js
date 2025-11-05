// screens/FriendsScreen.js

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Alert,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { addDoc, collection, doc, getDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

// --- Main Screen ---
const FriendsScreen = ({ navigation }) => {
  const [friends, setFriends] = useState([]);
  const currentUser = auth.currentUser;

  // --- Fetch user friends ---
  useEffect(() => {
    if (!currentUser) return;

    const fetchUsersFromUIDs = async (uids) => {
      if (!uids || uids.length === 0) return [];
      const users = [];
      for (const uid of uids) {
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) users.push({ id: userDoc.id, ...userDoc.data() });
      }
      return users;
    };

    const unsub = onSnapshot(doc(db, 'users', currentUser.uid), async (docSnap) => {
      const userData = docSnap.data();
      if (userData) {
        const friendUIDs = userData.friends || [];
        setFriends(await fetchUsersFromUIDs(friendUIDs));
      }
    });

    return () => unsub();
  }, [currentUser]);

  // --- Actions ---
  const handlePing = async (friendId) => {
    try {
      await addDoc(collection(db, 'pings'), {
        from: currentUser.uid,
        to: friendId,
        timestamp: serverTimestamp(),
      });
      Alert.alert('Ping sent!', 'Your friend has been notified.');
    } catch (err) {
      Alert.alert('Error', 'Could not send ping.');
    }
  };

  // --- Components ---
  const IconButton = ({ icon, onPress }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }]}
    >
      <MaterialIcons name={icon} size={22} color={COLORS.text} />
    </Pressable>
  );

  const FriendCard = ({ friend }) => (
    <View style={styles.friendCard}>
      <View style={styles.friendLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(friend.name || friend.email || '?')[0].toUpperCase()}
          </Text>
        </View>
        <View>
          <Text style={styles.friendName}>{friend.name || 'Unnamed User'}</Text>
          <Text style={styles.friendEmail}>{friend.email}</Text>
        </View>
      </View>
      <Pressable
        onPress={() => handlePing(friend.id)}
        style={({ pressed }) => [styles.pingButton, pressed && { opacity: 0.8 }]}
      >
        <MaterialIcons name="near-me" size={18} color={COLORS.primaryText} />
        <Text style={styles.pingButtonText}>Ping</Text>
      </Pressable>
    </View>
  );

  // --- UI ---
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Friends</Text>
            <View style={styles.headerActions}>
              <IconButton
                icon="favorite-border"
                onPress={() => navigation.navigate('FriendRequests')}
              />
              <IconButton icon="person-add-alt" onPress={() => navigation.navigate('AddFriend')} />
            </View>
          </View>

          {/* Friend List */}
          <View style={styles.listContainer}>
            <FlatList
              data={friends}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <FriendCard friend={item} />}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <MaterialIcons name="person-outline" size={28} color={COLORS.subtext} />
                  <Text style={styles.emptyText}>Add friends to see them here</Text>
                </View>
              }
              contentContainerStyle={{ paddingVertical: 8 }}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- Styles ---
const COLORS = {
  bg: '#F7F7FB',
  card: '#FFFFFF',
  text: '#111827',
  subtext: '#6B7280',
  border: '#E5E7EB',
  primary: '#3B82F6',
  primaryText: '#FFFFFF',
  avatarBlue: '#BFDBFE',
};
const RADIUS = 16;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 16, gap: 16 },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  headerActions: { flexDirection: 'row', gap: 10 },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },

  // Friend List
  listContainer: { flex: 1 },
  friendCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  friendLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.avatarBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  friendName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  friendEmail: { fontSize: 12, color: COLORS.subtext },

  // Ping Button
  pingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  pingButtonText: { color: COLORS.primaryText, fontSize: 14, fontWeight: '600' },

  // Empty State
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  emptyText: { color: COLORS.subtext, fontSize: 14, textAlign: 'center' },
});

export default FriendsScreen;
