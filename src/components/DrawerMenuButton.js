import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const DrawerMenuButton = ({ navigation }) => {
  return (
    <TouchableOpacity
      onPress={() => navigation.openDrawer()}
      style={styles.button}
    >
      {/* --- CHANGES ARE ON THIS LINE --- */}
      <Ionicons name="menu-outline" size={32} color="#007AFF" />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    marginLeft: 15,
  },
});

export default DrawerMenuButton;