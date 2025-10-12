// import * as Notifications from 'expo-notifications';
// import { Platform } from 'react-native';
// import { doc, updateDoc } from 'firebase/firestore';
// import { db } from '../firebaseConfig';
// import Constants from "expo-constants"; // Import Constants

// Notifications.setNotificationHandler({
//   handleNotification: async () => ({
//     shouldShowAlert: true,
//     shouldPlaySound: false,
//     shouldSetBadge: false,
//   }),
// });

// export const registerForPushNotificationsAsync = async (user) => {
//   let token;
//   if (Platform.OS === 'android') {
//     await Notifications.setNotificationChannelAsync('default', {
//       name: 'default',
//       importance: Notifications.AndroidImportance.MAX,
//       vibrationPattern: [0, 250, 250, 250],
//       lightColor: '#FF231F7C',
//     });
//   }

//   const { status: existingStatus } = await Notifications.getPermissionsAsync();
//   let finalStatus = existingStatus;
//   if (existingStatus !== 'granted') {
//     const { status } = await Notifications.requestPermissionsAsync();
//     finalStatus = status;
//   }
//   if (finalStatus !== 'granted') {
//     alert('Failed to get push token for push notification!');
//     return;
//   }

//   // Get the Project ID from Expo's constants
//   const projectId = Constants.expoConfig.extra.eas.projectId;
//   token = (await Notifications.getExpoPushTokenAsync({
//     projectId: projectId,
//   })).data;

//   console.log("Expo Push Token:", token);

//   // If we get a token and have a user, save it to their Firestore document
//   if (token && user) {
//     const userRef = doc(db, 'users', user.uid);
//     await updateDoc(userRef, { pushToken: token });
//   }

//   return token;
// };