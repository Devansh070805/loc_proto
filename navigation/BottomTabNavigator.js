// BottomTabNavigator.js

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Ionicons from '@expo/vector-icons/Ionicons';

// Import all necessary screens
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import FriendsScreen from '../screens/FriendsScreen';
import AddFriendScreen from '../screens/AddFriendScreen'; // <-- Added import
import GroupsListScreen from '../screens/GroupsListScreen';
import CreateGroupScreen from '../screens/CreateGroupScreen'; // <-- Added import
import GroupDetailScreen from '../screens/GroupDetailScreen';
import GroupChatScreen from '../screens/GroupChatScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// --- NEW: Stack for the Friends Tab ---
const FriendsStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="FriendsList" component={FriendsScreen} options={{ title: 'My Friends' }} />
    <Stack.Screen name="AddFriend" component={AddFriendScreen} options={{ title: 'Add a Friend' }} />
  </Stack.Navigator>
);

// --- NEW: Stack for the Groups Tab ---
const GroupsStack = () => (
  <Stack.Navigator>
   <Stack.Screen name="GroupsList" component={GroupsListScreen} options={{ title: 'Your Groups' }} />
    <Stack.Screen name="CreateGroup" component={CreateGroupScreen} options={{ title: 'Create New Group' }} />
    <Stack.Screen name="GroupDetail" component={GroupDetailScreen} options={({ route }) => ({ title: route.params?.groupName || 'Group Details' })} />
    <Stack.Screen name="GroupChat" component={GroupChatScreen} options={({ route }) => ({ title: route.params?.groupName || 'Group Chat' })} />
  </Stack.Navigator>
);

// --- MODIFIED: The Tab Bar now uses the stacks ---
const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = focused ? 'map' : 'map-outline';
          else if (route.name === 'GroupsStack') iconName = focused ? 'grid' : 'grid-outline';
          else if (route.name === 'FriendsStack') iconName = focused ? 'people' : 'people-outline';
          else if (route.name === 'Profile') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: 'tomato',
        tabBarInactiveTintColor: 'gray',
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Map' }}
      />
      <Tab.Screen
        name="GroupsStack" // Changed name for clarity
        component={GroupsStack}
        options={{ headerShown: false, title: 'Groups' }} // Hide tab header to show stack header
      />
      <Tab.Screen
        name="FriendsStack" // Changed name for clarity
        component={FriendsStack}
        options={{ headerShown: false, title: 'Friends' }} // Hide tab header to show stack header
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
      />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;