const KEY = 'subway-runner-save-v1';
const DEFAULTS = {
  gold: 0, highScore: 0, bestDistance: 0,
  selected: 'rico', owned: ['rico'],
  upgrades: { magnet: 0, double: 0, boost: 0 },
  settings: { music: 0.5, sfx: 0.8, quality: 'auto', muted: false },
  stats: { totalCoins: 0, totalJumps: 0, totalSlides: 0, totalPowerups: 0, totalRuns: 0, totalDistance: 0, bestScore: 0, bestCoins: 0, bestDistance: 0 },
  claimed: {}
};
const listeners = new Set();

function merge(base, src) {
  const out = {};
  for (const k of Object.keys(base)) {
    const b = base[k];
    const s = src ? src[k] : undefined;
    if (Array.isArray(b)) out[k] = Array.isArray(s) ? s.slice() : b.slice();
    else if (b && typeof b === 'object') {
      if (Object.keys(b).length) out[k] = merge(b, s && typeof s === 'object' ? s : {});
      else out[k] = s && typeof s === 'object' ? { ...s } : {};
    } else out[k] = s !== undefined && typeof s === typeof b ? s : b;
  }
  return out;
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return merge(DEFAULTS, raw ? JSON.parse(raw) : {});
  } catch (e) { return merge(DEFAULTS, {}); }
}
let data = load();

export function getData() { return data; }
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* özel mod vb. */ }
  listeners.forEach((f) => f(data));
}
export function subscribe(fn) { listeners.add(fn); fn(data); return () => listeners.delete(fn); }
export function addGold(n) { data.gold += n; save(); }
export function spendGold(n) { if (data.gold < n) return false; data.gold -= n; save(); return true; }
export function resetAll() { data = merge(DEFAULTS, {}); save(); }
