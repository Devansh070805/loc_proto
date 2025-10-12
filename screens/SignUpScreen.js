// screens/SignUpScreen.js

import { MaterialIcons } from '@expo/vector-icons';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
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

const SignUpScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = () => {
    if (name === '' || email === '' || password === '') {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }
    setLoading(true);
    createUserWithEmailAndPassword(auth, email, password)
      .then(userCredentials => {
        const user = userCredentials.user;
        const userDocRef = doc(db, "users", user.uid);
        return setDoc(userDocRef, {
          uid: user.uid, name: name, email: email.toLowerCase(), createdAt: serverTimestamp(),
          groups: [], groupInvites: [], friends: [], friendRequests: [],
        });
      })
      .catch(error => Alert.alert("Sign Up Error", error.message))
      .finally(() => setLoading(false));
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          <Text style={styles.headerTitle}>Create Account</Text>
          <Text style={styles.subtitle}>Join the community!</Text>

          <View style={styles.form}>
            <View style={styles.inputWrap}>
              <MaterialIcons name="person-outline" size={20} color="#6B7280" />
              <TextInput
                placeholder="Full Name" placeholderTextColor="#6B7280"
                value={name} onChangeText={setName} style={styles.input}
              />
            </View>
            <View style={styles.inputWrap}>
              <MaterialIcons name="mail-outline" size={20} color="#6B7280" />
              <TextInput
                placeholder="Email" placeholderTextColor="#6B7280"
                value={email} onChangeText={setEmail} style={styles.input}
                autoCapitalize="none" keyboardType="email-address"
              />
            </View>
            <View style={styles.inputWrap}>
              <MaterialIcons name="lock-outline" size={20} color="#6B7280" />
              <TextInput
                placeholder="Password" placeholderTextColor="#6B7280"
                value={password} onChangeText={setPassword} style={styles.input} secureTextEntry
              />
            </View>
            <Pressable
              onPress={handleSignUp} disabled={loading}
              style={({ pressed }) => [styles.btn, styles.btnPrimary, loading && styles.btnDisabled, pressed && styles.btnPressed]}
            >
              {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnTextPrimary}>Register</Text>}
            </Pressable>
          </View>
          
          <Pressable onPress={() => navigation.goBack()}>
            <Text style={styles.loginText}>Already have an account? <Text style={{fontWeight: 'bold', color: '#3B82F6'}}>Log in</Text></Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F7FB' },
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 20 },
  headerTitle: { fontSize: 32, fontWeight: 'bold', color: '#111827', textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#6B7280', textAlign: 'center', marginBottom: 20 },
  form: { gap: 16 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12,
    paddingHorizontal: 14, gap: 10, borderWidth: 1, borderColor: '#E5E7EB',
  },
  input: { flex: 1, color: '#111827', fontSize: 16, paddingVertical: 12 },
  loginText: { color: '#6B7280', textAlign: 'center', marginTop: 20, fontSize: 14 },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 12,
    paddingVertical: 12, minHeight: 48,
  },
  btnPrimary: { backgroundColor: '#3B82F6' },
  btnDisabled: { opacity: 0.6 },
  btnPressed: { transform: [{ scale: 0.98 }] },
  btnTextPrimary: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});

export default SignUpScreen;