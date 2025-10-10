// screens/GroupsListScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Button, Alert } from 'react-native';
// NEW: Import Firestore functions
import { db, auth } from '../firebaseConfig';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

const GroupCard = ({ group, onPress }) => (
  <TouchableOpacity style={styles.groupCard} onPress={() => onPress(group)}>
    <View style={styles.groupInfo}>
      <Text style={styles.groupName}>{group.name}</Text>
      <Text style={styles.groupMembers}>{group.members.length} Members</Text>
    </View>
    {/* You can develop your own logic for what makes a group 'active' */}
    <View style={[styles.activityIndicator, { backgroundColor: 'green' }]} />
  </TouchableOpacity>
);

const GroupsListScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);

  // MODIFIED: Fetch groups from Firestore
  useEffect(() => {
    if (!auth.currentUser) {
        // Handle case where user is not logged in, maybe navigate to login screen
        setLoading(false);
        return;
    }

    const q = query(collection(db, 'groups'), where('members', 'array-contains', auth.currentUser.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedGroups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setGroups(fetchedGroups);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching groups: ", error);
        Alert.alert("Error", "Could not fetch your groups.");
        setLoading(false);
    });

    return () => unsubscribe(); // Cleanup listener on unmount
  }, []);

  const handleGroupPress = (group) => {
    // Pass the list of member UIDs to the detail screen
    navigation.navigate('GroupDetail', { groupId: group.id, groupName: group.name, memberIds: group.members });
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
        {/* NEW: Button to create a new group */}
        <View style={styles.headerButtons}>
            <Button title="Create New Group" onPress={() => navigation.navigate('CreateGroup')} />
            <Button title="Join Group" onPress={() => Alert.alert("Join Group", "Feature coming soon!")} />
        </View>
      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <GroupCard group={item} onPress={handleGroupPress} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No groups found. Create or join one!</Text>}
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
  headerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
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