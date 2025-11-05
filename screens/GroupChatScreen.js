// screens/GroupChatScreen.js

import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import React, { useState, useEffect, useRef } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  where, 
  deleteDoc,
  getDocs,
  doc,
  getDoc,
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

// Simple encryption/decryption utilities
const encryptMessage = (message, groupId) => {
  // Simple XOR encryption with groupId as key (you can use a proper crypto library)
  const key = groupId.split('').map(char => char.charCodeAt(0));
  const encrypted = message.split('').map((char, index) => {
    const keyChar = key[index % key.length];
    return String.fromCharCode(char.charCodeAt(0) ^ keyChar);
  }).join('');
  return btoa(encrypted); // Base64 encode
};

const decryptMessage = (encryptedMessage, groupId) => {
  try {
    const encrypted = atob(encryptedMessage); // Base64 decode
    const key = groupId.split('').map(char => char.charCodeAt(0));
    const decrypted = encrypted.split('').map((char, index) => {
      const keyChar = key[index % key.length];
      return String.fromCharCode(char.charCodeAt(0) ^ keyChar);
    }).join('');
    return decrypted;
  } catch (error) {
    console.error('Failed to decrypt message:', error);
    return '[Encrypted Message]';
  }
};

// --- Reusable UI Components (defined outside) ---
const IconButton = ({ onPress, icon, disabled }) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [
      styles.iconBtn, 
      pressed && styles.btnPressed,
      disabled && styles.btnDisabled
    ]}
    android_ripple={{ color: 'rgba(0,0,0,0.06)', borderless: true }}
  >
    <MaterialIcons name={icon} size={24} color={disabled ? COLORS.subtext : COLORS.text} />
  </Pressable>
);

