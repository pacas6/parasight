import { getJson } from './http';

export async function apiGetUserGrid({ userId }) {
  if (!userId) throw new Error('userId é obrigatório.');
  return getJson(`/api/users/${encodeURIComponent(String(userId))}/grid`);
}
