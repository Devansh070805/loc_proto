// screens/GroupDetailScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
// You might use Firebase for fetching actual user data later
// import { db, auth } from '../firebaseConfig';
// import { doc, getDoc } from 'firebase/firestore';

// Placeholder for MemberStatusIndicator component
const MemberStatusIndicator = ({ member, status }) => (
  <View style={styles.memberStatusCard}>
    <Text style={styles.memberName}>{member.name}</Text>
    <View style={[styles.statusIndicator, { backgroundColor: status === 'available' ? 'green' : 'red' }]} />
    <Text style={styles.statusText}>
      {status === 'available' ? 'Available' : 'In a Class/Private'}
    </Text>
  </View>
);

const GroupDetailScreen = ({ route, navigation }) => {
  const { groupId, groupName, members: initialMembers } = route.params;
  const [members, setMembers] = useState([]); // Will hold members with their live status
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate fetching live status for members
    setTimeout(() => {
      const membersWithStatus = initialMembers.map(m => ({
        ...m,
        status: Math.random() > 0.5 ? 'available' : 'busy' // Random status for demo
      }));
      setMembers(membersWithStatus);
      setLoading(false);
    }, 1000);

    // Later: Add Firebase logic to get live status of members
    // For each member in initialMembers, you'd fetch their live status from Firestore
    // For example, if user status is stored in their user document or a separate 'status' collection
  }, [initialMembers]);


  const renderMember = ({ item }) => (
    <MemberStatusIndicator member={item} status={item.status} />
  );

  const handleFindSpots = () => {
    Alert.alert("Find Spots", "Logic to find mutual free spots will go here.");
  };

  const handleSeeTimetable = () => {
    Alert.alert("See Timetable", "Logic to view group timetable will go here.");
  };

  const handleGroupChat = () => {
    navigation.navigate('GroupChat', { groupId: groupId, groupName: groupName });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={{ marginTop: 10 }}>Loading Members...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{groupName}</Text>
      <View style={styles.membersCard}>
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          renderItem={renderMember}
          ListEmptyComponent={<Text style={styles.emptyText}>No members in this group.</Text>}
        />
      </View>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.actionButton} onPress={handleFindSpots}>
          <Text style={styles.actionButtonText}>Find Spots</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={handleSeeTimetable}>
          <Text style={styles.actionButtonText}>See Timetable</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.chatButton} onPress={handleGroupChat}>
        <Text style={styles.chatButtonText}>Open Group Chat</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f0f2f5',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  membersCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    width: '100%',
    maxHeight: '50%', // Limits height to allow other elements
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginBottom: 20,
  },
  memberStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  memberName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#555',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#777',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 10,
    color: '#777',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#555',
  },
  chatButton: {
    backgroundColor: 'white',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  chatButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'tomato', // Matching your tab active color
  },
});

export default GroupDetailScreen;