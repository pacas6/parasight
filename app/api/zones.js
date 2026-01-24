import { getJson, postJson } from './http';

function buildQuery(params) {
  const pairs = Object.entries(params || {})
    .filter(([, v]) => v !== undefined && v !== null && String(v).length > 0)
    .map(([k, v]) => `${encodeURIComponent(String(k))}=${encodeURIComponent(String(v))}`);
  return pairs.length ? `?${pairs.join('&')}` : '';
}

export async function apiGetZones() {
  return getJson('/api/zones');
}

export async function apiSubscribeToZone({ zoneId, userId }) {
  const qs = buildQuery({ userId });
  return postJson(`/api/zones/${encodeURIComponent(zoneId)}/subscribe${qs}`, {});
}

export async function apiGetZoneMessages({ zoneId, userId } = {}) {
  const qs = buildQuery({ userId });
  return getJson(`/api/zones/${encodeURIComponent(zoneId)}/messages${qs}`);
}

export async function apiSendZoneMessage({ zoneId, userId, message }) {
  const content = String(message ?? '');
  const senderId = String(userId ?? '').trim();

  if (!senderId.trim()) {
    throw new Error('Sender ID é obrigatório (user.id em falta).');
  }

  // Spring controller currently requires senderId; safest is query param.
  const qs = buildQuery({ senderId, userId: senderId, sender_id: senderId });
  const path = `/api/zones/${encodeURIComponent(zoneId)}/messages${qs}`;

  // Try the documented contract first.
  try {
    return await postJson(path, {
      content,
      // Provide in both nested and flat shapes.
      sender: { id: senderId },
      senderId,
      userId: senderId,
    });
  } catch (err) {
    const status = err?.status;

    // Only retry on validation-style failures.
    if (status !== 400 && status !== 422) throw err;

    // Some backends expect a flatter DTO (senderId/userId instead of nested sender.id).
    const fallbacks = [
      { content, senderId },
      { content, userId: senderId },
      { message: content, senderId },
      { message: content, userId: senderId },
    ];

    let last = err;
    for (const body of fallbacks) {
      try {
        return await postJson(path, body);
      } catch (e) {
        last = e;
      }
    }
    throw last;
  }
}
