// screens/CreateGroupScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { db, auth } from '../firebaseConfig';
import {
  doc,
  getDoc,
  collection,
  addDoc,
  updateDoc,
  arrayUnion,
  serverTimestamp,
} from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

const CreateGroupScreen = ({ navigation }) => {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [groupName, setGroupName] = useState('');
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

  const currentUser = auth.currentUser;

  // 1. Fetch the user's friends to display in the list
  useEffect(() => {
    const fetchFriends = async () => {
      if (!currentUser) return;
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      const userData = userDoc.data();
      const friendUIDs = userData.friends || [];

      if (friendUIDs.length > 0) {
        const friendsData = [];
        for (const uid of friendUIDs) {
          const friendDoc = await getDoc(doc(db, 'users', uid));
          if (friendDoc.exists()) {
            friendsData.push({ id: friendDoc.id, ...friendDoc.data() });
          }
        }
        setFriends(friendsData);
      }
      setLoading(false);
    };

    fetchFriends();
  }, [currentUser]);

  // 2. Toggle friend selection
  const handleSelectFriend = (friendId) => {
    if (selectedFriends.includes(friendId)) {
      setSelectedFriends(selectedFriends.filter((id) => id !== friendId));
    } else {
      setSelectedFriends([...selectedFriends, friendId]);
    }
  };

  // 3. Handle the final group creation
  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      Alert.alert('Missing Name', 'Please give your group a name.');
      return;
    }
    if (selectedFriends.length === 0) {
      Alert.alert('No Members', 'Please select at least one friend to invite.');
      return;
    }

    setIsCreating(true);
    try {
      // Create the group document in the 'groups' collection
      const newGroupRef = await addDoc(collection(db, 'groups'), {
        name: groupName,
        admin: currentUser.uid,
        createdAt: serverTimestamp(),
        members: [currentUser.uid], // Creator is the first member
        pendingRequests: selectedFriends, // Selected friends are invited
      });
      const newGroupId = newGroupRef.id;

      // Send invites by updating each selected friend's user document
      for (const friendId of selectedFriends) {
        const friendRef = doc(db, 'users', friendId);
        await updateDoc(friendRef, {
          groupInvites: arrayUnion(newGroupId),
        });
      }
      
      // Add the new group to the creator's own 'groups' array
      const creatorRef = doc(db, 'users', currentUser.uid);
      await updateDoc(creatorRef, {
          groups: arrayUnion(newGroupId),
      });


      Alert.alert('Success!', 'Group created and invites have been sent.');
      navigation.goBack();
    } catch (error) {
      console.error('Error creating group:', error);
      Alert.alert('Error', 'Could not create the group. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const renderFriendItem = ({ item }) => {
    const isSelected = selectedFriends.includes(item.id);
    return (
      <TouchableOpacity
        style={[styles.friendItem, isSelected && styles.friendItemSelected]}
        onPress={() => handleSelectFriend(item.id)}>
        <Text style={styles.friendName}>{item.name || item.email}</Text>
        <Ionicons
          name={isSelected ? 'checkbox' : 'square-outline'}
          size={24}
          color={isSelected ? '#fff' : '#ccc'}
        />
      </TouchableOpacity>
    );
  };

  if (loading) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create a New Group</Text>
      <TextInput
        style={styles.input}
        placeholder="Group Name (e.g., Peri-Peri Fries)"
        value={groupName}
        onChangeText={setGroupName}
      />
      <Text style={styles.subtitle}>Select Friends to Invite</Text>
      <FlatList
        data={friends}
        renderItem={renderFriendItem}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.emptyText}>You have no friends to invite. Add some first!</Text>}
      />
      <Button
        title={isCreating ? 'Creating...' : 'Create Group & Send Invites'}
        onPress={handleCreateGroup}
        disabled={isCreating}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  subtitle: { fontSize: 18, fontWeight: '600', marginVertical: 15 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  friendItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  friendItemSelected: {
    backgroundColor: 'tomato',
    borderRadius: 8,
  },
  friendName: { fontSize: 16 },
  emptyText: { textAlign: 'center', color: '#888', marginTop: 20 },
});

export default CreateGroupScreen;