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

// --- Reusable UI Components (defined outside) ---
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

  // Logic remains the same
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
      members: group.members || [], // Pass the members array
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
          <Text style={styles.itemSub}>{item.members.length} Members</Text>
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

  return (
    // 2. Wrap everything in SafeAreaView
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Groups</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <IconButton icon="mail-outline" onPress={() => navigation.navigate('GroupInvites')} />
              <IconButton icon="add" onPress={() => navigation.navigate('CreateGroup')} />
            </View>
          </View>

          <FlatList
            data={groups}
            keyExtractor={(item) => item.id}
            renderItem={renderGroupItem}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <MaterialIcons name="group" size={24} color="#9CA3AF" />
                <Text style={styles.emptyText}>You haven't joined any groups yet.</Text>
              </View>
            }
            contentContainerStyle={{ paddingTop: 8, paddingBottom: 8 }}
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
  avatarBlue: '#BFDBFE',
};
const RADIUS = 16;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg }, // 3. Ensure this style is here
  container: { flex: 1, padding: 16, gap: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  card: {
    backgroundColor: COLORS.card, borderRadius: RADIUS, padding: 12, borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 2, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  itemSub: { fontSize: 12, color: COLORS.subtext, marginTop: 2 },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.avatarBlue, alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { color: COLORS.subtext, fontSize: 14 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth, borderColor: COLORS.border, backgroundColor: 'transparent',
  },
  btnPressed: { transform: [{ scale: 0.98 }] },
});

export default GroupsListScreen;