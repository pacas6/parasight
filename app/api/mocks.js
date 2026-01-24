// Simple offline mocks so the APK can run without backend.
// These are only used when network requests fail.

function stripQuery(path) {
  if (!path) return '';
  const idx = path.indexOf('?');
  return idx === -1 ? path : path.slice(0, idx);
}

function normalizeBody(body) {
  // React Native FormData stores parts in a _parts array
  if (body && Array.isArray(body._parts)) {
    const obj = {};
    for (const [key, value] of body._parts) {
      // Skip file blobs, keep primitives/strings
      if (value && typeof value === 'object' && (value.uri || value.name || value.type)) {
        continue;
      }
      obj[key] = value;
    }
    return obj;
  }
  return body || {};
}

function parseQuery(path) {
  if (!path) return {};
  const idx = path.indexOf('?');
  if (idx === -1) return {};
  const query = path.slice(idx + 1);
  const params = {};
  for (const part of query.split('&')) {
    if (!part) continue;
    const [k, v] = part.split('=');
    if (!k) continue;
    params[decodeURIComponent(k)] = v ? decodeURIComponent(v) : '';
  }
  return params;
}

function mockAuthLogin(body) {
  const email = String(body?.email || '').toLowerCase();
  const base = {
    id: '11111111-1111-1111-1111-111111111111',
    username: 'joel_miller',
    email: email || 'joel@tlou.com',
    profileImageUrl:
      'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=800&q=80',
    points: 120,
    rankTitle: 'Sobrevivente 🎒',
    isLocationShared: true,
  };

  if (email.includes('ellie')) {
    return {
      ...base,
      id: '22222222-2222-2222-2222-222222222222',
      username: 'ellie_williams',
      email: 'ellie@tlou.com',
      profileImageUrl:
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
      points: 260,
      rankTitle: 'Exploradora 🧭',
    };
  }

  return base;
}

function mockLeaderboard() {
  return [
    {
      id: '22222222-2222-2222-2222-222222222222',
      username: 'ellie_williams',
      profileImageUrl:
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
      points: 260,
      rankTitle: 'Exploradora 🧭',
    },
    {
      id: '11111111-1111-1111-1111-111111111111',
      username: 'joel_miller',
      profileImageUrl:
        'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=800&q=80',
      points: 180,
      rankTitle: 'Sobrevivente 🎒',
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      username: 'tess',
      profileImageUrl:
        'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
      points: 90,
      rankTitle: 'Batedora 👣',
    },
  ];
}

const MOCK_ZONES = [
  {
    id: 'aaaa1111-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    name: 'Marquês de Pombal',
    slug: 'marques-pombal',
    radiusMeters: 2000,
    subscribers: [
      {
        id: '11111111-1111-1111-1111-111111111111',
        username: 'joel_miller',
        email: 'joel@tlou.com',
        profileImageUrl:
          'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=800&q=80',
        isLocationShared: true,
        points: 180,
        rankTitle: 'Sobrevivente 🎒',
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        username: 'ellie_williams',
        email: 'ellie@tlou.com',
        profileImageUrl:
          'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
        isLocationShared: true,
        points: 260,
        rankTitle: 'Exploradora 🧭',
      },
    ],
  },
  {
    id: 'bbbb1111-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    name: 'Alameda',
    slug: 'alameda',
    radiusMeters: 1600,
    subscribers: [],
  },
];

let MOCK_REPORTS = [
  {
    id: 'dddd1111-dddd-dddd-dddd-dddddddddddd',
    user: {
      id: '11111111-1111-1111-1111-111111111111',
      username: 'joel_miller',
      email: 'joel@tlou.com',
    },
    description: 'Encontrei um bunker seguro atrás do hotel. Tem comida.',
    type: 'SAFE_HOUSE',
    status: 'ACTIVE',
    createdAt: '2026-01-21T14:36:26.696238',
    latitude: 38.723,
    longitude: -9.151,
    s3Url:
      'https://images.unsplash.com/photo-1569336415962-a4bd9f69cd83?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'dddd2222-dddd-dddd-dddd-dddddddddddd',
    user: {
      id: '22222222-2222-2222-2222-222222222222',
      username: 'ellie_williams',
      email: 'ellie@tlou.com',
    },
    description: 'Cuidado! Túnel cheio de esporos e Clickers!',
    type: 'INFESTED',
    status: 'ACTIVE',
    createdAt: '2026-01-21T16:31:26.696238',
    latitude: 38.721,
    longitude: -9.149,
    s3Url:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80',
  },
];

const MOCK_MONSTERS = [
  { latitude: 38.7225, longitude: -9.14 },
  { latitude: 38.7232, longitude: -9.1415 },
  { latitude: 38.7213, longitude: -9.138 },
  { latitude: 38.724, longitude: -9.1422 },
];

const MOCK_HORDE = [
  {
    id: 'horde_1',
    latitude: 38.7245,
    longitude: -9.1398,
  },
];

let MOCK_MESSAGES = [
  {
    id: 'msg_1',
    content: 'Alguém ouviu aquele barulho perto da rotunda?',
    createdAt: '2026-01-21T16:26:26.696238',
    sender: {
      id: '11111111-1111-1111-1111-111111111111',
      username: 'joel_miller',
      email: 'joel@tlou.com',
    },
    recipient: null,
    zone: MOCK_ZONES[0],
  },
  {
    id: 'msg_2',
    content: 'Vi clickers a sair do metro! Atenção!',
    createdAt: '2026-01-21T17:02:10.000000',
    sender: {
      id: '22222222-2222-2222-2222-222222222222',
      username: 'ellie_williams',
      email: 'ellie@tlou.com',
    },
    recipient: null,
    zone: MOCK_ZONES[0],
  },
];

