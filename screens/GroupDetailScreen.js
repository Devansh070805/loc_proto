import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Button, Alert } from 'react-native';
import { db, auth } from '../firebaseConfig';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

// Placeholder GroupCard component for now
const GroupCard = ({ group, onPress }) => (
  <TouchableOpacity style={styles.groupCard} onPress={() => onPress(group)}>
    <View style={styles.groupInfo}>
      {/* Fallback to 'N/A' if group name is missing */}
      <Text style={styles.groupName}>{group.name || 'Group N/A'}</Text> 
      <Text style={styles.groupMembers}>{group.members?.length || 0} Members</Text>
    </View>
    {/* Placeholder for activity indicator - assumed active if members array is not empty */}
    <View style={[styles.activityIndicator, { backgroundColor: group.members?.length > 1 ? '#00c853' : '#ff1744' }]} />
  </TouchableOpacity>
);

const GroupsListScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]); 
  const currentUser = auth.currentUser;

  // --- Fetch groups the user is a member of ---
  useEffect(() => {
    if (!currentUser) {
        setLoading(false);
        return;
    }
    
    // Query the 'groups' collection where the 'members' array contains the current user's UID
    const q = query(
        collection(db, 'groups'), 
        where('members', 'array-contains', currentUser.uid)
    );
    
    // Set up real-time listener
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedGroups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setGroups(fetchedGroups);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching groups:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const handleGroupPress = (group) => {
    // Navigate to GroupDetail, passing the group ID and member UIDs
    navigation.navigate('GroupDetail', { groupId: group.id, groupName: group.name, memberUids: group.members });
  };

  const handleJoinNewGroup = () => {
    Alert.alert("Join Group", "Logic to search for and join new groups will go here.");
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
      {/* Using a standard button here, or integrate with MaterialIcons if preferred */}
      <Button 
          title="Create or Join New Group" 
          onPress={handleJoinNewGroup} 
          color="#007AFF" // Accent color
      />
      <View style={{ height: 10 }} />
      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <GroupCard group={item} onPress={handleGroupPress} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No groups found. Join or create one!</Text>}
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
