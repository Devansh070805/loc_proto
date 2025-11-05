// utils/encryption.js
// Better encryption utility for production use

import CryptoJS from 'crypto-js';

// Generate a consistent key from groupId and user context
const generateKey = (groupId) => {
  // Use groupId as base key (in production, use a more secure approach)
  return CryptoJS.SHA256(groupId).toString();
};

// Encrypt message using AES
export const encryptMessage = (message, groupId) => {
  try {
    const key = generateKey(groupId);
    const encrypted = CryptoJS.AES.encrypt(message, key).toString();
    return encrypted;
  } catch (error) {
    console.error('Encryption failed:', error);
    return message; // Fallback to plain text if encryption fails
  }
};

// Decrypt message using AES
export const decryptMessage = (encryptedMessage, groupId) => {
  try {
    const key = generateKey(groupId);
    const decryptedBytes = CryptoJS.AES.decrypt(encryptedMessage, key);
    const decryptedMessage = decryptedBytes.toString(CryptoJS.enc.Utf8);
    return decryptedMessage || '[Encrypted Message]';
  } catch (error) {
    console.error('Decryption failed:', error);
    return '[Encrypted Message]';
  }
};

// Simple XOR encryption (fallback for current implementation)
export const simpleEncrypt = (message, groupId) => {
  const key = groupId.split('').map(char => char.charCodeAt(0));
  const encrypted = message.split('').map((char, index) => {
    const keyChar = key[index % key.length];
    return String.fromCharCode(char.charCodeAt(0) ^ keyChar);
  }).join('');
  return btoa(encrypted);
};

export const simpleDecrypt = (encryptedMessage, groupId) => {
  try {
    const encrypted = atob(encryptedMessage);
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