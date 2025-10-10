import { auth } from '../firebaseConfig'; // <-- Add this line
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons'; // for plus icon

// --- Placeholder for MemberStatusIndicator ---
const MemberStatusIndicator = ({ member, status }) => (
  <View style={styles.memberStatusCard}>
    <Text style={styles.memberName}>{member.name}</Text>
    <View
      style={[
        styles.statusIndicator,
        { backgroundColor: status === 'available' ? 'green' : 'red' },
      ]}
    />
    <Text style={styles.statusText}>
      {status === 'available' ? 'Available' : 'In a Class/Private'}
    </Text>
  </View>
);

const GroupDetailScreen = ({ route, navigation }) => {
  const { groupId, groupName, members: initialMembers } = route.params;
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]); 
  const currentUser = auth.currentUser;

  // --- New State for Invites ---
  const [isInviting, setIsInviting] = useState(false);
  const [email, setEmail] = useState('');
  const [foundUser, setFoundUser] = useState(null);

  useEffect(() => {
    // Simulate fetching live status
    setTimeout(() => {
      const membersWithStatus = initialMembers.map((m) => ({
        ...m,
        status: Math.random() > 0.5 ? 'available' : 'busy',
      }));
      setMembers(membersWithStatus);
      setLoading(false);
    }, 1000);
  }, [initialMembers]);

  // --- Invite Logic (mocked for now) ---
  const handleSearch = () => {
    if (email.trim() === '') {
      Alert.alert('Error', 'Please enter an email.');
      return;
    }
    // Simulate finding a user
    setTimeout(() => {
      if (email.toLowerCase() === 'test@college.edu') {
        setFoundUser({ id: '123', email: email.toLowerCase() });
      } else {
        setFoundUser(null);
        Alert.alert('User not found.');
      }
    }, 500);
  };

  const handleSendInvite = () => {
    if (!foundUser) return;
    Alert.alert('Success', `Invitation sent to ${foundUser.email}!`);
    setEmail('');
    setFoundUser(null);
    setIsInviting(false);
  };

  // --- Navigation Actions ---
  const handleFindSpots = () => {
    Alert.alert('Find Spots', 'Logic to find mutual free spots will go here.');
  };

  const handleSeeTimetable = () => {
    Alert.alert('See Timetable', 'Logic to view group timetable will go here.');
  };

  const handleGroupChat = () => {
    navigation.navigate('GroupChat', { groupId, groupName });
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
      <Text style={styles.title}>{groupName}</Text>

      {/* --- Add Invite Button --- */}
      {!isInviting ? (
        <TouchableOpacity
          style={styles.inviteButton}
          onPress={() => setIsInviting(true)}
        >
          <Ionicons name="person-add-outline" size={22} color="white" />
          <Text style={styles.inviteButtonText}>Invite Member</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.inviteContainer}>
          <TextInput
            style={styles.input}
            placeholder="Enter user's email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
          />
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>

          {foundUser && (
            <View style={styles.foundUserBox}>
              <Text>Found user: {foundUser.email}</Text>
              <TouchableOpacity
                style={styles.sendButton}
                onPress={handleSendInvite}
              >
                <Text style={styles.sendButtonText}>Send Invite</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={styles.cancelInviteButton}
            onPress={() => {
              setIsInviting(false);
              setEmail('');
              setFoundUser(null);
            }}
          >
            <Text style={styles.cancelInviteText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* --- Member List --- */}
      <View style={styles.membersCard}>
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MemberStatusIndicator member={item} status={item.status} />
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No members in this group.</Text>
          }
        />
      </View>

      {/* --- Bottom Buttons --- */}
      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.actionButton} onPress={handleFindSpots}>
          <Text style={styles.actionButtonText}>Find Spots</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleSeeTimetable}
        >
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

  inviteContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 15,
    width: '100%',
    marginBottom: 15,
    elevation: 2,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  searchButton: {
    backgroundColor: 'tomato',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  searchButtonText: { color: 'white', fontWeight: '600' },
  foundUserBox: { marginTop: 10, alignItems: 'center' },
  sendButton: {
    backgroundColor: 'green',
    padding: 8,
    borderRadius: 8,
    marginTop: 10,
  },
  sendButtonText: { color: 'white', fontWeight: '600' },
  cancelInviteButton: { marginTop: 15, alignItems: 'center' },
  cancelInviteText: { color: 'red', fontWeight: 'bold' },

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