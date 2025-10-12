import { StyleSheet, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';

export default function App() {
  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: 30.3398, // Centered on Patiala
          longitude: 76.3869,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // This is the most critical part. It MUST be flex: 1.
    flex: 1,
  },
  map: {
    // This makes the map fill its container.
    width: '100%',
    height: '100%',
  },
});