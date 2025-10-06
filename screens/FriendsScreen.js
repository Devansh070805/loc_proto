import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Button, FlatList, Alert, TextInput } from 'react-native';
import { db, auth } from '../firebaseConfig';
import {
  doc,
  getDoc,
  getDocs,
  updateDoc,
  arrayUnion,
  arrayRemove,
  onSnapshot,
  collection,
  addDoc,
  serverTimestamp,
  query,
  where
} from 'firebase/firestore';

const FriendsScreen = () => {
  // --- Original State ---
  const [friendRequests, setFriendRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const currentUser = auth.currentUser;

  // --- State for "Add Friend" UI ---
  const [isAddingFriend, setIsAddingFriend] = useState(false); // Controls which UI to show
  const [email, setEmail] = useState('');
  const [foundUser, setFoundUser] = useState(null);

  // --- Original Functions ---
  const fetchUsersFromUIDs = async (uids) => {
    if (!uids || uids.length === 0) return [];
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
    const unsub = onSnapshot(doc(db, "users", currentUser.uid), async (docSnapshot) => {
      const userData = docSnapshot.data();
      if (userData) {
          const requestUIDs = userData.friendRequests || [];
          setFriendRequests(await fetchUsersFromUIDs(requestUIDs));
          const friendUIDs = userData.friends || [];
          setFriends(await fetchUsersFromUIDs(friendUIDs));
      }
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


  // --- Functions from AddFriendScreen, now part of this file ---
  const handleSearch = async () => {
    if (email.toLowerCase() === auth.currentUser.email) {
      Alert.alert("You cannot add yourself as a friend.");
      return;
    }
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', email.toLowerCase()));
    try {
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        Alert.alert('User not found.');
        setFoundUser(null);
      } else {
        querySnapshot.forEach((doc) => {
          setFoundUser({ id: doc.id, ...doc.data() });
        });
      }
    } catch (error) {
      console.error("Error searching for user:", error);
      Alert.alert("Error", "Could not perform search.");
    }
  };

  const handleSendRequest = async () => {
    if (!foundUser) return;
    const targetUserRef = doc(db, 'users', foundUser.id);
    try {
      await updateDoc(targetUserRef, {
        friendRequests: arrayUnion(auth.currentUser.uid)
      });
      Alert.alert("Success", `Friend request sent to ${foundUser.email}!`);
      // Go back to the friends list UI
      setIsAddingFriend(false);
      setEmail('');
      setFoundUser(null);
    } catch (error) {
      console.error("Error sending friend request:", error);
      Alert.alert("Error", "Could not send friend request.");
    }
  };


  // --- Render Functions ---
  const renderRequestItem = ({ item }) => (
    <View style={styles.listItem}>
      <Text>{item.email}</Text>
      <Button title="Accept" onPress={() => handleAcceptRequest(item.id)} />
    </View>
  );

  const renderFriendItem = ({ item }) => (
    <View style={styles.listItem}>
      <Text>{item.email}</Text>
      <Button title="Ping" onPress={() => handlePing(item.id)} />
    </View>
  );

  // --- Main Return with Conditional UI ---
  return (
    <View style={styles.container}>
      {isAddingFriend ? (
        // --- UI FOR ADDING A FRIEND ---
        <View style={{width: '100%'}}>
          <Text style={styles.sectionTitle}>Add a New Friend</Text>
          <TextInput
            placeholder="Enter friend's email"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
          />
          <Button title="Search User" onPress={handleSearch} />
          {foundUser && (
            <View style={styles.resultContainer}>
              <Text>Found user: {foundUser.email}</Text>
              <Button title="Send Friend Request" onPress={handleSendRequest} />
            </View>
          )}
          <View style={styles.cancelButton}>
             <Button title="Cancel" color="red" onPress={() => setIsAddingFriend(false)} />
          </View>
        </View>
      ) : (
        // --- UI FOR DISPLAYING FRIENDS LISTS ---
        <>
          <Button title="Add New Friend" onPress={() => setIsAddingFriend(true)} />
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Friend Requests</Text>
            <FlatList data={friendRequests} renderItem={renderRequestItem} keyExtractor={(item) => item.id} ListEmptyComponent={<Text>No new friend requests.</Text>} />
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Friends</Text>
            <FlatList data={friends} renderItem={renderFriendItem} keyExtractor={(item) => item.id} ListEmptyComponent={<Text>You haven't added any friends yet.</Text>} />
          </View>
        </>
      )}
    </View>
  );
};

// --- MERGED STYLES from both files ---
const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, alignItems: 'center' },
    section: { marginVertical: 20, width: '100%' },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, textAlign: 'center'},
    listItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: '#ccc', },
    input: {
        width: '100%',
        padding: 10,
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 5,
        marginBottom: 20,
    },
    resultContainer: {
        marginTop: 30,
        alignItems: 'center',
    },
    cancelButton: {
        marginTop: 40,
    }
});

export default FriendsScreen;