import { getJson } from './http';

export async function apiGetLeaderboard() {
  return getJson('/api/leaderboard');
}
