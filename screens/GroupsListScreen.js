// screens/GroupsListScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Button, Alert } from 'react-native';
import { db, auth } from '../firebaseConfig';
import {
  doc,
  getDoc,
  getDocs,
  updateDoc,
  onSnapshot,
  collection,
  addDoc,
  arrayUnion,
  arrayRemove,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';

const GroupCard = ({ group, onPress }) => (
  <TouchableOpacity style={styles.groupCard} onPress={() => onPress(group)}>
    <View style={styles.groupInfo}>
      <Text style={styles.groupName}>{group.name}</Text>
      <Text style={styles.groupMembers}>{group.members.length} Members</Text>
    </View>
    <View
      style={[
        styles.activityIndicator,
        { backgroundColor: group.isActive ? 'green' : 'red' },
      ]}
    />
  </TouchableOpacity>
);

const GroupsListScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [groupInvites, setGroupInvites] = useState([]); // 🆕 for invitations
  const currentUser = auth.currentUser;

  // -------------------------------------------------
  // 🧠 Existing logic (do not modify)
  // -------------------------------------------------
  useEffect(() => {
    // Simulated data
    setTimeout(() => {
      setGroups([
        {
          id: '1',
          name: 'Home Circle',
          members: [
            { id: 'm1', name: 'User 1' },
            { id: 'm2', name: 'User 2' },
          ],
          isActive: true,
        },
        {
          id: '2',
          name: 'College Circle',
          members: [{ id: 'm3', name: 'User 3' }],
          isActive: false,
        },
        {
          id: '3',
          name: 'Gaming Squad',
          members: [
            { id: 'm4', name: 'User 4' },
            { id: 'm5', name: 'User 5' },
            { id: 'm6', name: 'User 6' },
          ],
          isActive: true,
        },
      ]);
      setLoading(false);
    }, 1500);

    // Later you can uncomment and use Firestore logic
    // if (!auth.currentUser) return;
    // const q = query(collection(db, 'groups'), where('members', 'array-contains', auth.currentUser.uid));
    // const unsubscribe = onSnapshot(q, (snapshot) => {
    //   const fetchedGroups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    //   setGroups(fetchedGroups);
    //   setLoading(false);
    // });
    // return () => unsubscribe();
  }, []);

  const handleGroupPress = (group) => {
    navigation.navigate('GroupDetail', {
      groupId: group.id,
      groupName: group.name,
      members: group.members,
    });
  };

  const handleJoinNewGroup = () => {
    Alert.alert('Join Group', 'Logic to join a new group will go here.');
  };

  // -------------------------------------------------
  // 🆕 New: Group Invitations logic (parallel to friendRequests)
  // -------------------------------------------------
  useEffect(() => {
    if (!currentUser) return;

    const unsub = onSnapshot(doc(db, 'users', currentUser.uid), async (docSnap) => {
      const userData = docSnap.data();
      if (userData?.groupInvites?.length) {
        const invitesData = [];
        for (const gid of userData.groupInvites) {
          const groupDoc = await getDoc(doc(db, 'groups', gid));
          if (groupDoc.exists()) {
            invitesData.push({ id: groupDoc.id, ...groupDoc.data() });
          }
        }
        setGroupInvites(invitesData);
      } else {
        setGroupInvites([]);
      }
    });

    return () => unsub();
  }, [currentUser]);

  const handleAcceptInvite = async (groupId) => {
    try {
      const groupRef = doc(db, 'groups', groupId);
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(groupRef, {
        members: arrayUnion(currentUser.uid),
      });
      await updateDoc(userRef, {
        groupInvites: arrayRemove(groupId),
      });
      Alert.alert('Success', 'You have joined the group!');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not accept group invitation.');
    }
  };

  const handleDeclineInvite = async (groupId) => {
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        groupInvites: arrayRemove(groupId),
      });
      Alert.alert('Declined', 'You declined the invitation.');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not decline group invitation.');
    }
  };

  // -------------------------------------------------
  // 🧱 Render functions for new invites section
  // -------------------------------------------------
  const renderInviteItem = ({ item }) => (
    <View style={styles.inviteCard}>
      <View>
        <Text style={styles.inviteTitle}>{item.name}</Text>
        <Text style={styles.inviteMembers}>
          {item.members?.length || 0} members
        </Text>
      </View>
      <View style={styles.inviteActions}>
        <Button title="Accept" onPress={() => handleAcceptInvite(item.id)} />
        <Button title="Decline" color="red" onPress={() => handleDeclineInvite(item.id)} />
      </View>
    </View>
  );

  // -------------------------------------------------
  // 🖥️ UI
  // -------------------------------------------------
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={{ marginTop: 10 }}>Loading Groups...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button title="Join New Group" onPress={handleJoinNewGroup} />

      {/* 🆕 Group Invitations Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Group Invitations</Text>
        <FlatList
          data={groupInvites}
          keyExtractor={(item) => item.id}
          renderItem={renderInviteItem}
          ListEmptyComponent={<Text style={styles.emptyText}>No new group invitations.</Text>}
        />
      </View>

      {/* Existing Group List Section */}
      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <GroupCard group={item} onPress={handleGroupPress} />
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No groups found. Join one!</Text>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10, backgroundColor: '#f0f2f5' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  section: { marginVertical: 20 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  inviteCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginVertical: 8,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inviteTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  inviteMembers: { color: '#666', fontSize: 14 },
  inviteActions: { flexDirection: 'row', gap: 10 },
  groupCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  groupInfo: { flex: 1 },
  groupName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  groupMembers: { fontSize: 14, color: '#666', marginTop: 4 },
  activityIndicator: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    marginLeft: 10,
  },
  emptyText: { textAlign: 'center', marginTop: 10, color: '#777' },
});

export default GroupsListScreen;