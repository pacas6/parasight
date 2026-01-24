import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

const STORAGE_KEY = 'parasight.geocode.cache.v1';

let memoryCache = null;
let loadPromise = null;

function roundCoord(n, decimals = 4) {
  const p = 10 ** decimals;
  return Math.round(n * p) / p;
}

function keyFor(latitude, longitude) {
  return `${roundCoord(latitude)}:${roundCoord(longitude)}`;
}

function compact(parts) {
  return parts
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean);
}

function uniqueKeepOrder(parts) {
  const seen = new Set();
  const out = [];
  for (const p of parts) {
    const k = p.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(p);
  }
  return out;
}

function formatPlacemark(p) {
  if (!p) return '';

  // Expo's placemark fields vary by platform.
  const line1Parts = uniqueKeepOrder(
    compact([
      p.street,
      p.name && p.name !== p.street ? p.name : '',
    ])
  );

  const cityParts = uniqueKeepOrder(
    compact([
      p.district,
      p.city,
      p.subregion,
      p.region,
    ])
  );

  const countryParts = uniqueKeepOrder(compact([p.country]));

  const line1 = line1Parts.join(' ');
  const line2 = [...cityParts, ...countryParts].join(', ');

  return compact([line1, line2]).join(' — ');
}

async function ensureLoaded() {
  if (memoryCache) return memoryCache;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      memoryCache = raw ? JSON.parse(raw) : {};
    } catch {
      memoryCache = {};
    }
    return memoryCache;
  })();

  return loadPromise;
}

async function persist() {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(memoryCache || {}));
  } catch {
    // ignore
  }
}

/**
 * Reverse geocode latitude/longitude into a human-readable address string.
 * Uses OS geocoder via expo-location and caches results (rounded to 4 decimals).
 */
export async function reverseGeocodeToText({ latitude, longitude }) {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return '';

  const cache = await ensureLoaded();
  const k = keyFor(latitude, longitude);

  if (typeof cache[k] === 'string' && cache[k]) return cache[k];

  try {
    const results = await Location.reverseGeocodeAsync({ latitude, longitude });
    const text = formatPlacemark(results?.[0] || null);

    if (text) {
      cache[k] = text;
      memoryCache = cache;
      persist();
      return text;
    }
  } catch {
    // ignore
  }

  return '';
}
