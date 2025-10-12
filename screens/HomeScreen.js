// HomeScreen.js (recenter fixed with animateCamera)

import { MaterialIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, UrlTile } from 'react-native-maps';
import { auth, db } from '../firebaseConfig';

const HomeScreen = ({ navigation }) => {
  const [myLocation, setMyLocation] = useState(null);
  const [friends, setFriends] = useState([]);
  const [isMapReady, setIsMapReady] = useState(false);
  const [currentRegion, setCurrentRegion] = useState(null);

  const currentUser = auth.currentUser;
  const mapRef = useRef(null);

  // Request location & update Firestore with lastLocation
  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission to access location was denied');
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      setMyLocation(location.coords);
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        lastLocation: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          timestamp: serverTimestamp(),
        },
      });
    })();
  }, [currentUser]);

  // Listen for pings to refresh lastLocation
  useEffect(() => {
    if (!currentUser) return;
    const pingsQuery = query(
      collection(db, 'pings'),
      where('to', '==', currentUser.uid)
    );
    const unsubscribePings = onSnapshot(pingsQuery, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          (async () => {
            const location = await Location.getCurrentPositionAsync({});
            const userRef = doc(db, 'users', currentUser.uid);
            await updateDoc(userRef, {
              lastLocation: {
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                timestamp: serverTimestamp(),
              },
            });
          })();
        }
      });
    });
    return () => unsubscribePings();
  }, [currentUser]);

  // Load friends list and subscribe to their updates
  useEffect(() => {
    if (!currentUser) return;
    const userRef = doc(db, 'users', currentUser.uid);
    const unsubscribeUserDoc = onSnapshot(userRef, (userDoc) => {
      if (!userDoc.exists()) return;
      const userData = userDoc.data();
      const friendUIDs = (userData.friends || []).filter((uid) => uid);
      if (friendUIDs.length > 0) {
        const friendsQuery = query(
          collection(db, 'users'),
          where('__name__', 'in', friendUIDs)
        );
        const unsubscribeFriends = onSnapshot(friendsQuery, (querySnapshot) => {
          const friendsData = querySnapshot.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));
          setFriends(friendsData);
        });
        return () => unsubscribeFriends();
      } else {
        setFriends([]);
      }
    });
    return () => unsubscribeUserDoc();
  }, [currentUser]);

  // Center map when ready & we have a location
  useEffect(() => {
    if (isMapReady && myLocation && mapRef.current) {
      const initialRegion = {
        latitude: myLocation.latitude,
        longitude: myLocation.longitude,
        latitudeDelta: 0.008,
        longitudeDelta: 0.001,
      };
      mapRef.current.animateToRegion(initialRegion, 1000);
      setCurrentRegion(initialRegion);
    }
  }, [isMapReady, myLocation]);

  // ✅ Recenter fix: use camera API (more reliable on Android), preserve current zoom
  const goToMyLocation = async () => {
    try {
      if (!isMapReady || !mapRef.current) return;

      let coords = myLocation;
      if (!coords) {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        coords = loc.coords;
        setMyLocation(coords);
      }

      // Prefer camera-based animation if available
      if (mapRef.current.getCamera && mapRef.current.animateCamera) {
        const cam = await mapRef.current.getCamera();
        await mapRef.current.animateCamera(
          {
            ...cam,
            center: { latitude: coords.latitude, longitude: coords.longitude },
          },
          { duration: 700 }
        );
      } else {
        const latitudeDelta = currentRegion?.latitudeDelta ?? 0.02;
        const longitudeDelta = currentRegion?.longitudeDelta ?? 0.01;
        mapRef.current.animateToRegion(
          {
            latitude: coords.latitude,
            longitude: coords.longitude,
            latitudeDelta,
            longitudeDelta,
          },
          700
        );
      }
    } catch (e) {
      console.warn('recenter error', e);
    }
  };

  // Zoom controls (no TS types in JS)
  const handleZoom = (factor) => {
    if (!mapRef.current || !currentRegion) return;
    const newRegion = {
      ...currentRegion,
      latitudeDelta: Math.max(currentRegion.latitudeDelta * factor, 0.0005),
      longitudeDelta: Math.max(currentRegion.longitudeDelta * factor, 0.0005),
    };
    mapRef.current.animateToRegion(newRegion, 250);
    setCurrentRegion(newRegion);
  };

  if (!myLocation) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={(ref) => {
          mapRef.current = ref;
        }}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        mapType="none"
        onMapReady={() => setIsMapReady(true)}
        onRegionChangeComplete={(region) => setCurrentRegion(region)}
      >
        <UrlTile
          urlTemplate="https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=Lf78y5YaWs89L4kzlkLd"
          maximumZ={19}
        />

        <Marker coordinate={myLocation} title="Your Location" pinColor="blue" />

        {friends.map((friend) =>
          friend.lastLocation ? (
            <Marker
              key={friend.id}
              coordinate={{
                latitude: friend.lastLocation.latitude,
                longitude: friend.lastLocation.longitude,
              }}
              title={friend.name || friend.email}
              description={`Last seen: ${
                friend.lastLocation.timestamp
                  ? new Date(
                      friend.lastLocation.timestamp.seconds * 1000
                    ).toLocaleTimeString()
                  : 'N/A'
              }`}
            />
          ) : null
        )}
      </MapView>

      {/* Floating overlay controls */}
      <View pointerEvents="box-none" style={styles.overlay}>
        {/* Zoom stack */}
        <View style={styles.fabStack}>
          <Pressable
            onPress={() => handleZoom(0.5)}
            android_ripple={{ color: 'rgba(0,0,0,0.08)', borderless: false }}
            style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Zoom in"
          >
            <MaterialIcons name="add" size={26} color="#111827" />
          </Pressable>

          <View style={styles.fabDivider} />

          <Pressable
            onPress={() => handleZoom(2)}
            android_ripple={{ color: 'rgba(0,0,0,0.08)', borderless: false }}
            style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Zoom out"
          >
            <MaterialIcons name="remove" size={26} color="#111827" />
          </Pressable>
        </View>

        {/* Recenter button */}
        <Pressable
          onPress={goToMyLocation}
          android_ripple={{ color: 'rgba(0,0,0,0.08)', borderless: false }}
          style={({ pressed }) => [styles.recenterFab, pressed && styles.fabPressed]}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Recenter on my location"
          testID="recenterButton"
        >
          <MaterialIcons name="my-location" size={22} color="#111827" />
        </Pressable>
      </View>
    </View>
  );
};

const GLASS = 'rgba(255,255,255,0.9)';
const SHADOW = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.15,
  shadowRadius: 12,
  elevation: 10,
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  map: { flex: 1 },

  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: 16,
  },

  // Zoom control stack
  fabStack: {
    backgroundColor: GLASS,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 12,
    ...SHADOW,
  },
  fab: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(0,0,0,0.08)',
    marginHorizontal: 8,
  },

  // Recenter FAB
  recenterFab: {
    backgroundColor: GLASS,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
    ...SHADOW,
  },

  fabPressed: {
    opacity: Platform.OS === 'ios' ? 0.85 : 1,
    transform: [{ scale: 0.98 }],
  },
});

export default HomeScreen;
