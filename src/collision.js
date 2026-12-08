import { TRAIN_H } from './config.js';

const OBS_HALF = 0.95;
const PLAYER_HALF = 0.22;

export function rampHeight(o, z) {
  const t = (o.zMax - z) / (o.zMax - o.zMin);
  return TRAIN_H * Math.min(1, Math.max(0, t));
}
function overlaps(o, x, z) {
  return Math.abs(x - o.x) < OBS_HALF + PLAYER_HALF && z - 0.3 < o.zMax && z + 0.3 > o.zMin;
}

// Oyuncunun ayaklarının altındaki zemin yüksekliği (tren üstü / rampa dahil)
export function groundHeight(obstacles, x, z, feetY) {
  let g = 0;
  for (const o of obstacles) {
    if (!overlaps(o, x, z)) continue;
    if (o.type === 'train') { if (feetY >= TRAIN_H - 0.3) g = Math.max(g, TRAIN_H); }
    else if (o.type === 'ramp') { const h = rampHeight(o, z); if (feetY >= h - 0.5) g = Math.max(g, h); }
  }
  return g;
}

// Çarpışma varsa çarpılan engeli döndürür
export function checkCrash(obstacles, p) {
  const feet = p.y; const head = p.y + p.height;
  for (const o of obstacles) {
    if (!overlaps(o, p.x, p.z)) continue;
    switch (o.type) {
      case 'barrier': if (feet < 0.85) return o; break;
      case 'overhead': if (head > 1.5 && feet < 2.6) return o; break;
      case 'train': if (feet < TRAIN_H - 0.3) return o; break;
      case 'ramp': if (feet < rampHeight(o, p.z) - 0.35) return o; break;
      default: break;
    }
  }
  return null;
}

export function overlapsSolid(obstacles, p) {
  for (const o of obstacles) if (overlaps(o, p.x, p.z) && (o.type === 'train' || o.type === 'ramp')) return true;
  return false;
}
