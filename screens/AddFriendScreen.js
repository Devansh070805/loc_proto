import { MaterialIcons } from '@expo/vector-icons';
import { arrayUnion, collection, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';

// --- Reusable UI Components ---
const PrimaryButton = ({ title, onPress, icon, style, disabled }) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [
      styles.btn,
      (title || !icon) && styles.btnPrimary,
      disabled && styles.btnDisabled,
      pressed && styles.btnPressed,
      !title && icon && styles.iconOnlyPrimaryBtn,
      style
    ]}
    android_ripple={{ color: 'rgba(0,0,0,0.08)' }}
  >
    {disabled ? <ActivityIndicator color={COLORS.primaryText} /> : (
      <>
        {icon ? (
          <MaterialIcons
            name={icon}
            size={!title ? 28 : 18}
            color={title ? "#FFFFFF" : COLORS.primary}
            style={title ? { marginRight: 8 } : {}}
          />
        ) : null}
        {title ? <Text style={styles.btnTextPrimary}>{title}</Text> : null}
      </>
    )}
  </Pressable>
);

const IconButton = ({ onPress, icon, style }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed, style]}
    android_ripple={{ color: 'rgba(0,0,0,0.06)', borderless: true }}
  >
    <MaterialIcons name={icon} size={24} color={COLORS.text} />
  </Pressable>
);

const Card = ({ children, style }) => <View style={[styles.card, style]}>{children}</View>;

// --- Main Screen Component ---
const AddFriendScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [foundUser, setFoundUser] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async () => {
    if (email.trim() === '') {
        Alert.alert('Please enter an email to search.');
        return;
    }
    if (email.toLowerCase() === auth.currentUser.email) {
      Alert.alert("You cannot add yourself as a friend.");
      return;
    }
    setIsSearching(true);
    setFoundUser(null);
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', email.toLowerCase()));
    try {
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        Alert.alert('User not found.');
      } else {
        querySnapshot.forEach((doc) => {
          setFoundUser({ id: doc.id, ...doc.data() });
        });
      }
    } catch (error) {
      console.error("Error searching for user:", error);
      Alert.alert("Error", "Could not perform search.");
    } finally {
        setIsSearching(false);
    }
  };

  const handleSendRequest = async () => {
    if (!foundUser) return;
    const targetUserRef = doc(db, 'users', foundUser.id);
    try {
      await updateDoc(targetUserRef, {
        friendRequests: arrayUnion(auth.currentUser.uid)
      });
      Alert.alert("Success", `Friend request sent to ${foundUser.name || foundUser.email}!`);
      navigation.goBack();
    } catch (error) {
      console.error("Error sending friend request:", error);
      Alert.alert("Error", "Could not send friend request.");
    }
  };
  
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <IconButton icon="arrow-back" onPress={() => navigation.goBack()} />
            <Text style={styles.headerTitle}>Add Friend</Text>
          </View>

          <Card>
            <View style={styles.inputWrap}>
              <MaterialIcons name="search" size={20} color="#9CA3AF" />
              <TextInput
                placeholder="Enter email"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
            </View>
            <PrimaryButton
              title="Search"
              onPress={handleSearch}
              style={{ marginTop: 12 }}
              disabled={isSearching}
            />
          </Card>
          
          {foundUser && (
            <View>
              <Card style={styles.itemCard}>
                <View style={styles.itemLeft}>
                  <View style={[styles.avatar, styles.avatarGreen]}>
                    <Text style={styles.avatarText}>{(foundUser.name || 'U')[0]?.toUpperCase()}</Text>
                  </View>
                  <View>
                    <Text style={styles.itemTitle}>{foundUser.name || foundUser.email}</Text>
                    <Text style={styles.itemSub}>{foundUser.email}</Text>
                  </View>
                </View>
                <PrimaryButton icon="send" onPress={handleSendRequest} />
              </Card>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- Styles and Constants ---
const COLORS = {
  bg: '#F7F7FB',
  card: '#FFFFFF',
  text: '#111827',
  subtext: '#6B7280',
  border: '#E5E7EB',
  primary: '#3B82F6',
  primaryText: '#FFFFFF',
  avatarGreen: '#BBF7D0',
};

const RADIUS = 16;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 16, gap: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  itemCard: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  itemSub: { fontSize: 12, color: COLORS.subtext, marginTop: 2 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGreen: { backgroundColor: COLORS.avatarGreen },
  avatarText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    paddingVertical: 10,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  btnPrimary: { backgroundColor: COLORS.primary },
  btnDisabled: { opacity: 0.6 },
  btnPressed: { transform: [{ scale: 0.98 }] },
  btnTextPrimary: { color: COLORS.primaryText, fontWeight: '700' },
  iconOnlyPrimaryBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20, 
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});

export default AddFriendScreen;