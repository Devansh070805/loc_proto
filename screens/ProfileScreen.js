import React from 'react';
import { View, Text, StyleSheet, Button, Alert } from 'react-native';
import { auth } from '../firebaseConfig'; // <-- Add this import
import { signOut } from 'firebase/auth'; // <-- Add this import

const ProfileScreen = ({ navigation }) => {

  const handleLogout = () => {
    signOut(auth).catch(error => Alert.alert("Logout Error", error.message));
  };

  const handleViewTimetable = () => {
    navigation.navigate('Timetable');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Profile</Text>
      {/* Display the current user's email */}
      <Text style={styles.emailText}>{auth.currentUser?.email}</Text>
      
      {/* Add timetable button */}
      <View style={styles.buttonContainer}>
        <Button title="View Timetable" onPress={handleViewTimetable} />
      </View>
      
      {/* Add logout button */}
      <View style={styles.buttonContainer}>
        <Button title="Logout" color="red" onPress={handleLogout} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emailText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 40,
  },
  buttonContainer: {
    width: '60%',
    marginBottom: 15,
  }
});

export default ProfileScreen;