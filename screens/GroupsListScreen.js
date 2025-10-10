// screens/GroupsListScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Button, Alert } from 'react-native';
import { db, auth } from '../firebaseConfig';
import {
  doc,
  updateDoc,
  onSnapshot,
  collection,
  arrayUnion,
  arrayRemove,
  query,
  where,
} from 'firebase/firestore';

// GroupCard component remains the same
const GroupCard = ({ group, onPress }) => (
  <TouchableOpacity style={styles.groupCard} onPress={() => onPress(group)}>
    <View style={styles.groupInfo}>
      <Text style={styles.groupName}>{group.name}</Text>
      <Text style={styles.groupMembers}>{group.members.length} Members</Text>
    </View>
    <View style={[styles.activityIndicator, { backgroundColor: 'green' }]} />
  </TouchableOpacity>
);

const GroupsListScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [groupInvites, setGroupInvites] = useState([]);
  const [inviteIds, setInviteIds] = useState([]);
  const currentUser = auth.currentUser;

  // This useEffect for fetching the user's groups is correct and remains the same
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

  // Step 1: Get the list of invite IDs from the user's document
  useEffect(() => {
    if (!currentUser) return;
    const userDocRef = doc(db, 'users', currentUser.uid);
    const unsub = onSnapshot(userDocRef, (doc) => {
      const rawInvites = doc.data()?.groupInvites || [];
      // --- THIS IS THE FIX ---
      // Filter out any empty strings or other invalid entries before setting state
      const cleanInvites = rawInvites.filter(id => id); 
      setInviteIds(cleanInvites);
    });
    return () => unsub();
  }, [currentUser]);

  // Step 2: Use the list of IDs to fetch the actual group documents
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

  // All other functions and the return statement remain the same
  const handleGroupPress = (group) => {
    navigation.navigate('GroupDetail', {
      groupId: group.id,
      groupName: group.name,
      members: group.members,
    });
  };

  const handleCreateNewGroup = () => {
    navigation.navigate('CreateGroup');
  };

  const handleAcceptInvite = async (groupId) => {
    try {
      const groupRef = doc(db, 'groups', groupId);
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(groupRef, {
        members: arrayUnion(currentUser.uid),
        pendingRequests: arrayRemove(currentUser.uid),
      });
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
      const groupRef = doc(db, 'groups', groupId);
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(groupRef, {
        pendingRequests: arrayRemove(currentUser.uid),
      });
      await updateDoc(userRef, {
        groupInvites: arrayRemove(groupId),
      });
      Alert.alert('Declined', 'You declined the invitation.');
    } catch (err) {
      Alert.alert('Error', 'Could not decline group invitation.');
    }
  };

  const renderInviteItem = ({ item }) => (
    <View style={styles.inviteCard}>
      <View>
        <Text style={styles.inviteTitle}>{item.name}</Text>
        <Text style={styles.inviteMembers}>{item.members?.length || 0} members</Text>
      </View>
      <View style={styles.inviteActions}>
        <Button title="Accept" onPress={() => handleAcceptInvite(item.id)} />
        <Button title="Decline" color="red" onPress={() => handleDeclineInvite(item.id)} />
      </View>
    </View>
  );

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
      <Button title="Create a New Group" onPress={handleCreateNewGroup} />
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Group Invitations</Text>
        <FlatList
          data={groupInvites}
          keyExtractor={(item) => item.id}
          renderItem={renderInviteItem}
          ListEmptyComponent={<Text style={styles.emptyText}>No new group invitations.</Text>}
        />
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Groups</Text>
        <FlatList
          data={groups}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <GroupCard group={item} onPress={handleGroupPress} />
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>You are not a member of any groups.</Text>}
        />
      </View>
    </View>
  );
};

// Styles remain the same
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