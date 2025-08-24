import React, { useState, useEffect, useRef } from 'react'; // 1. Import useRef
import { View, StyleSheet, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import MapView, { Marker, UrlTile, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import { db, auth } from '../firebaseConfig';
import { doc, onSnapshot, collection, query, where, updateDoc, serverTimestamp } from 'firebase/firestore';
import { MaterialIcons } from '@expo/vector-icons'; // 2. Import an icon library

const HomeScreen = ({ navigation }) => {
  const [myLocation, setMyLocation] = useState(null);
  const [friends, setFriends] = useState([]);
  const currentUser = auth.currentUser;
  const mapRef = useRef(null); // 3. Create a ref for the MapView

  // ... (All of your existing useEffect hooks remain the same) ...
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


  // 4. Create the function to re-center the map
  const goToMyLocation = async () => {
    const location = await Location.getCurrentPositionAsync({});
    setMyLocation(location.coords);
    mapRef.current.animateToRegion({
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    }, 1000); // Animate over 1 second
  };


  if (!myLocation) {
    return <View style={styles.container}><ActivityIndicator size="large" color="#0000ff" /></View>;
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef} // 5. Assign the ref to the MapView
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        mapType="none"
        initialRegion={{
          latitude: myLocation.latitude,
          longitude: myLocation.longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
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

      {/* 6. Add the new button */}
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
    // 7. Add styles for the new button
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