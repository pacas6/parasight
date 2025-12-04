import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import MapView, { Marker, Circle, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';

const ZONE_RADIUS_METERS = 3000; // ~3 km de raio por zona
const ZONE_DISTANCE_KM = 10; // centros a ~10 km do utilizador

const MapScreen = () => {
  const [permissionGranted, setPermissionGranted] = useState(null);
  const [region, setRegion] = useState(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      const granted = status === 'granted';
      setPermissionGranted(granted);

      if (granted) {
        const location = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = location.coords;
        setRegion({
          latitude,
          longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        });
      }
    })();
  }, []);

  // ⏳ Enquanto ainda carrega a permissão ou a localização
  if (permissionGranted === null || (permissionGranted && !region)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#000" />
        <Text>A verificar permissões...</Text>
      </View>
    );
  }

  // ❌ Caso o utilizador negue a permissão
  if (!permissionGranted) {
    return (
      <View style={styles.center}>
        <Text>Precisamos da sua permissão para mostrar o mapa.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        showsUserLocation
        initialRegion={region}
      >
        {region && (
          <>
            <Marker
              coordinate={{ latitude: region.latitude, longitude: region.longitude }}
              title="Você está aqui"
            />
            {(() => {
              const kmToLatDelta = ZONE_DISTANCE_KM / 111; // ~111km por grau de latitude
              const kmToLonDelta = ZONE_DISTANCE_KM / (111 * Math.cos((region.latitude * Math.PI) / 180));

              const zones = [
                { id: 'north', latitude: region.latitude + kmToLatDelta, longitude: region.longitude },
                { id: 'south', latitude: region.latitude - kmToLatDelta, longitude: region.longitude },
                { id: 'east',  latitude: region.latitude, longitude: region.longitude + kmToLonDelta },
                { id: 'west',  latitude: region.latitude, longitude: region.longitude - kmToLonDelta },
              ];

              return zones.map((zone) => (
                <Circle
                  key={zone.id}
                  center={{ latitude: zone.latitude, longitude: zone.longitude }}
                  radius={ZONE_RADIUS_METERS}
                  strokeColor="rgba(139, 69, 19, 0.6)"
                  fillColor="rgba(139, 69, 19, 0.25)"
                />
              ));
            })()}
          </>
        )}
      </MapView>
    </View>
  );
};

export default MapScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
