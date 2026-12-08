import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LANE_W, CHUNK_LEN as L, SLOT_LEN, ZONE_CHUNKS, ZONE_LEN, AHEAD_CHUNKS, TRAIN_H, TRAIN_LEN, RAMP_LEN, ZONES } from './config.js';
import { ObstaclePool, createTrainGroup } from './obstacles.js';

const R = (a, b) => a + Math.random() * (b - a);
const RI = (a, b) => Math.floor(R(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

function ctex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// UV'leri boyuta göre ölçekli kutu (pencere dokusu gerilmesin)
function tbox(w, h, d, S) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / S, uv.getY(k) * dims[f][1] / S);
  }
  return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);

class Merger {
  constructor() { this.m = new Map(); }
  add(mat, geo, x, y, z) {
    geo.translate(x, y, z);
    if (!this.m.has(mat)) this.m.set(mat, []);
    this.m.get(mat).push(geo);
  }
  build(group) {
    for (const [mat, list] of this.m) {
      const g = mergeGeometries(list, false); list.forEach((x) => x.dispose());
      if (!g) continue;
      const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; group.add(mesh);
    }
  }
}

let MT = null;
function mats() {
  if (MT) return MT;
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const win = (wall, glass, night) => ctex(128, 128, (g) => {
    g.fillStyle = wall; g.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = 10 + c * 60, y = 10 + r * 60;
      if (night) {
        g.fillStyle = Math.random() < 0.55 ? pick(['#ffd98a', '#ffe9b0', '#9fd3ff', '#ffb6e6']) : '#0b1024';
      } else g.fillStyle = glass;
      g.fillRect(x, y, 44, 44);
      if (!night) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y, 44, 10); }
    }
  });
  const m = { day: [], night: [], ind: [] };
  ['#c9ced6', '#b89f8d', '#8f9bb0', '#a7b7a0'].forEach((w) => m.day.push(lam({ map: win(w, '#3d5a7a', false) })));
  ['#1a2142', '#241b3a', '#162235'].forEach((w) => m.night.push(lam({ map: win(w, '', true), emissive: 0xffffff, emissiveIntensity: 1 })));
  m.night.forEach((x) => { x.emissiveMap = x.map; });
  ['#9a9a92', '#8a8f96', '#a89a86'].forEach((w) => m.ind.push(lam({ map: win(w, '#2a3138', false) })));
  m.ballast = lam({ map: ctex(128, 128, (g) => {
    g.fillStyle = '#6d675f'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${RI(60, 140)},${RI(60, 130)},${RI(55, 120)},.8)`; g.fillRect(RI(0, 127), RI(0, 127), 2, 2); }
    g.fillStyle = '#4b3b2c'; g.fillRect(0, 50, 128, 26);
    g.fillStyle = '#5a4838'; g.fillRect(0, 54, 128, 4);
  }) });
  m.ground = lam({ map: ctex(64, 64, (g) => { g.fillStyle = '#4a4d52'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${R(0.02, 0.08)})`; g.fillRect(RI(0, 63), RI(0, 63), 2, 2); } }) });
  m.side = lam({ map: ctex(64, 64, (g) => { g.fillStyle = '#9a9a96'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#7d7d79'; g.strokeRect(0, 0, 64, 64); }) });
  m.road = lam({ color: 0x2b2d31 });
  m.line = lam({ color: 0xe8d44d });
  m.rail = new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.8, roughness: 0.35 });
  m.concrete = lam({ map: ctex(64, 64, (g) => { g.fillStyle = '#8c8f93'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(0,0,0,.18)'; g.strokeRect(0, 0, 64, 64); for (let i = 0; i < 100; i++) { g.fillStyle = `rgba(0,0,0,${R(0.02, 0.08)})`; g.fillRect(RI(0, 63), RI(0, 63), 2, 2); } }) });
  m.tile = lam({ map: ctex(64, 64, (g) => { g.fillStyle = '#d7e3e6'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#9db4ba'; g.lineWidth = 2; g.strokeRect(1, 1, 62, 62); g.fillStyle = '#2f8f9d'; g.fillRect(0, 44, 64, 10); }) });
  m.platform = lam({ map: ctex(64, 64, (g) => { g.fillStyle = '#b4b8bd'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#8f949a'; g.strokeRect(0, 0, 64, 64); }) });
  m.yellow = lam({ color: 0xf2c200 });
  m.dark = lam({ color: 0x22262c });
  m.metal = lam({ color: 0x6c747c });
  m.warehouse = lam({ map: ctex(64, 64, (g) => { g.fillStyle = '#8a9096'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#767c82'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 64); }) });
  m.pipe = lam({ color: 0x9e5a3c });
  m.chimney = lam({ color: 0xb0b0a8 });
  m.red = lam({ color: 0xc62828 });
  m.cont = [0xc0392b, 0x2471a3, 0x27ae60, 0xd68910].map((c) => lam({ color: c }));
  m.glow = new THREE.MeshBasicMaterial({ color: 0xfff2c8 });
  m.glowOr = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  m.neon = [0xff2d95, 0x22e6ff, 0x9d4dff, 0x66ff66].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  m.lampDay = lam({ color: 0xd0d0d0 });
  m.tunnel = lam({ map: ctex(64, 64, (g) => { g.fillStyle = '#5b5e63'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeRect(0, 0, 64, 64); for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(0,0,0,${R(0.03, 0.1)})`; g.fillRect(RI(0, 63), RI(0, 63), 2, 2); } }) });
  m.turbine = lam({ color: 0xeeeeee });
  m.carMat = [0xd32f2f, 0x1976d2, 0xfbc02d, 0xeeeeee, 0x388e3c].map((c) => lam({ color: c, vertexColors: true }));
  // Araba geometrisi (vertex rengiyle gövde/cam ayrımı)
  const part = (w, h, d, x, y, z, c) => {
    const g = box(w, h, d); g.translate(x, y, z);
    const col = new Float32Array(g.attributes.position.count * 3).fill(c);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
  };
  m.carGeo = mergeGeometries([part(1.9, 0.7, 4.2, 0, 0.6, 0, 1), part(1.6, 0.6, 2.2, 0, 1.2, 0.2, 0.12), part(2.0, 0.3, 0.5, 0, 0.35, 1.9, 0.1)]);
  MT = m; return m;
}

function track(M, mt, withGround = true) {
  const W = LANE_W * 3 + 1.6;
  M.add(mt.ballast, tbox(W, 0.3, L, 2.4), 0, -0.15, -L / 2);
  for (let l = 0; l < 3; l++) for (const s of [-0.72, 0.72]) M.add(mt.rail, box(0.12, 0.16, L), (l - 1) * LANE_W + s, 0.08, -L / 2);
  if (withGround) M.add(mt.ground, tbox(150, 0.4, L, 6), 0, -0.4, -L / 2);
}
function lamps(M, mt, night) {
  for (let z = -6; z > -L; z -= 12) for (const s of [-1, 1]) {
    M.add(mt.dark, box(0.16, 6, 0.16), s * 5.3, 3, z);
    M.add(night ? mt.glow : mt.lampDay, box(1.1, 0.2, 0.45), s * 4.8, 6.1, z);
  }
}
function city(night, variant) {
  const mt = mats(); const g = new THREE.Group(); const M = new Merger(); const movers = [];
  track(M, mt);
  const bm = night ? mt.night : mt.day;
  for (const s of [-1, 1]) {
    M.add(mt.side, tbox(5, 0.5, L, 2), s * 6.9, 0.0, -L / 2);
    M.add(mt.road, box(8, 0.1, L), s * 13.4, -0.05, -L / 2);
    for (let z = -2; z > -L; z -= 8) M.add(mt.line, box(0.2, 0.02, 3), s * 13.4, 0.01, z);
    let z = 0;
    while (z > -L + 6) {
      const d = RI(9, 15), w = RI(8, 14), h = night ? RI(20, 56) : RI(14, 44);
      const x = s * (19 + w / 2);
      M.add(pick(bm), tbox(w, h, d, 6), x, h / 2, z - d / 2);
      if (night && Math.random() < 0.5) M.add(pick(mt.neon), box(0.3, RI(2, 4), RI(3, 5)), s * 18.9, RI(5, 12), z - d / 2);
      if (Math.random() < 0.6) { const w2 = RI(10, 16), h2 = RI(30, 74); M.add(pick(bm), tbox(w2, h2, d + 2, 6), s * (34 + w2 / 2), h2 / 2, z - d / 2); }
      z -= d + RI(0, 3);
    }
  }
  lamps(M, mt, night);
  if (variant === 'b') {
    M.add(mt.concrete, tbox(44, 0.9, 8, 4), 0, 7, -L / 2);
    for (const s of [-1, 1]) {
      M.add(mt.concrete, tbox(1.8, 7, 3, 4), s * 9, 3.5, -L / 2);
      M.add(mt.metal, box(44, 0.9, 0.15), 0, 7.9, -L / 2 + s * 3.9);
      M.add(night ? mt.glow : mt.lampDay, box(0.4, 0.15, 6), s * 3, 6.5, -L / 2);
    }
  }
  M.build(g);
  for (let i = 0; i < 3; i++) {
    const side = i % 2 ? 1 : -1;
    const car = new THREE.Mesh(mt.carGeo, pick(mt.carMat)); car.castShadow = false;
    car.position.set(side * (11.2 + (i === 2 ? 4 : 0)), 0, -R(0, L)); if (side > 0) car.rotation.y = Math.PI;
    g.add(car); movers.push({ mesh: car, kind: 'move', v: (side > 0 ? 1 : -1) * R(11, 20), min: -L - 5, max: 5 });
  }
  g.userData.movers = movers; return g;
}
function metro() {
  const mt = mats(); const g = new THREE.Group(); const M = new Merger();
  track(M, mt, false);
  M.add(mt.dark, tbox(150, 0.4, L, 6), 0, -0.4, -L / 2);
  for (const s of [-1, 1]) {
    M.add(mt.platform, tbox(4.4, 0.9, L, 2), s * 6.7, 0.0, -L / 2);
    M.add(mt.yellow, box(0.5, 0.02, L), s * 4.75, 0.46, -L / 2);
    M.add(mt.tile, tbox(1, 10, L, 3), s * 12, 5, -L / 2);
    for (let z = -6; z > -L; z -= 12) {
      M.add(mt.metal, box(0.8, 9, 0.8), s * 8.4, 4.5, z);
      M.add(mt.dark, box(1.6, 0.5, 0.5), s * 10.6, 0.7, z - 4);
      M.add(mt.neon[1], box(0.1, 0.8, 2.4), s * 11.4, 4, z - 6);
    }
  }
  M.add(mt.concrete, tbox(26, 1, L, 4), 0, 9.5, -L / 2);
  for (let z = -4; z > -L; z -= 8) { M.add(mt.glow, box(4, 0.15, 1.2), 0, 8.9, z); M.add(mt.glow, box(1, 0.15, 5), -8, 8.9, z - 2); M.add(mt.glow, box(1, 0.15, 5), 8, 8.9, z - 2); }
  M.build(g); g.userData.movers = []; return g;
}
function industrial() {
  const mt = mats(); const g = new THREE.Group(); const M = new Merger(); const movers = [];
  track(M, mt);
  for (const s of [-1, 1]) {
    M.add(mt.ballast, tbox(3, 0.25, L, 2.4), s * 11, -0.12, -L / 2);
    for (const o of [-0.7, 0.7]) M.add(mt.rail, box(0.12, 0.16, L), s * 11 + o, 0.08, -L / 2);
    M.add(mt.side, tbox(4, 0.4, L, 2), s * 6.6, -0.05, -L / 2);
    let z = 0;
    while (z > -L + 8) {
      const d = RI(12, 20), w = RI(10, 18), h = RI(8, 16);
      M.add(pick(mt.ind), tbox(w, h, d, 6), s * (18 + w / 2), h / 2, z - d / 2);
      M.add(mt.warehouse, tbox(w + 0.5, 1.2, d + 0.5, 4), s * (18 + w / 2), h + 0.6, z - d / 2);
      z -= d + RI(1, 5);
    }
    for (let k = 0; k < 4; k++) { // konteynerler
      const cz = -R(4, L - 4);
      M.add(pick(mt.cont), box(2.6, 2.6, 6), s * R(15, 28), 1.3, cz);
      if (Math.random() < 0.5) M.add(pick(mt.cont), box(2.6, 2.6, 6), s * R(15, 28), 3.9, cz);
    }
    if (Math.random() < 0.8) { // bacalar
      const cx = s * R(32, 44), cz = -R(8, L - 8);
      M.add(mt.chimney, cyl(1.8, 2.4, 38, 12), cx, 19, cz); M.add(mt.red, cyl(1.9, 1.85, 4, 12), cx, 34, cz);
    }
    for (let z2 = -6; z2 > -L; z2 -= 12) { // boru hattı
      M.add(mt.pipe, cyl(0.45, 0.45, 12.2, 8).rotateX(Math.PI / 2), s * 8.8, 3.6, z2 - 0.1);
      M.add(mt.metal, box(0.3, 3.6, 0.3), s * 8.8, 1.8, z2 - 6);
    }
  }
  lamps(M, mt, false);
  M.build(g);
  for (const s of [-1, 1]) { // yan hatta hareketli tren
    if (Math.random() < 0.7) {
      const t = createTrainGroup(); t.position.set(s * 11, 0, -R(0, L)); t.scale.set(0.9, 0.9, 1); t.rotation.y = s > 0 ? Math.PI : 0;
      g.add(t); movers.push({ mesh: t, kind: 'move', v: (s > 0 ? 1 : -1) * R(18, 28), min: -L - 14, max: 14 });
    }
  }
  if (Math.random() < 0.6) { // rüzgar türbini
    const tb = new THREE.Group(); const mast = new THREE.Mesh(cyl(0.5, 0.9, 30, 8), mats().turbine); mast.position.y = 15; tb.add(mast);
    const rot = new THREE.Group(); rot.position.set(0, 30, -1.2);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(box(0.6, 12, 0.2), mats().turbine); b.position.y = 6; const pv = new THREE.Group(); pv.rotation.z = (i * Math.PI * 2) / 3; pv.add(b); rot.add(pv); }
    tb.add(rot); tb.position.set(pick([-1, 1]) * R(46, 58), 0, -R(10, L - 10)); g.add(tb);
    movers.push({ mesh: rot, kind: 'spin', v: 1.6 });
  }
  g.userData.movers = movers; return g;
}
function tunnel(variant) {
  const mt = mats(); const g = new THREE.Group(); const M = new Merger();
  track(M, mt, false);
  M.add(mt.dark, tbox(150, 0.4, L, 6), 0, -0.4, -L / 2);
  for (const s of [-1, 1]) M.add(mt.tunnel, tbox(1.2, 9, L, 3), s * 5.9, 4.5, -L / 2);
  M.add(mt.tunnel, tbox(13, 1.2, L, 3), 0, 9.1, -L / 2);
  for (let z = -4.5; z > -L; z -= 9) {
    for (const s of [-1, 1]) { M.add(mt.concrete, box(0.9, 9, 0.7), s * 5.5, 4.5, z); M.add(mt.glowOr, box(0.2, 0.5, 0.5), s * 5.0, 3.2, z - 4.5); }
    M.add(mt.concrete, box(12, 0.9, 0.7), 0, 8.4, z);
    M.add(mt.glow, box(0.8, 0.12, 3.2), 0, 8.0, z - 4.5);
  }
  for (const s of [-1, 1]) M.add(mt.dark, box(0.12, 0.12, L), s * 5.1, 2.2, -L / 2);
  if (variant === 'p') { // tünel girişi
    for (const s of [-1, 1]) M.add(mt.concrete, tbox(5, 14, 2, 4), s * 8.5, 7, -1);
    M.add(mt.concrete, tbox(22, 5, 2, 4), 0, 11.5, -1);
    for (const s of [-1, 1]) M.add(mt.neon[0], box(0.3, 0.3, 0.3), s * 5.6, 9.5, 0.1);
  }
  M.build(g); g.userData.movers = []; return g;
}

export class World {
  constructor(scene, env, coins, powerups) {
    this.scene = scene; this.env = env; this.coins = coins; this.powerups = powerups;
    this.pool = new ObstaclePool(scene);
    this.chunks = new Map(); this.obstacles = []; this.scenery = {};
    this.safe = 1; this.lastZone = -1; this.onZone = null;
    this.ca = new THREE.Color(); this.cb = new THREE.Color();
    mats();
  }
  reset() {
    for (const [i, c] of [...this.chunks]) this.releaseChunk(i, c);
    this.chunks.clear(); this.obstacles = []; this.safe = 1; this.lastZone = -1;
    this.coins.clear(); this.powerups.clear();
  }
  getScenery(zone, variant) {
    const key = `${zone}-${variant}`;
    const list = (this.scenery[key] = this.scenery[key] || []);
    let g = list.pop();
    if (!g) {
      g = zone === 0 ? city(false, variant) : zone === 1 ? metro() : zone === 2 ? industrial() : zone === 3 ? tunnel(variant) : city(true, variant);
    }
    g.userData.key = key; return g;
  }
  spawnChunk(i) {
    const zone = Math.floor(i / ZONE_CHUNKS) % ZONES.length;
    let variant = 'n';
    if (zone === 3 && i % ZONE_CHUNKS === 0) variant = 'p';
    else if ((zone === 0 || zone === 4) && i > 0 && Math.random() < 0.18) variant = 'b';
    const g = this.getScenery(zone, variant);
    g.position.set(0, 0, -i * L); this.scene.add(g);
    const c = { g, obs: [], coins: [], picks: [] };
    this.chunks.set(i, c); this.populate(i, c);
  }
  releaseChunk(i, c) {
    this.scene.remove(c.g); (this.scenery[c.g.userData.key] = this.scenery[c.g.userData.key] || []).push(c.g);
    for (const o of c.obs) this.pool.release(o.poolType, o.mesh);
    this.obstacles = this.obstacles.filter((o) => o.chunk !== c);
    c.coins.forEach((k) => this.coins.release(k)); c.picks.forEach((p) => this.powerups.release(p));
    this.chunks.delete(i);
  }
  addObs(c, type, x, zMin, zMax) {
    const mesh = this.pool.acquire(type);
    if (type === 'ramp') mesh.position.set(x, 0, zMax); else mesh.position.set(x, 0, (zMin + zMax) / 2);
    const o = { type, poolType: type, x, zMin, zMax, mesh, chunk: c };
    c.obs.push(o); this.obstacles.push(o); return o;
  }
  coin(c, x, y, z) { const k = this.coins.spawn(x, y, z); if (k >= 0) c.coins.push(k); }
  populate(i, c) {
    const z0 = -i * L;
    for (let s = 0; s < L / SLOT_LEN; s++) {
      const zs = z0 - s * SLOT_LEN; const dist = i * L + s * SLOT_LEN;
      if (dist < 70) { for (let k = 0; k < 6; k++) this.coin(c, 0, 1, zs - 3 - k * 2.6); continue; }
      const diff = Math.min(1, dist / 4000);
      this.safe = clamp(this.safe + RI(-1, 1), 0, 2);
      const empty = Math.random() < 0.22 - 0.12 * diff;
      let coinMode = 'line'; let coinZ = 0; let roof = null;
      for (let lane = 0; lane < 3; lane++) {
        const x = (lane - 1) * LANE_W;
        if (lane === this.safe) {
          if (!empty && Math.random() < 0.28) {
            const t = Math.random() < 0.5 ? 'barrier' : 'overhead'; const cz = zs - 12;
            this.addObs(c, t, x, cz - 0.4, cz + 0.4); if (t === 'barrier') { coinMode = 'arc'; coinZ = cz; }
          }
        } else if (!empty && Math.random() < 0.68 + 0.22 * diff) {
          const r = Math.random();
          if (r < 0.4) this.addObs(c, 'train', x, zs - 3 - TRAIN_LEN, zs - 3);
          else if (r < 0.6) { const cz = zs - 12; this.addObs(c, 'barrier', x, cz - 0.4, cz + 0.4); }
          else if (r < 0.8) { const cz = zs - 12; this.addObs(c, 'overhead', x, cz - 0.4, cz + 0.4); }
          else {
            const rz = zs - 1; this.addObs(c, 'ramp', x, rz - RAMP_LEN, rz);
            this.addObs(c, 'train', x, rz - RAMP_LEN - TRAIN_LEN, rz - RAMP_LEN); roof = { x, rz };
          }
        }
      }
      const sx = (this.safe - 1) * LANE_W;
      if (!empty && Math.random() < 0.07) {
        const t = pick(['magnet', 'magnet', 'double', 'double', 'boost']);
        c.picks.push(this.powerups.spawn(t, sx, 1.2, zs - 14));
      } else if (empty) {
        const lane = RI(0, 2);
        for (let k = 0; k < 8; k++) this.coin(c, (lane - 1) * LANE_W, 1, zs - 2 - k * 2.6);
      } else {
        for (let k = 0; k < 7; k++) {
          const z = zs - 2 - k * 2.6; let y = 1;
          if (coinMode === 'arc') { const q = Math.abs(z - coinZ) / 4; if (q < 1) y = 1 + 1.4 * (1 - q * q); }
          this.coin(c, sx, y, z);
        }
      }
      if (roof) {
        for (let k = 0; k < 3; k++) this.coin(c, roof.x, 0.9 + (TRAIN_H * (k + 1)) / 4, roof.rz - 1.5 - k * 1.7);
        for (let k = 0; k < 4; k++) this.coin(c, roof.x, TRAIN_H + 0.9, roof.rz - RAMP_LEN - 1.5 - k * 2.6);
      }
    }
  }
  update(dt, pz, distance) {
    const pi = Math.max(0, Math.floor(-pz / L));
    for (let i = Math.max(0, pi - 1); i <= pi + AHEAD_CHUNKS; i++) if (!this.chunks.has(i)) this.spawnChunk(i);
    for (const [i, c] of [...this.chunks]) if (i < pi - 1) this.releaseChunk(i, c);
    for (const c of this.chunks.values()) {
      for (const m of c.g.userData.movers) {
        if (m.kind === 'move') { m.mesh.position.z += m.v * dt; if (m.mesh.position.z > m.max) m.mesh.position.z = m.min; else if (m.mesh.position.z < m.min) m.mesh.position.z = m.max; }
        else m.mesh.rotation.z += m.v * dt;
      }
    }
    this.updateEnv(distance);
  }
  updateEnv(d) {
    const n = ZONES.length;
    const zone = Math.floor(d / ZONE_LEN); const v = d - zone * ZONE_LEN;
    if (zone !== this.lastZone) { this.lastZone = zone; if (this.onZone) this.onZone(ZONES[zone % n].name, zone); }
    let a = zone, b = zone, s = 0;
    if (v < 30 && zone > 0) { a = zone - 1; b = zone; s = (v + 150) / 180; }
    else if (v > ZONE_LEN - 150) { a = zone; b = zone + 1; s = (v - (ZONE_LEN - 150)) / 180; }
    s = smooth(clamp(s, 0, 1));
    const A = ZONES[a % n]; const B = ZONES[b % n]; const e = this.env;
    const lerpC = (ca, cb, out) => out.set(ca).lerp(this.cb.set(cb), s);
    lerpC(A.fog, B.fog, this.ca); e.scene.background.copy(this.ca); e.scene.fog.color.copy(this.ca);
    e.scene.fog.near = A.near + (B.near - A.near) * s; e.scene.fog.far = A.far + (B.far - A.far) * s;
    e.skyMat.uniforms.bot.value.copy(this.ca); lerpC(A.sky, B.sky, e.skyMat.uniforms.top.value);
    lerpC(A.sun, B.sun, e.sun.color); e.sun.intensity = A.sunI + (B.sunI - A.sunI) * s;
    lerpC(A.hemiS, B.hemiS, e.hemi.color); lerpC(A.hemiG, B.hemiG, e.hemi.groundColor); e.hemi.intensity = A.hemiI + (B.hemiI - A.hemiI) * s;
    const night = (ZONES[a % n].id === 'night' ? 1 - s : 0) + (ZONES[b % n].id === 'night' && a !== b ? s : 0);
    e.stars.material.opacity = clamp(night, 0, 1);
  }
}
