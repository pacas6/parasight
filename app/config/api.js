import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Configure via env for device testing:
// EXPO_PUBLIC_API_BASE_URL=http://192.168.x.x:8080
// ("localhost" only works reliably on iOS Simulator)
const ENV_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

function getDevLanBaseUrl() {
  if (!__DEV__) return null;

  try {
    // Common places Expo stores the host while running in Expo Go / dev.
    const hostUri =
      Constants.expoConfig?.hostUri ||
      Constants.expoConfig?.extra?.expoClient?.hostUri ||
      Constants.manifest?.hostUri ||
      Constants.manifest?.debuggerHost ||
      Constants.manifest2?.extra?.expoClient?.hostUri;

    if (!hostUri || typeof hostUri !== 'string') return null;

    // hostUri/debuggerHost usually looks like: "192.168.1.64:19000" or "localhost:19000"
    const host = hostUri.split(':')[0];
    if (!host) return null;

    return `http://${host}:8080`;
  } catch {
    return null;
  }
}

const DEV_AUTO_BASE_URL = getDevLanBaseUrl();
export const API_BASE_URL = (ENV_BASE_URL || DEV_AUTO_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');

if (__DEV__ && !ENV_BASE_URL && DEV_AUTO_BASE_URL) {
  console.log(`[API] Auto-detected API_BASE_URL: ${API_BASE_URL}`);
}

if (__DEV__ && (API_BASE_URL.includes('localhost') || API_BASE_URL.includes('127.0.0.1'))) {
  // No device físico, "localhost" aponta para o próprio telemóvel.
  console.log(
    '[API] API_BASE_URL está em localhost. Em Expo Go num device físico, use EXPO_PUBLIC_API_BASE_URL=http://SEU_IP:8080'
  );
}

export function apiUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${clean}`;
}

export const IS_LOCALHOST = API_BASE_URL.includes('localhost') || API_BASE_URL.includes('127.0.0.1');
export const PLATFORM = Platform.OS;