const GroupChatScreen = ({ route, navigation }) => {
  const { groupId, groupName, members } = route.params;
  
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [memberDetails, setMemberDetails] = useState({});
  const [sending, setSending] = useState(false);
  const flatListRef = useRef(null);
  const currentUser = auth.currentUser;

  const quickMessageOptions = [
    { text: "What's up?", emoji: '👋' },
    { text: "ETA?", emoji: '⏰' },
    { text: "On my way!", emoji: '🏃' },
    { text: "Where are you?", emoji: '📍' },
  ];

  // Fetch member details for display names
  useEffect(() => {
    const fetchMemberDetails = async () => {
      if (!members || members.length === 0) return;
      
      const details = {};
      for (const memberId of members) {
        try {
          const memberDoc = await getDoc(doc(db, 'users', memberId));
          if (memberDoc.exists()) {
            const userData = memberDoc.data();
            details[memberId] = {
              name: userData.name || userData.email || 'Unknown',
              email: userData.email
            };
          }
        } catch (error) {
          console.error('Error fetching member details:', error);
        }
      }
      setMemberDetails(details);
    };

    fetchMemberDetails();
  }, [members]);

  // Listen to messages and clean up old messages
  useEffect(() => {
    if (!groupId) return;

    // Using subcollection approach for better organization and privacy
    const messagesRef = collection(db, 'groups', groupId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const messageList = [];
        snapshot.forEach(doc => {
          const data = doc.data();
          // Decrypt message before displaying
          const decryptedMessage = data.encryptedMessage ? 
            decryptMessage(data.encryptedMessage, groupId) : 
            data.message; // Fallback for old unencrypted messages
            
          messageList.push({
            id: doc.id,
            ...data,
            message: decryptedMessage,
            createdAt: data.createdAt?.toDate() || new Date()
          });
        });
        setMessages(messageList);
        setLoading(false);
        
        // Auto-scroll to bottom when new messages arrive
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      },
      (error) => {
        console.error('Error listening to messages:', error);
        setLoading(false);
      }
    );

    // Clean up old messages (24 hours)
    cleanupOldMessages();
    
    // Set up periodic cleanup every hour
    const cleanupInterval = setInterval(cleanupOldMessages, 60 * 60 * 1000);

    return () => {
      unsubscribe();
      clearInterval(cleanupInterval);
    };
  }, [groupId]);

  const cleanupOldMessages = async () => {
    try {
      const twentyFourHoursAgo = new Date();
      twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

      // Subcollection cleanup - each group has its own private messages
      const messagesRef = collection(db, 'groups', groupId, 'messages');
      const oldMessagesQuery = query(
        messagesRef, 
        where('createdAt', '<', Timestamp.fromDate(twentyFourHoursAgo))
      );

      const snapshot = await getDocs(oldMessagesQuery);
      const deletePromises = [];
      
      snapshot.forEach((doc) => {
        deletePromises.push(deleteDoc(doc.ref));
      });

      if (deletePromises.length > 0) {
        await Promise.all(deletePromises);
        console.log(`Cleaned up ${deletePromises.length} old messages from ${groupName}`);
      }
    } catch (error) {
      console.error('Error cleaning up old messages:', error);
    }
  };

  const sendMessage = async (messageText = newMessage.trim()) => {
    if (!messageText || !currentUser) return;

    setSending(true);
    try {
      // Encrypt the message before storing
      const encryptedMessage = encryptMessage(messageText, groupId);
      
      // Store in group's private subcollection with encryption
      await addDoc(collection(db, 'groups', groupId, 'messages'), {
        senderId: currentUser.uid,
        senderName: memberDetails[currentUser.uid]?.name || currentUser.email || 'Unknown',
        encryptedMessage: encryptedMessage,
        createdAt: serverTimestamp(),
      });
      
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const sendQuickMessage = (quickText) => {
    sendMessage(quickText);
  };

  const formatMessageTime = (timestamp) => {
    if (!timestamp) return '';
    const now = new Date();
    const messageDate = timestamp instanceof Date ? timestamp : timestamp.toDate();
    const diffInHours = (now - messageDate) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - messageDate) / (1000 * 60));
      return diffInMinutes < 1 ? 'Just now' : `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else {
      return messageDate.toLocaleDateString();
    }
  };

  const renderMessage = ({ item, index }) => {
    const isCurrentUser = item.senderId === currentUser?.uid;
    const prevMessage = index > 0 ? messages[index - 1] : null;
    const showSender = !prevMessage || prevMessage.senderId !== item.senderId;
    
    return (
      <View style={[
        styles.messageContainer,
        isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage
      ]}>
        {!isCurrentUser && showSender && (
          <Text style={styles.senderName}>{item.senderName}</Text>
        )}
        <View style={[
          styles.messageBubble,
          isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble
        ]}>
          <Text style={[
            styles.messageText,
            isCurrentUser ? styles.currentUserText : styles.otherUserText
          ]}>
            {item.message}
          </Text>
        </View>
        <Text style={[
          styles.messageTime,
          isCurrentUser ? styles.currentUserTime : styles.otherUserTime
        ]}>
          {formatMessageTime(item.createdAt)}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading messages...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.headerRow}>
            <IconButton icon="arrow-back" onPress={() => navigation.goBack()} />
            <View style={styles.headerContent}>
              <Text style={styles.headerTitle}>{groupName}</Text>
              <Text style={styles.headerSubtitle}>
                {members?.length || 0} members • Messages auto-delete after 24hrs
              </Text>
            </View>
          </View>
          
          {/* Messages List */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            style={styles.messagesList}
            contentContainerStyle={styles.messagesContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="chatbubbles-outline" size={48} color={COLORS.subtext} />
                <Text style={styles.emptyText}>No messages yet</Text>
                <Text style={styles.emptySubtext}>Be the first to send a message!</Text>
              </View>
            }
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          />
    
          {/* Quick Replies */}
          {messages.length === 0 && (
            <View style={styles.quickRepliesContainer}>
              <Text style={styles.subtitle}>Quick Replies</Text>
              <FlatList
                data={quickMessageOptions}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.text}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={styles.quickMessage}
                    onPress={() => sendQuickMessage(`${item.text} ${item.emoji}`)}
                  >
                    <Text style={styles.quickMessageText}>{item.text} {item.emoji}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}
    
          {/* Message Input */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              value={newMessage}
              onChangeText={setNewMessage}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.subtext}
              multiline
              maxLength={500}
              editable={!sending}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!newMessage.trim() || sending) && styles.sendButtonDisabled
              ]}
              onPress={() => sendMessage()}
              disabled={!newMessage.trim() || sending}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="send" size={20} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- Styles ---
const COLORS = {
  bg: '#F7F7FB', 
  card: '#FFFFFF', 
  text: '#111827', 
  subtext: '#6B7280', 
  border: '#E5E7EB',
  primary: '#007AFF',
  currentUser: '#007AFF',
  otherUser: '#E5E7EB',
  success: '#34C759',
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 12 
  },
  loadingText: { 
    color: COLORS.subtext, 
    fontSize: 16 
  },
  headerRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 12, 
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  headerContent: { 
    flex: 1 
  },
  headerTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: COLORS.text 
  },
  headerSubtitle: { 
    fontSize: 12, 
    color: COLORS.subtext, 
    marginTop: 2 
  },
  subtitle: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: COLORS.text, 
    marginBottom: 8 
  },
  messagesList: { 
    flex: 1,
    marginTop: 16
  },
  messagesContainer: { 
    paddingBottom: 16,
    flexGrow: 1
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8
  },
  emptyText: { 
    color: COLORS.subtext,
    fontSize: 18,
    fontWeight: '600'
  },
  emptySubtext: { 
    color: COLORS.subtext,
    fontSize: 14
  },
  messageContainer: {
    marginVertical: 2,
    paddingHorizontal: 16,
  },
  currentUserMessage: {
    alignItems: 'flex-end',
  },
  otherUserMessage: {
    alignItems: 'flex-start',
  },
  senderName: {
    fontSize: 12,
    color: COLORS.subtext,
    marginBottom: 4,
    marginLeft: 12,
    fontWeight: '500'
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 4,
  },
  currentUserBubble: {
    backgroundColor: COLORS.currentUser,
    borderBottomRightRadius: 6,
  },
  otherUserBubble: {
    backgroundColor: COLORS.card,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  currentUserText: {
    color: '#FFFFFF',
  },
  otherUserText: {
    color: COLORS.text,
  },
  messageTime: {
    fontSize: 11,
    marginHorizontal: 12,
  },
  currentUserTime: {
    color: COLORS.subtext,
    textAlign: 'right',
  },
  otherUserTime: {
    color: COLORS.subtext,
    textAlign: 'left',
  },
  quickRepliesContainer: {
    paddingVertical: 16,
  },
  quickMessage: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  quickMessageText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '500'
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: COLORS.bg,
    gap: 12,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
  },
  sendButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.subtext,
    shadowOpacity: 0,
    elevation: 0,
  },
  iconBtn: {
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  btnPressed: { 
    transform: [{ scale: 0.98 }] 
  },
  btnDisabled: { 
    opacity: 0.5 
  },
});

export default GroupChatScreen;