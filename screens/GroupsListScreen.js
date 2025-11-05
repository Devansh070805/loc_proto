// screens/GroupsListScreen.js

import { MaterialIcons } from '@expo/vector-icons';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
const IconButton = ({ onPress, icon }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}
    android_ripple={{ color: 'rgba(0,0,0,0.06)', borderless: true }}
  >
    <MaterialIcons name={icon} size={24} color={COLORS.text} />
  </Pressable>
);

const GroupsListScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, 'groups'), where('members', 'array-contains', currentUser.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedGroups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setGroups(fetchedGroups);
      if (loading) setLoading(false);
    });
    return () => unsubscribe();
  }, [currentUser]);

  const handleGroupPress = (group) => {
    navigation.navigate('GroupDetail', {
      groupId: group.id,
      groupName: group.name,
      members: group.members || [],
    });
  };

  const renderGroupItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => handleGroupPress(item)}>
      <View style={styles.itemLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(item.name || 'G')[0]?.toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.itemTitle}>{item.name}</Text>
          <Text style={styles.itemSub}>{item.members.length} members</Text>
        </View>
      </View>
      <MaterialIcons name="chevron-right" size={24} color={COLORS.subtext} />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // --- Compute Stats ---
  const totalMembers = groups.reduce((sum, g) => sum + (g.members?.length || 0), 0);

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerGreeting}>Welcome back 👋</Text>
              <Text style={styles.headerTitle}>Your Groups</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <IconButton icon="mail-outline" onPress={() => navigation.navigate('GroupInvites')} />
              <IconButton icon="add" onPress={() => navigation.navigate('CreateGroup')} />
            </View>
          </View>

          {/* Stats Bar */}
          <View style={styles.statsCard}>
            <View style={styles.statItem}>
              <MaterialIcons name="group" size={20} color={COLORS.primary} />
              <Text style={styles.statText}>{groups.length} Groups</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <MaterialIcons name="people" size={20} color={COLORS.accent} />
              <Text style={styles.statText}>{totalMembers} Members</Text>
            </View>
          </View>

          {/* Group List */}
          <FlatList
            data={groups}
            keyExtractor={(item) => item.id}
            renderItem={renderGroupItem}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <MaterialIcons name="group" size={48} color={COLORS.subtext} />
                <Text style={styles.emptyTitle}>No groups yet</Text>
                <Text style={styles.emptyText}>
                  Create or join a group to start collaborating.
                </Text>
                <TouchableOpacity
                  style={styles.emptyButton}
                  onPress={() => navigation.navigate('CreateGroup')}
                >
                  <Text style={styles.emptyButtonText}>Create a Group</Text>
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
  accent: '#F59E0B',
  avatarBlue: '#BFDBFE',
};
const RADIUS = 16;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 16, gap: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },

  // Header
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerGreeting: { fontSize: 14, color: COLORS.subtext, marginBottom: 4 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: COLORS.text },

  // Stats
  statsCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    justifyContent: 'space-around',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statText: { color: COLORS.text, fontWeight: '600', fontSize: 14 },
  statDivider: { width: 1, height: 20, backgroundColor: COLORS.border },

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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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

  iconBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth, borderColor: COLORS.border, backgroundColor: COLORS.card,
  },
  btnPressed: { transform: [{ scale: 0.96 }] },
});

export default GroupsListScreen;
