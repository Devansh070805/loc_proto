// BottomTabNavigator.js

import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

// Import all necessary screens
import AddFriendScreen from '../screens/AddFriendScreen'; // <-- Added import
import CreateGroupScreen from '../screens/CreateGroupScreen'; // <-- Added import
import FriendRequestsScreen from '../screens/FriendRequestsScreen';
import FriendsScreen from '../screens/FriendsScreen';
import GroupChatScreen from '../screens/GroupChatScreen';
import GroupDetailScreen from '../screens/GroupDetailScreen';
import GroupInvitesScreen from '../screens/GroupInvitesScreen';
import GroupsListScreen from '../screens/GroupsListScreen';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import TimetableScreen from '../screens/TimetableScreen'; // <-- Added import
import TimetableSyncScreen from '../screens/TimetableSyncScreen'; // <-- Added import


const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const HomeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="HomeMain" component={HomeScreen} />
  </Stack.Navigator>
);

// Create a stack for the Profile screen with Timetable navigation
const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="ProfileMain" component={ProfileScreen} />
    <Stack.Screen name="Timetable" component={TimetableScreen} options={{ title: 'My Timetable', headerShown: true }} />
  </Stack.Navigator>
);


// --- NEW: Stack for the Friends Tab ---
const FriendsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="FriendsList" component={FriendsScreen} options={{ title: 'My Friends' }} />
    <Stack.Screen name="AddFriend" component={AddFriendScreen} options={{ title: 'Add a Friend' }} />
    <Stack.Screen name="FriendRequests" component={FriendRequestsScreen} options={{ title: 'Friend Requests' }}/>
  </Stack.Navigator>
);

// --- NEW: Stack for the Groups Tab ---
const GroupsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
   <Stack.Screen name="GroupsList" component={GroupsListScreen} options={{ title: 'Your Groups' }} />
    <Stack.Screen name="CreateGroup" component={CreateGroupScreen} options={{ title: 'Create New Group' }} />
    <Stack.Screen name="GroupDetail" component={GroupDetailScreen} options={({ route }) => ({ title: route.params?.groupName || 'Group Details' })} />
    <Stack.Screen name="GroupChat" component={GroupChatScreen} options={({ route }) => ({ title: route.params?.groupName || 'Group Chat' })} />
      <Stack.Screen name="GroupInvites" component={GroupInvitesScreen} options={{ title: 'Group Invites' }}/>
    <Stack.Screen name="TimetableSync" component={TimetableSyncScreen} options={{ title: 'Group Timetable Sync', headerShown: true }} />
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
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: 'gray',
      })}
    >
       <Tab.Screen
        name="Home"
        component={HomeStack} // Use HomeStack here
        options={{ headerShown: false, title: 'Map' }}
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
        component={ProfileStack} // Use ProfileStack here
        options={{ headerShown: false, title: 'Profile' }}
      />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;