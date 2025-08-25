import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import MapView, { Marker, UrlTile, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import { db, auth } from '../firebaseConfig';
import { doc, onSnapshot, collection, query, where, updateDoc, serverTimestamp } from 'firebase/firestore';
import { MaterialIcons } from '@expo/vector-icons';

const HomeScreen = ({ navigation }) => {
  const [myLocation, setMyLocation] = useState(null);
  const [friends, setFriends] = useState([]);
  const [isMapReady, setIsMapReady] = useState(false); // New state to track if map is loaded
  const currentUser = auth.currentUser;
  const mapRef = useRef(null);

  // --- All existing useEffect hooks remain the same ---
  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission to access location was denied');
        return;
      }
      let location = await Location.getCurrentPositionAsync({});
      setMyLocation(location.coords);
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        lastLocation: { latitude: location.coords.latitude, longitude: location.coords.longitude, timestamp: serverTimestamp() }
      });
    })();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const pingsQuery = query(collection(db, 'pings'), where('to', '==', currentUser.uid));
    const unsubscribePings = onSnapshot(pingsQuery, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          (async () => {
            let location = await Location.getCurrentPositionAsync({});
            const userRef = doc(db, 'users', currentUser.uid);
            await updateDoc(userRef, {
              lastLocation: { latitude: location.coords.latitude, longitude: location.coords.longitude, timestamp: serverTimestamp() }
            });
          })();
        }
      });
    });
    return () => unsubscribePings();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const userRef = doc(db, 'users', currentUser.uid);
    const unsubscribeUserDoc = onSnapshot(userRef, (userDoc) => {
      if (!userDoc.exists()) return;
      const userData = userDoc.data();
      const friendUIDs = (userData.friends || []).filter(uid => uid);
      if (friendUIDs.length > 0) {
        const friendsQuery = query(collection(db, 'users'), where('__name__', 'in', friendUIDs));
        const unsubscribeFriends = onSnapshot(friendsQuery, (querySnapshot) => {
          const friendsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setFriends(friendsData);
        });
        return () => unsubscribeFriends();
      } else {
        setFriends([]);
      }
    });
    return () => unsubscribeUserDoc();
  }, [currentUser]);

  // --- NEW useEffect to handle initial map animation ---
  useEffect(() => {
    // Check if the map is ready and we have the user's location
    if (isMapReady && myLocation && mapRef.current) {
      // Animate to the user's location once, when the component loads
      mapRef.current.animateToRegion({
        latitude: myLocation.latitude,
        longitude: myLocation.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      }, 1000);
    }
  }, [isMapReady, myLocation]); // This effect runs when the map becomes ready OR when the location is found

  const goToMyLocation = async () => {
    const location = await Location.getCurrentPositionAsync({});
    setMyLocation(location.coords);
    if (mapRef.current) { // Add a check to ensure mapRef is available
        mapRef.current.animateToRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
        }, 1000);
    }
  };

  if (!myLocation) {
    return <View style={styles.container}><ActivityIndicator size="large" color="#0000ff" /></View>;
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        mapType="none"
        // We remove initialRegion and use onMapReady instead
        onMapReady={() => setIsMapReady(true)}
      >
        <UrlTile
          urlTemplate="https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=Lf78y5YaWs89L4kzlkLd"
          maximumZ={19}
        />
        <Marker coordinate={myLocation} title="Your Location" pinColor="blue" />
        {friends.map(friend =>
          friend.lastLocation ? (
            <Marker
              key={friend.id}
              coordinate={{
                latitude: friend.lastLocation.latitude,
                longitude: friend.lastLocation.longitude,
              }}
              title={friend.name || friend.email}
              description={`Last seen: ${friend.lastLocation.timestamp ? new Date(friend.lastLocation.timestamp.seconds * 1000).toLocaleTimeString() : 'N/A'}`}
            />
          ) : null
        )}
      </MapView>

      <TouchableOpacity style={styles.recenterButton} onPress={goToMyLocation}>
        <MaterialIcons name="my-location" size={24} color="black" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    map: {
      width: '100%',
      height: '100%',
    },
    recenterButton: {
      position: 'absolute',
      bottom: 30,
      right: 20,
      backgroundColor: 'white',
      borderRadius: 50,
      padding: 15,
      elevation: 5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },
});

export default HomeScreen;