import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
// --- MODIFIED: Added imports for Firestore ---
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'; 
import { auth, db } from '../firebaseConfig'; // Make sure you export 'db' from firebaseConfig

const SignUpScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(''); // --- ADDED: State for user's name
  const [subgroup, setSubgroup] = useState(''); // --- ADDED: State for user's subgroup

  const handleSignUp = () => {
    // --- MODIFIED: Added a check for the name and subgroup fields ---
    if (name === '' || email === '' || password === '' || subgroup === '') {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    createUserWithEmailAndPassword(auth, email, password)
      .then(userCredentials => {
        const user = userCredentials.user;
        
        // --- ADDED: Create user document in Firestore ---
        const userDocRef = doc(db, "users", user.uid);
        setDoc(userDocRef, {
          uid: user.uid,
          name: name,
          email: email.toLowerCase(), // Store email consistently
          subgroup: subgroup.toUpperCase(), // Store subgroup in uppercase for consistency
          createdAt: serverTimestamp(),
          groups: [], // Default schema
          groupInvites: [], // Default schema
          friends: [], // Default schema
        });
        // On success, Firebase automatically logs the user in
        // and our main App component will detect the new user.
      })
      .catch(error => Alert.alert("Sign Up Error", error.message));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create an Account</Text>
      
      {/* --- ADDED: TextInput for the user's name --- */}
      <TextInput
        placeholder="Full Name"
        value={name}
        onChangeText={setName}
        style={styles.input}
      />
      
      {/* --- ADDED: TextInput for the user's subgroup --- */}
      <TextInput
        placeholder="Subgroup (e.g., 2F1, 2F2, 2O1, 2V1)"
        value={subgroup}
        onChangeText={setSubgroup}
        style={styles.input}
        autoCapitalize="characters"
      />
      
      <TextInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        style={styles.input}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        style={styles.input}
        secureTextEntry
      />
      <Button title="Register" onPress={handleSignUp} />
    </View>
  );
};

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', padding: 20 },
    title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
    input: { width: '100%', padding: 10, marginVertical: 10, borderWidth: 1, borderColor: '#ccc', borderRadius: 5 },
});

export default SignUpScreen;