import { getJson } from './http';

function buildQuery(params) {
  const pairs = Object.entries(params || {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(String(k))}=${encodeURIComponent(String(v))}`);
  return pairs.length ? `?${pairs.join('&')}` : '';
}

export async function apiGetMonsters({ lat, lon, radius }) {
  const qs = buildQuery({ lat, lon, radius });
  return getJson(`/api/game/monsters${qs}`);
}

export async function apiGetHorde() {
  return getJson('/api/game/horde');
}
