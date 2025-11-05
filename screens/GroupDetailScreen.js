import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../firebaseConfig'; // Make sure db is imported
import { doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore'; // Import Firestore helpers

const MemberStatusIndicator = ({ member }) => (
  <View style={styles.memberStatusCard}>
    {/* Now we can display the member's actual name */}
    <Text style={styles.memberName}>{member.name || member.email}</Text>
    <View
      style={[
        styles.statusIndicator,
        { backgroundColor: 'green' }, // Status logic can be added later
      ]}
    />
    <Text style={styles.statusText}>Available</Text>
  </View>
);

const GroupDetailScreen = ({ route, navigation }) => {
  const { groupId, groupName, members: memberIds } = route.params; // Renamed to memberIds for clarity
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const currentUser = auth.currentUser;
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [friendsList, setFriendsList] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  // --- MODIFIED: Fetch full member details from the IDs ---
  useEffect(() => {
    const fetchMemberDetails = async () => {
      setLoading(true);
      const memberDetails = [];
      
      if (memberIds && Array.isArray(memberIds)) {
        for (const uid of memberIds) {
          try {
            const userDocRef = doc(db, 'users', uid);
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
              const userData = userDocSnap.data();
              memberDetails.push({ id: userDocSnap.id, ...userData });
            }
          } catch (error) {
            console.error('Error fetching member:', uid, error);
          }
        }
      }
      
      setMembers(memberDetails);
      setLoading(false);
    };

    if (memberIds && memberIds.length > 0) {
      fetchMemberDetails();
    } else {
      setLoading(false);
    }
  }, [memberIds]);

  // Placeholder functions, can be implemented later
  const handleFindSpots = () => Alert.alert('Find Spots', 'Coming soon!');
  const handleSeeTimetable = () => {
    navigation.navigate('TimetableSync', {
      groupId,
      groupName,
      members: memberIds
    });
  };
  const handleGroupChat = () => {
    navigation.navigate('GroupChat', {
      groupId,
      groupName,
      members: memberIds
    });
  };
  const handleInvite = async () => {
    // Open invite modal and load current user's friends
    setShowInviteModal(true);
    setLoadingFriends(true);
    try {
      if (!currentUser) throw new Error('Not authenticated');
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userSnap = await getDoc(userDocRef);
      const friendUIDs = userSnap.exists() ? userSnap.data().friends || [] : [];

      // Fetch friend details, exclude those already in the group
      const friendDetails = [];
      for (const uid of friendUIDs) {
        try {
          // skip if already a group member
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
    setSelectedFriends(prev => prev.includes(friendId) ? prev.filter(id => id !== friendId) : [...prev, friendId]);
  };

  const sendInvites = async () => {
    if (selectedFriends.length === 0) {
      Alert.alert('No selection', 'Please select one or more friends to invite.');
      return;
    }
    try {
      setLoadingFriends(true);
      // Update each selected user's groupInvites and the group pendingRequests
      const groupRef = doc(db, 'groups', groupId);
      for (const friendId of selectedFriends) {
        const friendRef = doc(db, 'users', friendId);
        await updateDoc(friendRef, { groupInvites: arrayUnion(groupId) });
      }
      // also add pendingRequests on group doc
      await updateDoc(groupRef, { pendingRequests: arrayUnion(...selectedFriends) });

      Alert.alert('Invites sent', 'Group invites have been sent to selected friends.');
      // close modal and reset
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
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{groupName}</Text>
      <TouchableOpacity style={styles.inviteButton} onPress={handleInvite}>
        <Ionicons name="person-add-outline" size={22} color="white" />
        <Text style={styles.inviteButtonText}>Invite Member</Text>
      </TouchableOpacity>
      
      {/* This FlatList will now work correctly */}
      <View style={styles.membersCard}>
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MemberStatusIndicator member={item} />}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No members in this group.</Text>
          }
        />
      </View>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.actionButton} onPress={handleFindSpots}>
          <Text style={styles.actionButtonText}>Find Spots</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleSeeTimetable}>
          <Text style={styles.actionButtonText}>See Timetable</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.chatButton} onPress={handleGroupChat}>
        <Text style={styles.chatButtonText}>Open Group Chat</Text>
      </TouchableOpacity>

      {/* Invite Modal */}
      {showInviteModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Invite Friends</Text>
              <TouchableOpacity onPress={() => { setShowInviteModal(false); setSelectedFriends([]); }}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>

            {loadingFriends ? (
              <View style={{ padding: 20 }}><ActivityIndicator size="large" color="#000" /></View>
            ) : (
              <FlatList
                data={friendsList}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.friendRow, selectedFriends.includes(item.id) && styles.friendRowSelected]}
                    onPress={() => toggleFriendSelection(item.id)}
                  >
                    <View>
                      <Text style={styles.memberName}>{item.name || item.email}</Text>
                      <Text style={styles.memberSubgroup}>{item.subgroup || ''}</Text>
                    </View>
                    <View>
                      {selectedFriends.includes(item.id) ? 
                        <Ionicons name="checkmark-circle" size={22} color="#4CAF50" /> : 
                        <Ionicons name="radio-button-off" size={22} color="#999" />
                      }
                    </View>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No friends available to invite.</Text>}
              />
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: '#e5e7eb' }]} 
                onPress={() => { setShowInviteModal(false); setSelectedFriends([]); }}
              >
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: 'tomato' }]} 
                onPress={sendInvites}
              >
                <Text style={{ color: '#fff' }}>
                  {loadingFriends ? 'Sending...' : `Send (${selectedFriends.length})`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

// Styles (minor adjustments for clarity)
const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#f0f2f5', alignItems: 'center' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#333' },
    membersCard: {
      backgroundColor: 'white',
      borderRadius: 10,
      padding: 15,
      width: '100%',
      maxHeight: '45%',
      elevation: 3,
      marginBottom: 20,
    },
    memberStatusCard: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: '#eee',
    },
    memberName: { flex: 1, fontSize: 16, fontWeight: '500', color: '#555' },
    statusIndicator: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
    statusText: { fontSize: 14, color: '#777' },
    emptyText: { textAlign: 'center', marginTop: 10, color: '#777' },
    inviteButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'tomato',
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 20,
      marginBottom: 15,
    },
    inviteButtonText: {
      color: 'white',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    bottomActions: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      width: '100%',
      marginBottom: 30,
    },
    actionButton: {
      backgroundColor: 'white',
      paddingVertical: 12,
      paddingHorizontal: 25,
      borderRadius: 25,
      elevation: 2,
    },
    actionButtonText: { fontSize: 16, fontWeight: 'bold', color: '#555' },
    chatButton: {
      backgroundColor: 'white',
      paddingVertical: 15,
      paddingHorizontal: 30,
      borderRadius: 30,
      elevation: 4,
    },
    chatButtonText: { fontSize: 18, fontWeight: 'bold', color: 'tomato' },
    modalOverlay: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 16,
    },
    modalCard: {
      width: '100%', maxHeight: '80%', backgroundColor: '#fff', borderRadius: 12, padding: 12,
    },
    modalHeader: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      marginBottom: 8 
    },
    modalTitle: { 
      fontSize: 18, 
      fontWeight: '700' 
    },
    memberSubgroup: { 
      fontSize: 13, 
      color: '#666', 
      marginTop: 2 
    },
    friendRow: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      paddingVertical: 12, 
      borderBottomWidth: 1, 
      borderBottomColor: '#eee' 
    },
    friendRowSelected: { 
      backgroundColor: '#F0F7F4' 
    },
    modalActions: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      marginTop: 12 
    },
});

export default GroupDetailScreen;