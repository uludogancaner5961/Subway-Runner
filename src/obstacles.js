import * as THREE from 'three';
import { TRAIN_H, TRAIN_LEN, RAMP_LEN } from './config.js';

const LIVERIES = [
  { body: '#1565c0', stripe: '#ffca28' }, { body: '#c62828', stripe: '#ffffff' },
  { body: '#2e7d32', stripe: '#eeeeee' }, { body: '#ef6c00', stripe: '#263238' }, { body: '#6a1b9a', stripe: '#b2ff59' }
];
function ctex(w, h, draw, wrap) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

let S = null;
function shared() {
  if (S) return S;
  S = { liv: [], box: new THREE.BoxGeometry(1, 1, 1) };
  for (const l of LIVERIES) {
    const side = ctex(512, 128, (g, w, h) => {
      g.fillStyle = l.body; g.fillRect(0, 0, w, h);
      g.fillStyle = '#10161d'; g.fillRect(0, h * 0.86, w, h * 0.14);
      g.fillStyle = l.stripe; g.fillRect(0, h * 0.66, w, h * 0.07);
      for (let i = 0; i < 8; i++) {
        const x = 18 + i * 62;
        g.fillStyle = '#16222e'; g.fillRect(x, h * 0.16, 44, h * 0.38);
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, h * 0.16, 44, h * 0.1);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 48, h * 0.1, 3, h * 0.72);
      }
    });
    const front = ctex(128, 128, (g, w, h) => {
      g.fillStyle = l.body; g.fillRect(0, 0, w, h);
      g.fillStyle = '#16222e'; g.fillRect(14, 14, w - 28, 46);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(14, 14, w - 28, 12);
      g.fillStyle = l.stripe; g.fillRect(0, 70, w, 8);
      g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(30, 96, 11, 0, 7); g.arc(w - 30, 96, 11, 0, 7); g.fill();
      g.fillStyle = '#10161d'; g.fillRect(0, h - 14, w, 14);
    });
    const sideM = new THREE.MeshStandardMaterial({ map: side, roughness: 0.5, metalness: 0.25 });
    const frontM = new THREE.MeshStandardMaterial({ map: front, roughness: 0.5, metalness: 0.25 });
    const roofM = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.7, metalness: 0.3 });
    S.liv.push([sideM, sideM, roofM, roofM, frontM, frontM]);
  }
  S.stripe = new THREE.MeshStandardMaterial({
    map: ctex(128, 32, (g, w, h) => {
      g.fillStyle = '#fdd835'; g.fillRect(0, 0, w, h); g.fillStyle = '#212121';
      for (let x = -h; x < w + h; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 16 + h, 0); g.lineTo(x + h, 0); g.fill(); }
    }, true), roughness: 0.6
  });
  S.dark = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.8 });
  S.metal = new THREE.MeshStandardMaterial({ color: 0x78838c, roughness: 0.5, metalness: 0.5 });
  S.rampM = new THREE.MeshStandardMaterial({ color: 0x546e7a, roughness: 0.7, metalness: 0.2 });
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(RAMP_LEN, 0); sh.lineTo(RAMP_LEN, TRAIN_H); sh.lineTo(0, 0);
  S.rampGeo = new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: false });
  S.rampGeo.translate(0, 0, -0.95);
  return S;
}

function mesh(geo, mat, x, y, z, sx, sy, sz, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = shadow; return m;
}

export function createTrainGroup(livery = Math.floor(Math.random() * LIVERIES.length)) {
  const s = shared(); const g = new THREE.Group();
  g.add(mesh(s.box, s.liv[livery % LIVERIES.length], 0, 1.55, 0, 2.0, 2.5, TRAIN_LEN));
  g.add(mesh(s.box, s.dark, 0, 0.18, 0, 1.7, 0.36, TRAIN_LEN - 1));
  g.add(mesh(s.box, s.metal, 0, TRAIN_H + 0.12, -3, 1.2, 0.24, 2.2, false));
  g.add(mesh(s.box, s.metal, 0, TRAIN_H + 0.12, 3, 1.2, 0.24, 2.2, false));
  return g;
}

function createBarrier() {
  const s = shared(); const g = new THREE.Group();
  g.add(mesh(s.box, s.stripe, 0, 0.55, 0, 2.0, 0.7, 0.45));
  g.add(mesh(s.box, s.metal, -0.8, 0.2, 0, 0.18, 0.4, 0.3));
  g.add(mesh(s.box, s.metal, 0.8, 0.2, 0, 0.18, 0.4, 0.3));
  return g;
}
function createOverhead() {
  const s = shared(); const g = new THREE.Group();
  g.add(mesh(s.box, s.metal, -1.0, 1.3, 0, 0.22, 2.6, 0.4));
  g.add(mesh(s.box, s.metal, 1.0, 1.3, 0, 0.22, 2.6, 0.4));
  g.add(mesh(s.box, s.stripe, 0, 2.05, 0, 2.2, 1.1, 0.45));
  return g;
}
function createRamp() {
  const s = shared(); const m = new THREE.Mesh(s.rampGeo, s.rampM);
  m.rotation.y = Math.PI / 2; m.castShadow = true;
  const g = new THREE.Group(); g.add(m); return g;
}

export class ObstaclePool {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.free = { train: [], barrier: [], overhead: [], ramp: [] };
  }
  acquire(type) {
    let g = this.free[type].pop();
    if (!g) g = type === 'train' ? createTrainGroup() : type === 'barrier' ? createBarrier() : type === 'overhead' ? createOverhead() : createRamp();
    g.visible = true; this.group.add(g); return g;
  }
  release(type, g) { this.group.remove(g); this.free[type].push(g); }
}
