import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import { db, auth } from '../firebaseConfig';
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion } from 'firebase/firestore';

const AddFriendScreen = ({ navigation }) => {
  // All your existing code remains here...
  const [email, setEmail] = useState('');
  const [foundUser, setFoundUser] = useState(null);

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
      navigation.goBack(); // This now works correctly
    } catch (error) {
      console.error("Error sending friend request:", error);
      Alert.alert("Error", "Could not send friend request.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add a Friend</Text>
      <TextInput
        placeholder="Enter friend's email"
        value={email}
        onChangeText={setEmail}
        style={styles.input}
        autoCapitalize="none"
      />
      <Button title="Search" onPress={handleSearch} />

      {foundUser && (
        <View style={styles.resultContainer}>
          <Text>Found user: {foundUser.email}</Text>
          <Button title="Send Friend Request" onPress={handleSendRequest} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        padding: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 20,
    },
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
    }
});

export default AddFriendScreen;