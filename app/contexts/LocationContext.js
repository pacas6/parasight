import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

const LocationContext = createContext(null);

const STORAGE_KEY_LAST_LOCATION = 'parasight.location.lastKnown';

function toStored(coords) {
  if (!coords) return null;
  const { latitude, longitude } = coords;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  return {
    latitude,
    longitude,
    timestamp: Date.now(),
  };
}

export function LocationProvider({ children }) {
  const [permissionGranted, setPermissionGranted] = useState(null);
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY_LAST_LOCATION);
        if (!mounted) return;
        if (stored) {
          const parsed = JSON.parse(stored);
          if (
            typeof parsed?.latitude === 'number' &&
            typeof parsed?.longitude === 'number'
          ) {
            setCoords({ latitude: parsed.latitude, longitude: parsed.longitude });
          }
        }
      } catch {
        // ignore
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const refresh = async () => {
    setError('');

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      const granted = status === 'granted';
      setPermissionGranted(granted);

      if (!granted) {
        setLoading(false);
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const next = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      setCoords(next);
      await AsyncStorage.setItem(
        STORAGE_KEY_LAST_LOCATION,
        JSON.stringify(toStored(next))
      );
      setLoading(false);
      return next;
    } catch (e) {
      setLoading(false);
      setError('Não foi possível obter a tua localização.');
      return null;
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(
    () => ({
      permissionGranted,
      coords,
      loading,
      error,
      refresh,
    }),
    [permissionGranted, coords, loading, error]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocation deve ser usado dentro de LocationProvider');
  }
  return ctx;
}
