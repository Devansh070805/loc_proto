import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Button, FlatList, Alert } from 'react-native';
import { db, auth } from '../firebaseConfig';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, onSnapshot, collection, addDoc, serverTimestamp } from 'firebase/firestore';

const FriendsScreen = ({ navigation }) => {
  const [friendRequests, setFriendRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const currentUser = auth.currentUser;

  const fetchUsersFromUIDs = async (uids) => {
    if (uids.length === 0) return [];
    const users = [];
    for (const uid of uids) {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        users.push({ id: userDoc.id, ...userDoc.data() });
      }
    }
    return users;
  };

  useEffect(() => {
    if (!currentUser) return;
    const unsub = onSnapshot(doc(db, "users", currentUser.uid), async (doc) => {
      const userData = doc.data();
      const requestUIDs = userData.friendRequests || [];
      setFriendRequests(await fetchUsersFromUIDs(requestUIDs));
      const friendUIDs = userData.friends || [];
      setFriends(await fetchUsersFromUIDs(friendUIDs));
    });
    return () => unsub();
  }, [currentUser]);

  const handleAcceptRequest = async (requesterId) => {
    const currentUserRef = doc(db, 'users', currentUser.uid);
    const requesterRef = doc(db, 'users', requesterId);
    try {
      await updateDoc(currentUserRef, { friends: arrayUnion(requesterId), friendRequests: arrayRemove(requesterId) });
      await updateDoc(requesterRef, { friends: arrayUnion(currentUser.uid) });
      Alert.alert("Success", "Friend request accepted!");
    } catch (error) {
      Alert.alert("Error", "Could not accept friend request.");
    }
  };

  // --- NEW FUNCTION ---
  const handlePing = async (friendId) => {
    try {
      await addDoc(collection(db, 'pings'), {
        from: currentUser.uid,
        to: friendId,
        timestamp: serverTimestamp(),
      });
      Alert.alert('Success', 'Ping sent!');
    } catch (error) {
      Alert.alert('Error', 'Could not send ping.');
    }
  };

  const renderRequestItem = ({ item }) => (
    <View style={styles.listItem}>
      <Text>{item.email}</Text>
      <Button title="Accept" onPress={() => handleAcceptRequest(item.id)} />
    </View>
  );

  const renderFriendItem = ({ item }) => (
    <View style={styles.listItem}>
      <Text>{item.email}</Text>
      {/* --- NEW BUTTON --- */}
      <Button title="Ping" onPress={() => handlePing(item.id)} />
    </View>
  );

  return (
    <View style={styles.container}>
      <Button title="Add New Friend" onPress={() => navigation.navigate('AddFriend')} />
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Friend Requests</Text>
        <FlatList data={friendRequests} renderItem={renderRequestItem} keyExtractor={(item) => item.id} ListEmptyComponent={<Text>No new friend requests.</Text>} />
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Friends</Text>
        <FlatList data={friends} renderItem={renderFriendItem} keyExtractor={(item) => item.id} ListEmptyComponent={<Text>You haven't added any friends yet.</Text>} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({ /* Styles remain the same */
    container: { flex: 1, padding: 20, },
    section: { marginVertical: 20, },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, },
    listItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: '#ccc', },
});

export default FriendsScreen;