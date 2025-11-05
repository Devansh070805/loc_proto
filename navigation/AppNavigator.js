import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Import our component
import DrawerMenuButton from '../src/components/DrawerMenuButton';

// Import existing screens
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import FriendsScreen from '../screens/FriendsScreen';
import AddFriendScreen from '../screens/AddFriendScreen';
import TimetableScreen from '../screens/TimetableScreen';

// NEW: Import the group screens
import GroupsListScreen from '../screens/GroupsListScreen';
import CreateGroupScreen from '../screens/CreateGroupScreen';
import GroupDetailScreen from '../screens/GroupDetailScreen';
import GroupChatScreen from '../screens/GroupChatScreen';


const Drawer = createDrawerNavigator();
const Stack = createNativeStackNavigator();

// FriendsStack remains the same
const FriendsStack = ({ navigation }) => (
  <Stack.Navigator>
    <Stack.Screen
      name="FriendsList"
      component={FriendsScreen}
      options={{
        title: 'My Friends',
        headerLeft: () => <DrawerMenuButton navigation={navigation} />,
      }}
    />
    <Stack.Screen
      name="AddFriend"
      component={AddFriendScreen}
      options={{ title: 'Add a Friend' }}
    />
  </Stack.Navigator>
);

// NEW: Stack navigator for all group-related screens
const GroupsStack = ({ navigation }) => (
    <Stack.Navigator>
        <Stack.Screen
            name="GroupsList"
            component={GroupsListScreen}
            options={{
                title: 'My Groups',
                headerLeft: () => <DrawerMenuButton navigation={navigation} />,
            }}
        />
        <Stack.Screen
            name="CreateGroup"
            component={CreateGroupScreen}
            options={{ title: 'Create New Group' }}
        />
        <Stack.Screen
            name="GroupDetail"
            component={GroupDetailScreen}
            // Title can be set dynamically from params in the component itself
            options={({ route }) => ({ title: route.params.groupName || 'Group Details' })}
        />
        <Stack.Screen
            name="GroupChat"
            component={GroupChatScreen}
            options={({ route }) => ({ title: route.params.groupName || 'Group Chat' })}
        />
    </Stack.Navigator>
);

// NEW: Stack navigator for Profile-related screens
const ProfileStack = ({ navigation }) => (
    <Stack.Navigator>
        <Stack.Screen
            name="ProfileMain"
            component={ProfileScreen}
            options={{
                title: 'My Profile',
                headerLeft: () => <DrawerMenuButton navigation={navigation} />,
            }}
        />
        <Stack.Screen
            name="Timetable"
            component={TimetableScreen}
            options={{ title: 'My Timetable' }}
        />
    </Stack.Navigator>
);


// MODIFIED: Main navigator with the new GroupsStack
const AppNavigator = () => {
  return (
    <Drawer.Navigator
      initialRouteName="Home"
      screenOptions={({ navigation }) => ({
        headerLeft: () => <DrawerMenuButton navigation={navigation} />,
      })}
    >
      <Drawer.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Map' }}
      />
      <Drawer.Screen
        name="FriendsStack"
        component={FriendsStack}
        options={{
          headerShown: false, // Hide drawer's header to show the stack's header
          title: 'Friends',
        }}
      />
       {/* NEW: Add the GroupsStack to the drawer */}
      <Drawer.Screen
        name="GroupsStack"
        component={GroupsStack}
        options={{
            headerShown: false, // Important: This shows the stack's header instead
            title: 'Groups' // This is the text that will appear in the drawer menu
        }}
      />
      <Drawer.Screen
        name="ProfileStack"
        component={ProfileStack}
        options={{
            headerShown: false, // Important: This shows the stack's header instead
            title: 'Profile' // This is the text that will appear in the drawer menu
        }}
      />
    </Drawer.Navigator>
  );
};

export default AppNavigator;