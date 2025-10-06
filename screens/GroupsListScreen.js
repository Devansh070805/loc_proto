// screens/GroupsListScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Button } from 'react-native';
// You might use Firebase for fetching actual group data later
// import { db, auth } from '../firebaseConfig';
// import { collection, query, where, onSnapshot } from 'firebase/firestore';

// Placeholder GroupCard component for now
const GroupCard = ({ group, onPress }) => (
  <TouchableOpacity style={styles.groupCard} onPress={() => onPress(group)}>
    <View style={styles.groupInfo}>
      <Text style={styles.groupName}>{group.name}</Text>
      <Text style={styles.groupMembers}>{group.members.length} Members</Text>
    </View>
    {/* Placeholder for activity indicator - green for active, red for inactive */}
    <View style={[styles.activityIndicator, { backgroundColor: group.isActive ? 'green' : 'red' }]} />
  </TouchableOpacity>
);

const GroupsListScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]); // Replace with actual fetched groups

  useEffect(() => {
    // Simulate fetching data
    setTimeout(() => {
      setGroups([
        { id: '1', name: 'Home Circle', members: [{id: 'm1', name: 'User 1'}, {id: 'm2', name: 'User 2'}], isActive: true },
        { id: '2', name: 'College Circle', members: [{id: 'm3', name: 'User 3'}], isActive: false },
        { id: '3', name: 'Gaming Squad', members: [{id: 'm4', name: 'User 4'}, {id: 'm5', name: 'User 5'}, {id: 'm6', name: 'User 6'}], isActive: true },
      ]);
      setLoading(false);
    }, 1500);

    // Later: Add Firebase logic here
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
    navigation.navigate('GroupDetail', { groupId: group.id, groupName: group.name, members: group.members });
  };

  const handleJoinNewGroup = () => {
    // Navigate to a dedicated JoinGroupScreen or open a modal
    Alert.alert("Join Group", "Logic to join a new group will go here.");
    // navigation.navigate('JoinGroup'); // If you add a JoinGroupScreen to GroupsStack
  };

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
      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <GroupCard group={item} onPress={handleGroupPress} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No groups found. Join one!</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: '#f0f2f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
  groupInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  groupMembers: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  activityIndicator: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    marginLeft: 10,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: '#777',
  }
});

export default GroupsListScreen;