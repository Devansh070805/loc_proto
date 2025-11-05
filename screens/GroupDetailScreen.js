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
import { doc, getDoc } from 'firebase/firestore'; // Import getDoc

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
  const handleGroupChat = () => Alert.alert('Group Chat', 'Coming soon!');
  const handleInvite = () => Alert.alert('Invite Member', 'Coming soon!');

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
});

export default GroupDetailScreen;