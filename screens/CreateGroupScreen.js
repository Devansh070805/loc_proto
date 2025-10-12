// screens/CreateGroupScreen.js

import { MaterialIcons } from '@expo/vector-icons';
import { addDoc, arrayUnion, collection, doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';

// --- Reusable UI Components (defined outside) ---
const PrimaryButton = ({ title, onPress, disabled, icon }) => (
    <Pressable
      onPress={onPress} disabled={disabled}
      style={({ pressed }) => [styles.btn, styles.btnPrimary, disabled && styles.btnDisabled, pressed && styles.btnPressed]}
    >
      {disabled ? <ActivityIndicator color={COLORS.primaryText} /> :
        <>
          {icon && <MaterialIcons name={icon} size={18} color="#FFFFFF" style={{ marginRight: 8 }} />}
          <Text style={styles.btnTextPrimary}>{title}</Text>
        </>
      }
    </Pressable>
);

const IconButton = ({ onPress, icon }) => (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}>
      <MaterialIcons name={icon} size={24} color={COLORS.text} />
    </Pressable>
);

const CreateGroupScreen = ({ navigation }) => {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [groupName, setGroupName] = useState('');
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const currentUser = auth.currentUser;

  // All logic (useEffect, handlers) remains the same
  useEffect(() => {
    const fetchFriends = async () => {
      if (!currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      const friendUIDs = userDoc.data()?.friends || [];
      if (friendUIDs.length > 0) {
        const friendsData = await Promise.all(
          friendUIDs.map(async (uid) => {
            const friendDoc = await getDoc(doc(db, 'users', uid));
            return friendDoc.exists() ? { id: friendDoc.id, ...friendDoc.data() } : null;
          })
        );
        setFriends(friendsData.filter(Boolean));
      }
      setLoading(false);
    };
    fetchFriends();
  }, [currentUser]);

  const handleSelectFriend = (friendId) => {
    setSelectedFriends((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId]
    );
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      Alert.alert('Missing Name', 'Please give your group a name.');
      return;
    }
    if (selectedFriends.length === 0) {
      Alert.alert('No Members', 'Please select at least one friend to invite.');
      return;
    }
    setIsCreating(true);
    try {
      const newGroupRef = await addDoc(collection(db, 'groups'), {
        name: groupName, admin: currentUser.uid, createdAt: serverTimestamp(),
        members: [currentUser.uid], pendingRequests: selectedFriends,
      });
      const newGroupId = newGroupRef.id;
      await Promise.all(
        selectedFriends.map((friendId) => {
          const friendRef = doc(db, 'users', friendId);
          return updateDoc(friendRef, { groupInvites: arrayUnion(newGroupId) });
        })
      );
      const creatorRef = doc(db, 'users', currentUser.uid);
      await updateDoc(creatorRef, { groups: arrayUnion(newGroupId) });
      Alert.alert('Success!', 'Group created and invites have been sent.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Could not create the group. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const renderFriendItem = ({ item }) => {
    const isSelected = selectedFriends.includes(item.id);
    return (
      <TouchableOpacity
        style={[styles.card, styles.friendCard, isSelected && styles.friendCardSelected]}
        onPress={() => handleSelectFriend(item.id)}
      >
        <View style={styles.itemLeft}>
          <View style={[styles.avatar, isSelected && styles.avatarSelected]}>
            <Text style={[styles.avatarText, isSelected && { color: COLORS.primary }]}>{(item.name || 'F')[0].toUpperCase()}</Text>
          </View>
          <Text style={styles.itemTitle}>{item.name || item.email}</Text>
        </View>
        <MaterialIcons
          name={isSelected ? 'check-box' : 'check-box-outline-blank'}
          size={24} color={isSelected ? COLORS.primary : COLORS.border}
        />
      </TouchableOpacity>
    );
  };

  if (loading) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }

  return (
    // 2. Wrap everything in SafeAreaView
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <IconButton icon="arrow-back" onPress={() => navigation.goBack()} />
            <Text style={styles.headerTitle}>Create Group</Text>
          </View>

          <View style={styles.card}>
            <TextInput
              style={styles.input}
              placeholder="Group Name" placeholderTextColor={COLORS.subtext}
              value={groupName} onChangeText={setGroupName}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.subtitle}>Select Friends to Invite</Text>
            <FlatList
              data={friends}
              renderItem={renderFriendItem}
              keyExtractor={(item) => item.id}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
              ListEmptyComponent={<Text style={styles.emptyText}>You have no friends to invite.</Text>}
            />
          </View>
          <PrimaryButton
            title={isCreating ? 'Creating...' : `Create Group (${selectedFriends.length} invited)`}
            onPress={handleCreateGroup} disabled={isCreating}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- Styles ---
const COLORS = {
  bg: '#F7F7FB', card: '#FFFFFF', text: '#111827', subtext: '#6B7280', border: '#E5E7EB',
  primary: '#3B82F6', primaryText: '#FFFFFF', avatarBlue: '#BFDBFE',
};
const RADIUS = 16;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg }, // 3. Ensure this style is here
  container: { flex: 1, padding: 16, gap: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  card: {
    backgroundColor: COLORS.card, borderRadius: RADIUS, padding: 14, borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  input: { fontSize: 16, color: COLORS.text },
  friendCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  friendCardSelected: { borderColor: COLORS.primary, borderWidth: 1.5, backgroundColor: '#F0F5FF' },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.avatarBlue, alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSelected: { backgroundColor: '#DBEAFE' },
  avatarText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  emptyText: { textAlign: 'center', color: COLORS.subtext, marginTop: 20 },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, minHeight: 48,
  },
  btnPrimary: { backgroundColor: COLORS.primary },
  btnDisabled: { opacity: 0.6 },
  btnPressed: { transform: [{ scale: 0.98 }] },
  btnTextPrimary: { color: COLORS.primaryText, fontWeight: '700', fontSize: 16 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});

export default CreateGroupScreen;