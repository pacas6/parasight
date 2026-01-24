#!/usr/bin/env node

const os = require('os');
const { spawn } = require('child_process');

function pickLanIPv4() {
  const nets = os.networkInterfaces();

  const preferredIfaces = ['en0', 'en1', 'eth0', 'wlan0'];

  const candidates = [];

  for (const [name, addrs] of Object.entries(nets)) {
    for (const addr of addrs || []) {
      if (addr.family !== 'IPv4') continue;
      if (addr.internal) continue;
      candidates.push({ name, address: addr.address });
    }
  }

  for (const iface of preferredIfaces) {
    const found = candidates.find((c) => c.name === iface);
    if (found) return found.address;
  }

  return candidates[0]?.address || null;
}

const ip = pickLanIPv4();
if (!ip) {
  console.error('[start:lan] Não consegui detectar um IPv4 LAN.');
  process.exit(1);
}

const apiBaseUrl = `http://${ip}:8080`;
console.log(`[start:lan] EXPO_PUBLIC_API_BASE_URL=${apiBaseUrl}`);

if (process.argv.includes('--print')) {
  process.exit(0);
}

const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const child = spawn(
  npxCmd,
  ['expo', 'start', '-c', '--lan'],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      EXPO_PUBLIC_API_BASE_URL: apiBaseUrl,
    },
  }
);

child.on('exit', (code) => process.exit(code ?? 0));
