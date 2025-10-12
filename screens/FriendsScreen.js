import { MaterialIcons } from '@expo/vector-icons';
import { addDoc, collection, doc, getDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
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

const FriendsScreen = ({ navigation }) => {
  // --- State ---
  const [friends, setFriends] = useState([]);
  const currentUser = auth.currentUser;

  // --- Firebase Functions (now only fetches friends) ---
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
        const friendUIDs = userData.friends || [];
        setFriends(await fetchUsersFromUIDs(friendUIDs));
      }
    });

    return () => unsub();
  }, [currentUser]);

  // --- Handlers ---
  const handlePing = async (friendId) => {
    try {
      await addDoc(collection(db, 'pings'), {
        from: currentUser.uid,
        to: friendId,
        timestamp: serverTimestamp(),
      });
      Alert.alert('Success', 'Ping sent!');
    } catch (error) {
      Alert.alert('Error', 'Could not send ping.');
    }
  };

  // --- Reusable UI Components ---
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

  // --- RENDERERS ---
  const renderFriendItem = ({ item }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemLeft}>
        <View style={[styles.avatar, styles.avatarBlue]}>
          <Text style={[styles.avatarText, { color: '#0B1021' }]}>{(item.name || 'U')[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ justifyContent: 'center' }}>
          <Text style={styles.itemTitle}>{item.name || item.email}</Text>
        </View>
      </View>
      <IconButton icon="near-me" onPress={() => handlePing(item.id)} />
    </Card>
  );

  // --- Main Return ---
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Friends</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <IconButton icon="favorite-border" onPress={() => navigation.navigate('FriendRequests')} />
              <IconButton icon="add" onPress={() => navigation.navigate('AddFriend')} />
            </View>
          </View>

          <View style={{ flex: 1 }}>
            <FlatList
              data={friends}
              keyExtractor={(item) => item.id}
              renderItem={renderFriendItem}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <MaterialIcons name="person-outline" size={24} color="#9CA3AF" />
                  <Text style={styles.emptyText}>Add friends to see them here</Text>
                </View>
              }
              contentContainerStyle={{ paddingTop: 8, paddingBottom: 8 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- STYLES (copied for consistency) ---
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
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 16, gap: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  itemCard: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBlue: { backgroundColor: COLORS.avatarBlue },
  avatarText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: { color: COLORS.subtext, fontSize: 14 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    backgroundColor: 'transparent',
  },
  btnPressed: { transform: [{ scale: 0.98 }] },
});

export default FriendsScreen;