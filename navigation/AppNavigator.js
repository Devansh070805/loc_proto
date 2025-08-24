import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Import our new component
import DrawerMenuButton from '../src/components/DrawerMenuButton';

import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import FriendsScreen from '../screens/FriendsScreen';
import AddFriendScreen from '../screens/AddFriendScreen';

const Drawer = createDrawerNavigator();
const Stack = createNativeStackNavigator();

// The FriendsStack remains the same, but will now use the new button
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

// This is the main navigator for the app
const AppNavigator = () => {
  return (
    <Drawer.Navigator
      initialRouteName="Home"
      // This applies our sleek, custom button to all screens in the drawer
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
          headerShown: false, // Hide the drawer's header to show the stack's header
          title: 'Friends',
        }}
      />
      <Drawer.Screen
        name="Profile"
        component={ProfileScreen}
      />
    </Drawer.Navigator>
  );
};

export default AppNavigator;