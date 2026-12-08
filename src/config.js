export const LANE_W = 2.4;
export const CHUNK_LEN = 72;
export const SLOT_LEN = 24;
export const ZONE_CHUNKS = 12;
export const ZONE_LEN = CHUNK_LEN * ZONE_CHUNKS;
export const AHEAD_CHUNKS = 4;

export const TRAIN_H = 2.8;
export const TRAIN_LEN = 12;
export const RAMP_LEN = 6;

export const GRAVITY = -52;
export const JUMP_V = 16;
export const BASE_SPEED = 17;
export const MAX_SPEED = 40;

export const ZONES = [
  { id: 'city', name: 'Büyük Şehir', sky: 0x4f9de6, fog: 0xbcdcf4, near: 60, far: 260, sun: 0xfff1d6, sunI: 1.6, hemiS: 0xbfdfff, hemiG: 0x77776a, hemiI: 0.95 },
  { id: 'metro', name: 'Metro İstasyonu', sky: 0x151b27, fog: 0x232c3b, near: 40, far: 200, sun: 0xcfe0ff, sunI: 0.9, hemiS: 0xc4d0ee, hemiG: 0x3a3f4a, hemiI: 0.95 },
  { id: 'industrial', name: 'Sanayi Bölgesi', sky: 0xb98a5c, fog: 0xd9b88f, near: 50, far: 240, sun: 0xffc890, sunI: 1.4, hemiS: 0xffe0b8, hemiG: 0x5e4d3c, hemiI: 0.85 },
  { id: 'tunnel', name: 'Tünel', sky: 0x05070b, fog: 0x0b0e15, near: 25, far: 160, sun: 0xffd9a0, sunI: 0.45, hemiS: 0x93a3c4, hemiG: 0x2a2a2e, hemiI: 0.75 },
  { id: 'night', name: 'Gece Şehri', sky: 0x050a22, fog: 0x121c4a, near: 40, far: 230, sun: 0x8ea8ff, sunI: 0.8, hemiS: 0x5870c4, hemiG: 0x1a2038, hemiI: 0.8 }
];

export const MISSIONS = [
  { id: 'm1', text: 'Toplam 200 altın topla', kind: 'cum', key: 'totalCoins', target: 200, reward: 100 },
  { id: 'm2', text: 'Tek koşuda 1000 m koş', kind: 'best', key: 'bestDistance', target: 1000, reward: 150 },
  { id: 'm3', text: '30 kez zıpla', kind: 'cum', key: 'totalJumps', target: 30, reward: 80 },
  { id: 'm4', text: '30 kez kay', kind: 'cum', key: 'totalSlides', target: 30, reward: 80 },
  { id: 'm5', text: '5 güçlendirme topla', kind: 'cum', key: 'totalPowerups', target: 5, reward: 120 },
  { id: 'm6', text: 'Tek koşuda 5000 puan yap', kind: 'best', key: 'bestScore', target: 5000, reward: 200 },
  { id: 'm7', text: '10 oyun oyna', kind: 'cum', key: 'totalRuns', target: 10, reward: 100 },
  { id: 'm8', text: 'Tek koşuda 100 altın topla', kind: 'best', key: 'bestCoins', target: 100, reward: 150 },
  { id: 'm9', text: 'Toplam 5000 m koş', kind: 'cum', key: 'totalDistance', target: 5000, reward: 300 }
];

export const UPGRADES = {
  magnet: { name: 'Mıknatıs Süresi', icon: '🧲', desc: 'Her seviye +2 sn', max: 5, base: 200 },
  double: { name: 'Çift Altın Süresi', icon: '✖2', desc: 'Her seviye +2 sn', max: 5, base: 250 },
  boost: { name: 'Hız Süresi', icon: '🚀', desc: 'Her seviye +0.8 sn', max: 5, base: 300 }
};
