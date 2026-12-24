/**
 * Chess.gogo - Signaling Server
 * Dibuat oleh Samuel Alvin W
 *
 * Server ini menggantikan signaling PeerJS publik (0.peerjs.com)
 * sehingga koneksi antar perangkat di jaringan berbeda jadi lebih andal.
 *
 * Cara jalan:
 *   npm install
 *   npm start
 *
 * Deploy gratis ke: Railway / Render / Fly.io / VPS
 */

const express = require('express');
const { ExpressPeerServer } = require('peer');
const http = require('http');
const path = require('path');

const app = express();
const server = http.createServer(app);

// ====== KONFIGURASI ======
const PORT = process.env.PORT || 9000;
const HOST = '0.0.0.0';

// TURN server (opsional tapi SANGAT disarankan untuk NAT simetris)
// Isi dengan kredensial TURN Anda, atau biarkan kosong untuk pakai STUN saja
const TURN_CONFIG = {
  urls: process.env.TURN_URL || '',        // mis: turn:turn-anda.com:3478
  username: process.env.TURN_USER || '',   // mis: user
  credential: process.env.TURN_PASS || ''  // mis: pass
};

// Endpoint untuk frontend mengambil konfigurasi ICE
app.get('/ice-config', (req, res) => {
  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ];
  if (TURN_CONFIG.urls && TURN_CONFIG.username && TURN_CONFIG.credential) {
    iceServers.push(TURN_CONFIG);
  }
  res.json({ iceServers });
});

// Health check (berguna untuk Railway/Render)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'chess-gogo-signaling', time: new Date().toISOString() });
});

// Info halaman root
app.get('/', (req, res) => {
  res.json({
    name: 'Chess.gogo Signaling Server',
    author: 'Samuel Alvin W',
    version: '1.0.0',
    endpoints: {
      peerjs: '/peerjs',
      iceConfig: '/ice-config',
      health: '/health'
    },
    note: 'Taruh file index.html game Anda di folder public/ agar di-serve di sini juga.'
  });
});

// Serve file statis game (index.html) kalau ada di folder public/
app.use(express.static(path.join(__dirname, 'public')));

// ====== PEERJS SERVER ======
const peerServer = ExpressPeerServer(server, {
  debug: true,
  path: '/',
  allow_discovery: false,
  proxied: true // penting untuk Railway/Render yang pakai reverse proxy
});

app.use('/peerjs', peerServer);

// Log koneksi peer (untuk debugging)
peerServer.on('connection', (client) => {
  console.log(`[PEER] Terhubung: ${client.getId()}`);
});

peerServer.on('disconnect', (client) => {
  console.log(`[PEER] Terputus: ${client.getId()}`);
});

// ====== START SERVER ======
server.listen(PORT, HOST, () => {
  console.log('');
  console.log('♟️  Chess.gogo Signaling Server');
  console.log('   Dibuat oleh Samuel Alvin W');
  console.log('   ────────────────────────────────────');
  console.log(`   Server berjalan di port ${PORT}`);
  console.log(`   PeerJS endpoint : /peerjs`);
  console.log(`   ICE config      : /ice-config`);
  console.log(`   Health check    : /health`);
  console.log(`   TURN configured : ${TURN_CONFIG.urls ? '✅ Ya' : '❌ Tidak (hanya STUN)'}`);
  console.log('');
});
