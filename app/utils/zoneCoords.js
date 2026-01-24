import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

const STORAGE_PREFIX = 'parasight.zoneCoords.v1.';

function pickCoordsFromZone(zone) {
  const z = zone || {};

  const lat =
    (typeof z?.latitude === 'number' ? z.latitude : null) ??
    (typeof z?.lat === 'number' ? z.lat : null) ??
    (typeof z?.center?.latitude === 'number' ? z.center.latitude : null) ??
    (typeof z?.coords?.latitude === 'number' ? z.coords.latitude : null);

  const lon =
    (typeof z?.longitude === 'number' ? z.longitude : null) ??
    (typeof z?.lon === 'number' ? z.lon : null) ??
    (typeof z?.center?.longitude === 'number' ? z.center.longitude : null) ??
    (typeof z?.coords?.longitude === 'number' ? z.coords.longitude : null);

  if (typeof lat === 'number' && typeof lon === 'number') {
    return { latitude: lat, longitude: lon };
  }

  return null;
}

function storageKeyForZoneId(zoneId) {
  return `${STORAGE_PREFIX}${String(zoneId || 'unknown')}`;
}

export async function resolveZoneCoords(zone) {
  const direct = pickCoordsFromZone(zone);
  if (direct) return direct;

  const zoneId = zone?.id || zone?._id || zone?.zoneId;
  const key = storageKeyForZoneId(zoneId || zone?.name || zone?.slug);

  try {
    const stored = await AsyncStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (typeof parsed?.latitude === 'number' && typeof parsed?.longitude === 'number') {
        return { latitude: parsed.latitude, longitude: parsed.longitude };
      }
    }
  } catch {
    // ignore cache read issues
  }

  const query = String(zone?.name || zone?.slug || '').trim();
  if (!query) return null;

  try {
    const results = await Location.geocodeAsync(query);
    const first = results?.[0];
    if (typeof first?.latitude === 'number' && typeof first?.longitude === 'number') {
      const resolved = { latitude: first.latitude, longitude: first.longitude };
      try {
        await AsyncStorage.setItem(key, JSON.stringify({ ...resolved, ts: Date.now() }));
      } catch {
        // ignore cache write issues
      }
      return resolved;
    }
  } catch {
    // geocode failed
  }

  return null;
}
