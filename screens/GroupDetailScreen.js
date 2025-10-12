// screens/GroupDetailScreen.js

import { MaterialIcons } from '@expo/vector-icons';
import { doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { db } from '../firebaseConfig';

// --- Reusable UI Components (defined outside) ---
const PrimaryButton = ({ title, onPress, icon, style, disabled }) => (
    <Pressable
      onPress={onPress} disabled={disabled}
      style={({ pressed }) => [styles.btn, styles.btnPrimary, disabled && styles.btnDisabled, pressed && styles.btnPressed, style]}
    >
      {disabled ? <ActivityIndicator color={COLORS.primaryText} /> :
        <>
          {icon && <MaterialIcons name={icon} size={20} color="#FFFFFF" style={{ marginRight: 8 }} />}
          <Text style={styles.btnTextPrimary}>{title}</Text>
        </>
      }
    </Pressable>
);

const OutlineButton = ({ title, onPress, icon, style }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.btn, styles.btnOutline, pressed && styles.btnPressed, style]}
    >
        {icon && <MaterialIcons name={icon} size={20} color={COLORS.text} style={{ marginRight: 8 }} />}
        <Text style={styles.btnTextOutline}>{title}</Text>
    </Pressable>
);

const IconButton = ({ onPress, icon, style }) => (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed, style]}>
      <MaterialIcons name={icon} size={24} color={COLORS.text} />
    </Pressable>
);

const Card = ({ children, style }) => <View style={[styles.card, style]}>{children}</View>;

const GroupDetailScreen = ({ route, navigation }) => {
  const { groupId, groupName } = route.params;
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Logic remains the same
  useEffect(() => {
    const fetchGroupAndMemberDetails = async () => {
      setLoading(true);
      try {
        const groupDocRef = doc(db, 'groups', groupId);
        const groupDocSnap = await getDoc(groupDocRef);
        if (!groupDocSnap.exists()) {
          Alert.alert("Error", "Group not found.");
          navigation.goBack();
          return;
        }
        const memberIds = groupDocSnap.data()?.members || [];
        const memberDetails = await Promise.all(
          memberIds.map(async (uid) => {
            const userDocRef = doc(db, 'users', uid);
            const userDocSnap = await getDoc(userDocRef);
            return userDocSnap.exists() ? { id: userDocSnap.id, ...userDocSnap.data() } : null;
          })
        );
        setMembers(memberDetails.filter(Boolean));
      } catch (error) {
        console.error("Error fetching group details: ", error);
        Alert.alert("Error", "Could not load group details.");
      } finally {
        setLoading(false);
      }
    };
    fetchGroupAndMemberDetails();
  }, [groupId]);

  const handleFindSpots = () => Alert.alert('Find Spots', 'This feature is coming soon!');
  const handleSeeTimetable = () => Alert.alert('See Timetable', 'This feature is coming soon!');
  const handleInvite = () => Alert.alert('Invite Member', 'This feature is coming soon!');
  const handleGroupChat = () => navigation.navigate('GroupChat', { groupId, groupName });

  const renderMemberItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.itemLeft}>
        <View style={[styles.avatar, styles.avatarBlue]}>
          <Text style={styles.avatarText}>{(item.name || 'U')[0].toUpperCase()}</Text>
        </View>
        <Text style={styles.itemTitle}>{item.name || item.email}</Text>
      </View>
      <View style={styles.statusContainer}>
        <View style={styles.statusIndicator} />
        <Text style={styles.itemSub}>Available</Text>
      </View>
    </View>
  );

  if (loading) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }

  return (
    // 2. Wrap everything in SafeAreaView
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <IconButton icon="arrow-back" onPress={() => navigation.goBack()} />
            <Text style={styles.headerTitle} numberOfLines={1}>{groupName}</Text>
            <IconButton icon="person-add" onPress={handleInvite} />
          </View>
          
          <Text style={styles.subtitle}>Members ({members.length})</Text>
          <FlatList
            data={members}
            keyExtractor={(item) => item.id}
            renderItem={renderMemberItem}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            ListEmptyComponent={<Text style={styles.emptyText}>No members in this group.</Text>}
          />
          
          <View style={styles.actionsContainer}>
              <OutlineButton title="Find Spots" onPress={handleFindSpots} icon="location-on" style={{flex: 1}}/>
              <OutlineButton title="See Timetable" onPress={handleSeeTimetable} icon="event" style={{flex: 1}}/>
          </View>
          
          <PrimaryButton title="Open Group Chat" onPress={handleGroupChat} icon="chat" />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- Styles ---
const COLORS = {
  bg: '#F7F7FB', card: '#FFFFFF', text: '#111827', subtext: '#6B7280', border: '#E5E7EB',
  primary: '#3B82F6', primaryText: '#FFFFFF', avatarBlue: '#BFDBFE', success: '#10B981',
};
const RADIUS = 16;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg }, // 3. Ensure this style is here
  container: { flex: 1, padding: 16, gap: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headerTitle: { flex: 1, fontSize: 22, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  subtitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginTop: 8 },
  card: {
    backgroundColor: COLORS.card, borderRadius: RADIUS, paddingHorizontal: 14, paddingVertical: 10, borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  itemSub: { fontSize: 12, color: COLORS.subtext },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.avatarBlue, alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  statusContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusIndicator: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.success },
  emptyText: { textAlign: 'center', color: COLORS.subtext, marginTop: 20 },
  actionsContainer: { flexDirection: 'row', gap: 12, marginTop: 'auto' },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, minHeight: 48,
  },
  btnPrimary: { backgroundColor: COLORS.primary },
  btnOutline: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  btnDisabled: { opacity: 0.6 },
  btnPressed: { transform: [{ scale: 0.98 }] },
  btnTextPrimary: { color: COLORS.primaryText, fontWeight: '700', fontSize: 16 },
  btnTextOutline: { color: COLORS.text, fontWeight: '600', fontSize: 14 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});

export default GroupDetailScreen;