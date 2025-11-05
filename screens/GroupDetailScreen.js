// screens/GroupDetailScreen.js

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';
import { doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';

// --- Member Item Component ---
const MemberCard = ({ member }) => (
  <View style={styles.memberCard}>
    <View style={styles.memberLeft}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {(member.name || member.email || '?')[0].toUpperCase()}
        </Text>
      </View>
      <View>
        <Text style={styles.memberName}>{member.name || 'Unnamed User'}</Text>
        <Text style={styles.memberEmail}>{member.email}</Text>
      </View>
    </View>
    <View style={styles.statusBadge}>
      <View style={styles.statusDot} />
      <Text style={styles.statusText}>Available</Text>
    </View>
  </View>
);

const GroupDetailScreen = ({ route, navigation }) => {
  const { groupId, groupName, members: memberIds } = route.params;
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const currentUser = auth.currentUser;
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [friendsList, setFriendsList] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  // --- Fetch full member details ---
  useEffect(() => {
    const fetchMembers = async () => {
      setLoading(true);
      const details = [];

      if (memberIds?.length > 0) {
        for (const uid of memberIds) {
          try {
            const userDoc = await getDoc(doc(db, 'users', uid));
            if (userDoc.exists()) details.push({ id: userDoc.id, ...userDoc.data() });
          } catch (err) {
            console.error('Error fetching member:', uid, err);
          }
        }
      }

      setMembers(details);
      setLoading(false);
    };

    fetchMembers();
  }, [memberIds]);

  // --- Actions ---
  const handleFindSpots = () => Alert.alert('Find Spots', 'Coming soon!');
  const handleSeeTimetable = () =>
    navigation.navigate('TimetableSync', { groupId, groupName, members: memberIds });
  const handleGroupChat = () => navigation.navigate('GroupChat', { groupId, groupName, members: memberIds });

  const handleInvite = async () => {
    setShowInviteModal(true);
    setLoadingFriends(true);
    try {
      if (!currentUser) throw new Error('Not authenticated');
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userSnap = await getDoc(userDocRef);
      const friendUIDs = userSnap.exists() ? userSnap.data().friends || [] : [];

      const friendDetails = [];
      for (const uid of friendUIDs) {
        try {
          if (memberIds && memberIds.includes(uid)) continue;
          const fRef = doc(db, 'users', uid);
          const fSnap = await getDoc(fRef);
          if (fSnap.exists()) {
            friendDetails.push({ id: fSnap.id, ...fSnap.data() });
          }
        } catch (e) {
          console.error('Error fetching friend', uid, e);
        }
      }
      setFriendsList(friendDetails);
    } catch (error) {
      console.error('Error loading friends for invite:', error);
      Alert.alert('Error', 'Could not load friends list.');
      setShowInviteModal(false);
    } finally {
      setLoadingFriends(false);
    }
  };

  const toggleFriendSelection = (friendId) => {
    setSelectedFriends((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  };

  const sendInvites = async () => {
    if (selectedFriends.length === 0) {
      Alert.alert('No selection', 'Please select one or more friends to invite.');
      return;
    }
    try {
      setLoadingFriends(true);
      const groupRef = doc(db, 'groups', groupId);
      for (const friendId of selectedFriends) {
        const friendRef = doc(db, 'users', friendId);
        await updateDoc(friendRef, { groupInvites: arrayUnion(groupId) });
      }
      await updateDoc(groupRef, { pendingRequests: arrayUnion(...selectedFriends) });

      Alert.alert('Invites sent', 'Group invites have been sent.');
      setShowInviteModal(false);
      setSelectedFriends([]);
      setFriendsList([]);
    } catch (error) {
      console.error('Error sending invites:', error);
      Alert.alert('Error', 'Failed to send invites.');
    } finally {
      setLoadingFriends(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
          </Pressable>
          <View>
            <Text style={styles.headerSubtitle}>Group</Text>
            <Text style={styles.headerTitle}>{groupName}</Text>
          </View>
        </View>

        {/* Invite Button */}
        <TouchableOpacity style={styles.inviteButton} onPress={handleInvite}>
          <MaterialIcons name="person-add-alt" size={20} color="#fff" />
          <Text style={styles.inviteButtonText}>Invite Member</Text>
        </TouchableOpacity>

        {/* Members List */}
        <View style={styles.membersCard}>
          <Text style={styles.sectionTitle}>Members</Text>
          <FlatList
            data={members}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <MemberCard member={item} />}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No members in this group yet.</Text>
            }
            contentContainerStyle={{ paddingVertical: 6 }}
          />
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.actionButton} onPress={handleFindSpots}>
            <MaterialIcons name="place" size={18} color={COLORS.primaryText} />
            <Text style={styles.actionButtonText}>Find Spots</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={handleSeeTimetable}>
            <MaterialIcons name="schedule" size={18} color={COLORS.primaryText} />
            <Text style={styles.actionButtonText}>See Timetable</Text>
          </TouchableOpacity>
        </View>

        {/* Chat Button */}
        <TouchableOpacity style={styles.chatButton} onPress={handleGroupChat}>
          <MaterialIcons name="chat-bubble-outline" size={20} color={COLORS.primary} />
          <Text style={styles.chatButtonText}>Open Group Chat</Text>
        </TouchableOpacity>
      </View>

      {/* Invite Modal */}
      {showInviteModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Invite Friends</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowInviteModal(false);
                  setSelectedFriends([]);
                }}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>

            {loadingFriends ? (
              <View style={{ padding: 20 }}>
                <ActivityIndicator size="large" color="#000" />
              </View>
            ) : (
              <FlatList
                data={friendsList}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.friendRow,
                      selectedFriends.includes(item.id) && styles.friendRowSelected,
                    ]}
                    onPress={() => toggleFriendSelection(item.id)}>
                    <View>
                      <Text style={styles.memberName}>{item.name || item.email}</Text>
                      <Text style={styles.memberSubgroup}>{item.subgroup || ''}</Text>
                    </View>
                    <View>
                      {selectedFriends.includes(item.id) ? (
                        <Ionicons name="checkmark-circle" size={22} color="#4CAF50" />
                      ) : (
                        <Ionicons name="radio-button-off" size={22} color="#999" />
                      )}
                    </View>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>No friends available to invite.</Text>
                }
              />
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#e5e7eb' }]}
                onPress={() => {
                  setShowInviteModal(false);
                  setSelectedFriends([]);
                }}>
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: 'tomato' }]}
                onPress={sendInvites}>
                <Text style={{ color: '#fff' }}>
                  {loadingFriends ? 'Sending...' : `Send (${selectedFriends.length})`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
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
  primaryText: '#FFFFFF',
  avatarBlue: '#BFDBFE',
};

const RADIUS = 16;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 16, gap: 16 },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerSubtitle: { fontSize: 14, color: COLORS.subtext },
  headerTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },

  inviteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignSelf: 'flex-start',
    gap: 8,
  },
  inviteButtonText: {
    color: COLORS.primaryText,
    fontSize: 15,
    fontWeight: '600',
  },

  membersCard: {
    flex: 1,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    padding: 10,
    borderRadius: 10,
  },
  memberLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.avatarBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  memberName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  memberEmail: { fontSize: 12, color: COLORS.subtext },

  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: 'green' },
  statusText: { fontSize: 13, color: 'green', fontWeight: '500' },

  emptyText: { textAlign: 'center', color: COLORS.subtext, paddingVertical: 10 },

  bottomActions: { flexDirection: 'row', justifyContent: 'space-between' },
  actionButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 4,
  },
  actionButtonText: { color: COLORS.primaryText, fontWeight: '600', fontSize: 15 },

  chatButton: {
    marginTop: 8,
    backgroundColor: COLORS.card,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  chatButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },

  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxHeight: '80%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  friendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  friendRowSelected: { backgroundColor: '#F0F7F4' },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
});

export default GroupDetailScreen;
