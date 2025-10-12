// screens/FriendRequestsScreen.js

import { MaterialIcons } from '@expo/vector-icons';
import { arrayRemove, arrayUnion, doc, getDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';

// --- Reusable UI Components (defined outside) ---
const PrimaryButton = ({ title, onPress, icon }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.btn, styles.btnPrimary, pressed && styles.btnPressed]}
      android_ripple={{ color: 'rgba(0,0,0,0.08)' }}
    >
      {icon && <MaterialIcons name={icon} size={18} color="#FFFFFF" style={{ marginRight: 8 }} />}
      <Text style={styles.btnTextPrimary}>{title}</Text>
    </Pressable>
);

const IconButton = ({ onPress, icon }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}
      android_ripple={{ color: 'rgba(0,0,0,0.06)', borderless: true }}
    >
      <MaterialIcons name={icon} size={24} color={COLORS.text} />
    </Pressable>
);

const Card = ({ children, style }) => <View style={[styles.card, style]}>{children}</View>;

const FriendRequestsScreen = ({ navigation }) => {
  const [friendRequests, setFriendRequests] = useState([]);
  const currentUser = auth.currentUser;

  // Logic remains the same
  useEffect(() => {
    if (!currentUser) return;
    const fetchUsersFromUIDs = async (uids) => {
      if (!uids || uids.length === 0) return [];
      const users = [];
      for (const uid of uids) {
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
          users.push({ id: userDoc.id, ...userDoc.data() });
        }
      }
      return users;
    };
    const unsub = onSnapshot(doc(db, 'users', currentUser.uid), async (docSnapshot) => {
      const userData = docSnapshot.data();
      if (userData) {
        const requestUIDs = userData.friendRequests || [];
        setFriendRequests(await fetchUsersFromUIDs(requestUIDs));
      }
    });
    return () => unsub();
  }, [currentUser]);

  const handleAcceptRequest = async (requesterId) => {
    const currentUserRef = doc(db, 'users', currentUser.uid);
    const requesterRef = doc(db, 'users', requesterId);
    try {
      await updateDoc(currentUserRef, {
        friends: arrayUnion(requesterId),
        friendRequests: arrayRemove(requesterId),
      });
      await updateDoc(requesterRef, { friends: arrayUnion(currentUser.uid) });
      Alert.alert('Success', 'Friend request accepted!');
    } catch (error) {
      Alert.alert('Error', 'Could not accept friend request.');
    }
  };

  const renderRequestItem = ({ item }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(item.name || 'U')[0]?.toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.itemTitle}>{item.name || item.email}</Text>
          <Text style={styles.itemSub}>Wants to connect</Text>
        </View>
      </View>
      <PrimaryButton title="Accept" icon="check" onPress={() => handleAcceptRequest(item.id)} />
    </Card>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <IconButton icon="arrow-back" onPress={() => navigation.goBack()} />
            <Text style={styles.headerTitle}>Friend Requests</Text>
          </View>
          <FlatList
            data={friendRequests}
            keyExtractor={(item) => item.id}
            renderItem={renderRequestItem}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <MaterialIcons name="inbox" size={24} color="#9CA3AF" />
                <Text style={styles.emptyText}>No new friend requests</Text>
              </View>
            }
            contentContainerStyle={{ paddingTop: 8 }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- STYLES ---
const COLORS = {
  bg: '#F7F7FB', card: '#FFFFFF', text: '#111827', subtext: '#6B7280',
  border: '#E5E7EB', primary: '#3B82F6', primaryText: '#FFFFFF',
};
const RADIUS = 16;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 16, gap: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  card: {
    backgroundColor: COLORS.card, borderRadius: RADIUS, padding: 14, borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  itemCard: {
    padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  itemSub: { fontSize: 12, color: COLORS.subtext, marginTop: 2 },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.border, alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { color: COLORS.subtext, fontSize: 14 },
  btn: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: 10,
  },
  btnPrimary: { backgroundColor: COLORS.primary },
  btnPressed: { transform: [{ scale: 0.98 }] },
  btnTextPrimary: { color: COLORS.primaryText, fontWeight: '700' },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth, borderColor: COLORS.border, backgroundColor: 'transparent',
  },
});

export default FriendRequestsScreen;