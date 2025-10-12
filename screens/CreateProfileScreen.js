import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import { db, auth } from '../firebaseConfig';
import { doc, setDoc } from 'firebase/firestore';

const CreateProfileScreen = () => {
  const [name, setName] = useState('');
  const user = auth.currentUser;

  const handleCreateProfile = async () => {
    if (!name) {
      Alert.alert("Error", "Please enter a name.");
      return;
    }
    try {
      // This creates the document in the 'users' collection
      await setDoc(doc(db, "users", user.uid), {
        name: name,
        email: user.email.toLowerCase(),
        friends: [],
        friendRequests: [],
        lastLocation: null
      });
      // After creating the profile, the app will automatically
      // move to the main navigator because the user document now exists.
    } catch (error) {
      console.error("Error creating profile:", error);
      Alert.alert("Error", "Could not create your profile.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome!</Text>
      <Text style={styles.subtitle}>Please create your profile.</Text>
      <TextInput
        placeholder="Enter your name"
        value={name}
        onChangeText={setName}
        style={styles.input}
      />
      <Button title="Save Profile" onPress={handleCreateProfile} />
    </View>
  );
};

// Using similar styles
const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', padding: 20 },
    title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
    subtitle: { fontSize: 16, textAlign: 'center', color: '#666', marginBottom: 20 },
    input: { width: '100%', padding: 10, marginVertical: 10, borderWidth: 1, borderColor: '#ccc', borderRadius: 5 },
});

export default CreateProfileScreen;