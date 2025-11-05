// screens/GroupInvitesScreen.js

import { MaterialIcons } from '@expo/vector-icons';
import { arrayRemove, arrayUnion, collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';

// --- Reusable UI Components ---
const ActionButton = ({ title, onPress, color, icon }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.btn, { backgroundColor: color }, pressed && styles.btnPressed]}
    android_ripple={{ color: 'rgba(0,0,0,0.08)' }}
  >
    <MaterialIcons name={icon} size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
    <Text style={styles.btnText}>{title}</Text>
  </Pressable>
);

const IconButton = ({ onPress, icon }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}>
    <MaterialIcons name={icon} size={24} color={COLORS.text} />
  </Pressable>
);

const GroupInvitesScreen = ({ navigation }) => {
  const [groupInvites, setGroupInvites] = useState([]);
  const [inviteIds, setInviteIds] = useState([]);
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;
    const userDocRef = doc(db, 'users', currentUser.uid);
    const unsub = onSnapshot(userDocRef, (docSnap) => {
      const rawInvites = docSnap.data()?.groupInvites || [];
      const cleanInvites = rawInvites.filter(id => id);
      setInviteIds(cleanInvites);
    });
    return () => unsub();
  }, [currentUser]);

  useEffect(() => {
    if (!inviteIds.length) {
      setGroupInvites([]);
      return;
    }
    const invitesQuery = query(collection(db, 'groups'), where('__name__', 'in', inviteIds));
    const unsub = onSnapshot(invitesQuery, (snapshot) => {
      const invitesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setGroupInvites(invitesData);
    });
    return () => unsub();
  }, [inviteIds]);

  const handleAcceptInvite = async (groupId) => {
    try {
      const groupRef = doc(db, 'groups', groupId);
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(groupRef, { members: arrayUnion(currentUser.uid) });
      await updateDoc(userRef, {
        groups: arrayUnion(groupId),
        groupInvites: arrayRemove(groupId),
      });
      Alert.alert('Success', 'You have joined the group!');
    } catch (err) {
      Alert.alert('Error', 'Could not accept group invitation.');
    }
  };

  const handleDeclineInvite = async (groupId) => {
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, { groupInvites: arrayRemove(groupId) });
      Alert.alert('Declined', 'You declined the invitation.');
    } catch (err) {
      Alert.alert('Error', 'Could not decline group invitation.');
    }
  };

  const renderInviteItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.itemLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(item.name || 'G')[0]?.toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.itemTitle}>{item.name}</Text>
          <Text style={styles.itemSub}>{item.members?.length || 0} members</Text>
        </View>
      </View>
      <View style={styles.inviteActions}>
        <ActionButton title="Accept" icon="check" color={COLORS.primary} onPress={() => handleAcceptInvite(item.id)} />
        <ActionButton title="Decline" icon="close" color={COLORS.destructive} onPress={() => handleDeclineInvite(item.id)} />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <IconButton icon="arrow-back" onPress={() => navigation.goBack()} />
              <View>
                <Text style={styles.headerGreeting}>Manage your invitations</Text>
                <Text style={styles.headerTitle}>Group Invites</Text>
              </View>
            </View>
          </View>

          {/* Stats Bar */}
          <View style={styles.statsCard}>
            <MaterialIcons name="mail-outline" size={20} color={COLORS.primary} />
            <Text style={styles.statText}>{groupInvites.length} Pending Invites</Text>
          </View>

          {/* Invite List */}
          <FlatList
            data={groupInvites}
            keyExtractor={(item) => item.id}
            renderItem={renderInviteItem}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <MaterialIcons name="mail-outline" size={48} color={COLORS.subtext} />
                <Text style={styles.emptyTitle}>No Pending Invites</Text>
                <Text style={styles.emptyText}>
                  When someone invites you to a group, it’ll appear here.
                </Text>
                <TouchableOpacity
                  style={styles.emptyButton}
                  onPress={() => navigation.goBack()}
                >
                  <Text style={styles.emptyButtonText}>Go Back</Text>
                </TouchableOpacity>
              </View>
            }
            contentContainerStyle={{ paddingTop: 8, paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
          />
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
  destructive: '#EF4444',
  accent: '#F59E0B',
  primaryText: '#FFFFFF',
  avatarBlue: '#BFDBFE',
};
const RADIUS = 16;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 16, gap: 16 },

  // Header
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerGreeting: { fontSize: 14, color: COLORS.subtext, marginBottom: 2 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: COLORS.text },

  // Stats
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statText: { fontSize: 14, fontWeight: '600', color: COLORS.text },

  // Card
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
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, marginBottom: 12 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  itemSub: { fontSize: 12, color: COLORS.subtext, marginTop: 2 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.avatarBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700', color: COLORS.text },

  inviteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  // Buttons
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  btnText: { color: COLORS.primaryText, fontWeight: '600' },
  btnPressed: { transform: [{ scale: 0.97 }] },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },

  // Empty State
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  emptyText: { color: COLORS.subtext, fontSize: 14, textAlign: 'center', marginHorizontal: 30 },
  emptyButton: {
    marginTop: 16,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyButtonText: { color: '#FFF', fontWeight: '600', fontSize: 14 },
});

export default GroupInvitesScreen;
