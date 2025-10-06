// screens/GroupChatScreen.js
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert } from 'react-native';

// Placeholder for ClickableMessageOption component
const ClickableMessageOption = ({ message, emoji, onPress }) => (
  <TouchableOpacity style={styles.clickableMessage} onPress={() => onPress(message)}>
    <Text>{message} {emoji}</Text>
  </TouchableOpacity>
);

const GroupChatScreen = ({ route }) => {
  const { groupName } = route.params;

  const quickMessageOptions = [
    { text: "What's up?", emoji: '👋' },
    { text: "ETA", emoji: '⏰' },
    { text: "Ping me when done", emoji: '🔔' },
    { text: "Where are you?", emoji: '📍' },
  ];

  const handleQuickMessage = (message) => {
    Alert.alert("Quick Message Sent", `You sent: "${message}"`);
    // Later: Integrate with your chat system to send this message
  };

  return (
    <View style={styles.container}>
      <Text style={styles.chatTitle}>Chat for {groupName}</Text>
      
      {/* This is where your actual chat messages would go */}
      <View style={styles.chatWindow}>
        <Text style={styles.chatPlaceholderText}>
          Messages will appear here.
        </Text>
      </View>

      <View style={styles.quickMessageContainer}>
        <FlatList
          data={quickMessageOptions}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({ item }) => (
            <ClickableMessageOption
              message={item.text}
              emoji={item.emoji}
              onPress={handleQuickMessage}
            />
          )}
        />
      </View>

      {/* Input field for typing messages would go here */}
      <Text style={styles.inputPlaceholder}>[Message Input Field Here]</Text>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 10,
  },
  chatTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
    color: '#333',
  },
  chatWindow: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1.41,
  },
  chatPlaceholderText: {
    color: '#999',
    fontStyle: 'italic',
  },
  quickMessageContainer: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    marginBottom: 10,
  },
  clickableMessage: {
    backgroundColor: '#e0e0e0',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 15,
    marginHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  inputPlaceholder: {
    textAlign: 'center',
    color: '#888',
    padding: 10,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    backgroundColor: 'white',
  }
});

export default GroupChatScreen;