// screens/CreateGroupScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Button, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { db, auth } from '../firebaseConfig';
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';

// A simple component to render a selectable friend item
const FriendSelectItem = ({ friend, isSelected, onSelect }) => (
  <TouchableOpacity style={styles.friendItem} onPress={() => onSelect(friend.id)}>
    <Text style={styles.friendName}>{friend.name || 'Unknown User'}</Text>
    <View style={[styles.checkbox, isSelected && styles.checkboxSelected]} />
  </TouchableOpacity>
);

const CreateGroupScreen = ({ navigation }) => {
  const [groupName, setGroupName] = useState('');
  const [friends, setFriends] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  // Fetch the current user's friends to invite them
  useEffect(() => {
    const fetchFriends = async () => {
      if (!auth.currentUser) return;
      const userDocRef = doc(db, 'users', auth.currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const friendIds = userDocSnap.data().friends || [];
        if (friendIds.length > 0) {
          const friendPromises = friendIds.map(id => getDoc(doc(db, 'users', id)));
          const friendDocs = await Promise.all(friendPromises);
          const friendsData = friendDocs.map(doc => ({ id: doc.id, ...doc.data() }));
          setFriends(friendsData);
        }
      }
      setLoading(false);
    };

    fetchFriends();
  }, []);

  const handleSelectFriend = (friendId) => {
    setSelectedFriends(prev =>
      prev.includes(friendId)
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      Alert.alert('Invalid Name', 'Please enter a name for your group.');
      return;
    }
    if (isCreating) return;
    setIsCreating(true);

    const currentUser = auth.currentUser;
    if (!currentUser) {
        Alert.alert('Error', 'You must be logged in to create a group.');
        setIsCreating(false);
        return;
    }

    try {
      await addDoc(collection(db, 'groups'), {
        name: groupName,
        admin: currentUser.uid,
        members: [currentUser.uid, ...selectedFriends], // Creator is automatically a member
        pendingRequests: [],
        createdAt: serverTimestamp(),
      });
      Alert.alert('Success', `Group "${groupName}" created!`);
      navigation.goBack();
    } catch (error) {
      console.error("Error creating group: ", error);
      Alert.alert('Error', 'Could not create the group. Please try again.');
    } finally {
        setIsCreating(false);
    }
  };
  
  if (loading) {
    return <ActivityIndicator style={{flex: 1}} size="large" />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create a New Group</Text>
      <TextInput
        style={styles.input}
        placeholder="Group Name"
        value={groupName}
        onChangeText={setGroupName}
      />
      <Text style={styles.subtitle}>Invite Friends</Text>
      <FlatList
        data={friends}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <FriendSelectItem
            friend={item}
            isSelected={selectedFriends.includes(item.id)}
            onSelect={handleSelectFriend}
          />
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>You have no friends to invite.</Text>}
      />
      <Button title={isCreating ? "Creating..." : "Create Group"} onPress={handleCreateGroup} disabled={isCreating} />
    </View>
  );
};

// Add styles (can be customized)
const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#fff' },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    subtitle: { fontSize: 18, fontWeight: '600', marginTop: 20, marginBottom: 10 },
    input: { borderWidth: 1, borderColor: '#ccc', padding: 10, borderRadius: 8, fontSize: 16, marginBottom: 20 },
    friendItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
    friendName: { fontSize: 16 },
    checkbox: { width: 24, height: 24, borderWidth: 2, borderColor: '#ccc', borderRadius: 4 },
    checkboxSelected: { backgroundColor: 'tomato', borderColor: 'tomato' },
    emptyText: { textAlign: 'center', color: '#888', marginTop: 20 }
});

export default CreateGroupScreen;