const MOCK_USER_GRID = [
  {
    id: 'grid_1',
    reportId: 'dddd1111-dddd-dddd-dddd-dddddddddddd',
    s3Url:
      'https://images.unsplash.com/photo-1569336415962-a4bd9f69cd83?auto=format&fit=crop&w=800&q=80',
    description: 'Entrada de bunker reforçada com placas de metal.',
    createdAt: '2026-01-20T10:12:00.000000',
    latitude: 38.723,
    longitude: -9.151,
    location: 'Atrás do antigo hotel em Lisboa',
  },
  {
    id: 'grid_2',
    reportId: 'dddd2222-dddd-dddd-dddd-dddddddddddd',
    s3Url:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80',
    description: 'Túnel com esporos – máscara obrigatória.',
    createdAt: '2026-01-21T16:31:26.696238',
    latitude: 38.721,
    longitude: -9.149,
    location: 'Saída do metro – atenção aos Clickers',
  },
  {
    id: 'grid_3',
    s3Url:
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=80',
    description: 'Vista da cidade do alto – zona aparentemente calma.',
    createdAt: '2026-01-22T09:45:00.000000',
    latitude: 38.7245,
    longitude: -9.1398,
    location: 'Miradouro de vigilância',
  },
];

export function getMockResponse(method, path, body) {
  const payload = normalizeBody(body);
  const query = parseQuery(path);
  const base = stripQuery(path);

  // Auth
  if (method === 'POST' && base === '/api/auth/login') {
    return mockAuthLogin(payload);
  }
  if (method === 'POST' && base === '/api/auth/register') {
    // Behave like login after register
    return mockAuthLogin(payload);
  }

  // Leaderboard
  if (method === 'GET' && base === '/api/leaderboard') {
    return mockLeaderboard();
  }

  // Zones
  if (method === 'GET' && base === '/api/zones') {
    return MOCK_ZONES;
  }

  if (base.startsWith('/api/zones/') && base.endsWith('/messages')) {
    if (method === 'GET') {
      return MOCK_MESSAGES;
    }
    if (method === 'POST') {
      // Echo a created message
      const content = String(payload?.content || payload?.message || 'Novo alerta');
      const senderId = String(
        payload?.sender?.id || payload?.senderId || payload?.userId || 'local'
      );
      const created = {
        id: `local_${Date.now()}`,
        content,
        createdAt: new Date().toISOString(),
        sender: {
          id: senderId,
          username: 'Tu',
        },
        recipient: null,
        zone: MOCK_ZONES[0],
      };

      // Acrescenta a mensagem ao histórico em memória
      MOCK_MESSAGES = [...MOCK_MESSAGES, created];
      return created;
    }
  }

  if (base.startsWith('/api/zones/') && base.endsWith('/subscribe')) {
    // Adiciona o utilizador à lista de subscritores da zona em memória
    const parts = base.split('/'); // ['', 'api', 'zones', '{zoneId}', 'subscribe']
    const zoneId = parts[3];
    const userId = String(query.userId || payload.userId || 'local');

    const zone = MOCK_ZONES.find((z) => String(z.id) === String(zoneId));
    if (zone) {
      if (!Array.isArray(zone.subscribers)) zone.subscribers = [];
      const already = zone.subscribers.some((u) => String(u.id) === String(userId));
      if (!already) {
        zone.subscribers.push({
          id: userId,
          username: 'Tu',
          email: '',
          isLocationShared: true,
          points: 0,
          rankTitle: 'Sobrevivente 🎒',
        });
      }
    }

    return { ok: true };
  }

  // Map reports
  if (method === 'GET' && base === '/api/map/reports') {
    return MOCK_REPORTS;
  }

  if (method === 'POST' && base === '/api/map/reports') {
    // Return a created report-like object and add it to the in-memory list
    const lat = Number(payload?.lat ?? payload?.latitude ?? 38.7223);
    const lon = Number(payload?.lon ?? payload?.longitude ?? -9.1393);
    const desc = String(payload?.description || 'Report criado em modo demo.');

    const created = {
      id: `report_${Date.now()}`,
      user: {
        id: String(payload?.userId || 'local'),
        username: 'Tu',
      },
      description: desc,
      type: payload?.type || 'DANGER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      latitude: lat,
      longitude: lon,
      s3Url: null,
    };

    // Coloca o novo report no topo para aparecer primeiro no feed
    MOCK_REPORTS = [created, ...MOCK_REPORTS];
    return created;
  }

  // Game monsters / horde
  if (method === 'GET' && base === '/api/game/monsters') {
    return MOCK_MONSTERS;
  }

  if (method === 'GET' && base === '/api/game/horde') {
    return MOCK_HORDE;
  }

  // User grid (galeria)
  if (method === 'GET' && base.startsWith('/api/users/') && base.endsWith('/grid')) {
    // Para já devolvemos sempre a mesma galeria; isto é suficiente para o modo demo.
    return MOCK_USER_GRID;
  }

  // Default: no mock available
  return undefined;
}
