// screens/GroupChatScreen.js

import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// --- Reusable UI Components (defined outside) ---
const IconButton = ({ onPress, icon }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}
    android_ripple={{ color: 'rgba(0,0,0,0.06)', borderless: true }}
  >
    <MaterialIcons name={icon} size={24} color={COLORS.text} />
  </Pressable>
);

const GroupChatScreen = ({ route, navigation }) => {
  const { groupName } = route.params;

  const quickMessageOptions = [
    { text: "What's up?", emoji: '👋' },
    { text: "ETA?", emoji: '⏰' },
    { text: "On my way!", emoji: '🏃' },
    { text: "Where are you?", emoji: '📍' },
  ];

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <IconButton icon="arrow-back" onPress={() => navigation.goBack()} />
            <Text style={styles.headerTitle}>{groupName}</Text>
          </View>
          
          <View style={styles.chatWindow}>
            <Text style={styles.emptyText}>Messages will appear here.</Text>
          </View>
    
          <View>
            <Text style={styles.subtitle}>Quick Replies</Text>
            <FlatList
              data={quickMessageOptions}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.text}
              renderItem={({ item }) => (
                <Pressable style={styles.quickMessage}>
                  <Text>{item.text} {item.emoji}</Text>
                </Pressable>
              )}
            />
          </View>
    
          <View style={styles.inputPlaceholder}>
            <Text style={styles.emptyText}>Message Input...</Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- Styles ---
const COLORS = {
  bg: '#F7F7FB', card: '#FFFFFF', text: '#111827', subtext: '#6B7280', border: '#E5E7EB',
};
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 16, gap: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  chatWindow: {
    flex: 1, backgroundColor: 'white', borderRadius: 16, padding: 10,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
  },
  quickMessage: {
    backgroundColor: COLORS.card, borderRadius: 20, paddingVertical: 8,
    paddingHorizontal: 15, marginHorizontal: 5, borderWidth: 1, borderColor: COLORS.border,
  },
  inputPlaceholder: {
    padding: 15, borderWidth: 1, borderColor: COLORS.border, borderRadius: 16,
    backgroundColor: 'white',
  },
  emptyText: { color: COLORS.subtext },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  btnPressed: { transform: [{ scale: 0.98 }] },
});

export default GroupChatScreen;