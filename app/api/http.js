import { apiUrl } from '../config/api';
import { getMockResponse } from './mocks';

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function getJson(path) {
  let response;
  try {
    response = await fetch(apiUrl(path), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch (e) {
    const mock = getMockResponse('GET', path);
    if (mock !== undefined) return mock;

    const url = apiUrl(path);
    const msg =
      `Falha de rede ao chamar ${url}. ` +
      'Se estiveres no Expo Go num telemóvel físico, "localhost" não aponta para o teu PC. ' +
      'Define EXPO_PUBLIC_API_BASE_URL=http://SEU_IP:8080 e reinicia o Expo.';
    const err = new Error(msg);
    err.cause = e;
    throw err;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const message = (data && (data.message || data.error)) || 'Pedido falhou.';
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export async function postJson(path, body) {
  // Remove null/undefined values from body to avoid sending null for primitives
  function clean(obj) {
    if (obj === null || obj === undefined) return undefined;
    if (Array.isArray(obj)) return obj.map((v) => clean(v)).filter((v) => v !== undefined);
    if (typeof obj === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(obj)) {
        const c = clean(v);
        if (c !== undefined) out[k] = c;
      }
      return out;
    }
    return obj;
  }

  const sanitized = clean(body ?? {});

  let response;
  try {
    // Debug: log outgoing JSON to help diagnose server-side parse errors
    if (__DEV__) {
      try {
        // eslint-disable-next-line no-console
        console.log('[HTTP POST]', apiUrl(path), JSON.stringify(sanitized));
      } catch {}
    }
    response = await fetch(apiUrl(path), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(sanitized ?? {}),
    });
  } catch (e) {
    const mock = getMockResponse('POST', path, body);
    if (mock !== undefined) return mock;

    const url = apiUrl(path);
    const msg =
      `Falha de rede ao chamar ${url}. ` +
      'Se estiveres no Expo Go num telemóvel físico, "localhost" não aponta para o teu PC. ' +
      'Define EXPO_PUBLIC_API_BASE_URL=http://SEU_IP:8080 e reinicia o Expo.';
    const err = new Error(msg);
    err.cause = e;
    throw err;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const message = (data && (data.message || data.error)) || 'Pedido falhou.';
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export async function postFormData(path, formData) {
  let response;
  try {
    response = await fetch(apiUrl(path), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        // NOTE: do not set Content-Type for FormData in React Native
      },
      body: formData,
    });
  } catch (e) {
    const mock = getMockResponse('POST', path, formData);
    if (mock !== undefined) return mock;

    const url = apiUrl(path);
    const msg =
      `Falha de rede ao chamar ${url}. ` +
      'Se estiveres no Expo Go num telemóvel físico, "localhost" não aponta para o teu PC. ' +
      'Define EXPO_PUBLIC_API_BASE_URL=http://SEU_IP:8080 e reinicia o Expo.';
    const err = new Error(msg);
    err.cause = e;
    throw err;
  }

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const message = (data && (data.message || data.error)) || 'Pedido falhou.';
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
