import * as THREE from 'three';
import { LANE_W, GRAVITY, JUMP_V } from './config.js';

export const CHARACTERS = [
  { id: 'rico', name: 'Rico', price: 0, desc: 'Sokak koşucusu', skin: 0xf1c27d, shirt: 0xe53935, pants: 0x1e3a8a, shoes: 0xffffff, hat: 'cap', hatColor: 0x1565c0, accent: 0xffd54f },
  { id: 'luna', name: 'Luna', price: 500, desc: 'Gece kuşu', skin: 0xc68642, shirt: 0x8e24aa, pants: 0x212121, shoes: 0xf06292, hat: 'beanie', hatColor: 0xf06292, accent: 0x7e57c2 },
  { id: 'kai', name: 'Kai', price: 1200, desc: 'Rüzgar gibi', skin: 0xe0ac69, shirt: 0x00acc1, pants: 0xeeeeee, shoes: 0xff7043, hat: 'headband', hatColor: 0xff7043, accent: 0xff7043 },
  { id: 'zeynep', name: 'Zeynep', price: 2000, desc: 'Kapüşonlu kaçak', skin: 0xffdbac, shirt: 0x43a047, pants: 0x37474f, shoes: 0xffeb3b, hat: 'hood', hatColor: 0x2e7d32, accent: 0xffeb3b },
  { id: 'mert', name: 'Mert', price: 3200, desc: 'Punk ruhlu', skin: 0x8d5524, shirt: 0xfb8c00, pants: 0x4e342e, shoes: 0x212121, hat: 'mohawk', hatColor: 0xff1744, accent: 0x212121 },
  { id: 'robo', name: 'Robo-X', price: 5000, desc: 'Siber koşucu', skin: 0xb0bec5, shirt: 0x455a64, pants: 0x263238, shoes: 0x00e5ff, hat: 'helmet', hatColor: 0xcfd8dc, accent: 0x00e5ff, glow: true }
];
export const charById = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];

const lam = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, metalness: 0.05, ...extra });

export class Player {
  constructor(scene) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group);
    this.rig = new THREE.Group(); this.group.add(this.rig);
    this.shield = new THREE.Mesh(new THREE.SphereGeometry(1.35, 20, 14), new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.22, depthWrite: false }));
    this.shield.position.y = 1; this.shield.visible = false; this.group.add(this.shield);
    this.reset(); this.setCharacter('rico');
  }
  reset() {
    this.lane = 1; this.x = 0; this.y = 0; this.z = 0; this.vy = 0; this.sliding = 0; this.slideQueued = false;
    this.onGround = true; this.dead = false; this.phase = 0; this.landed = false; this.deadT = 0; this.facing = 0;
    this.group.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.rig.position.y = 0.95;
  }
  get height() { return this.sliding > 0 ? 0.75 : 1.95; }
  setCharacter(id) {
    const ch = charById(id); this.char = ch;
    while (this.rig.children.length) {
      const o = this.rig.children.pop();
      o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
    }
    const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    const skin = lam(ch.skin), shirt = lam(ch.shirt, ch.glow ? { metalness: 0.6, roughness: 0.35 } : {}), pants = lam(ch.pants), shoes = lam(ch.shoes), hatM = lam(ch.hatColor, ch.glow ? { metalness: 0.7, roughness: 0.25 } : {}), acc = lam(ch.accent);
    const glowM = ch.glow ? new THREE.MeshBasicMaterial({ color: ch.accent }) : null;
    const torso = add(this.rig, new THREE.CapsuleGeometry(0.2, 0.34, 4, 10), shirt, 0, 0.4, 0); torso.scale.z = 0.72;
    add(this.rig, new THREE.BoxGeometry(0.42, 0.12, 0.26), pants, 0, 0.02, 0);
    add(this.rig, new THREE.BoxGeometry(0.34, 0.5, 0.16), acc, 0, 0.42, 0.22); // sırt çantası
    add(this.rig, new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8), skin, 0, 0.82, 0);
    this.head = add(this.rig, new THREE.SphereGeometry(0.2, 16, 12), skin, 0, 1.02, 0);
    const eyeM = glowM || new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    add(this.head, new THREE.SphereGeometry(0.03, 6, 6), eyeM, -0.07, 0.03, -0.18);
    add(this.head, new THREE.SphereGeometry(0.03, 6, 6), eyeM, 0.07, 0.03, -0.18);
    const hat = ch.hat;
    if (hat === 'cap') { add(this.head, new THREE.SphereGeometry(0.215, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, 0.03, 0); add(this.head, new THREE.BoxGeometry(0.3, 0.03, 0.2), hatM, 0, 0.04, -0.22); }
    else if (hat === 'beanie') { add(this.head, new THREE.SphereGeometry(0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 1.9), hatM, 0, 0.03, 0); add(this.head, new THREE.SphereGeometry(0.07, 8, 8), acc, 0, 0.25, 0); }
    else if (hat === 'headband') { const t = add(this.head, new THREE.TorusGeometry(0.2, 0.03, 6, 16), hatM, 0, 0.07, 0); t.rotation.x = Math.PI / 2; add(this.head, new THREE.BoxGeometry(0.06, 0.04, 0.3), hatM, 0.1, 0.07, 0.3); }
    else if (hat === 'hood') { add(this.head, new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.6), hatM, 0, 0.0, 0.05); }
    else if (hat === 'mohawk') { for (let i = 0; i < 5; i++) add(this.head, new THREE.BoxGeometry(0.05, 0.16 - Math.abs(i - 2) * 0.025, 0.1), hatM, 0, 0.2, -0.14 + i * 0.09); }
    else if (hat === 'helmet') { add(this.head, new THREE.SphereGeometry(0.235, 14, 12), hatM, 0, 0.02, 0); add(this.head, new THREE.BoxGeometry(0.3, 0.09, 0.08), glowM, 0, 0.03, -0.2); add(this.head, new THREE.CylinderGeometry(0.012, 0.012, 0.22, 5), acc, 0.12, 0.3, 0.05); }
    this.arms = []; this.legs = [];
    for (const s of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(s * 0.31, 0.68, 0); this.rig.add(a);
      add(a, new THREE.CapsuleGeometry(0.075, 0.34, 4, 8), shirt, 0, -0.27, 0); add(a, new THREE.SphereGeometry(0.08, 8, 8), skin, 0, -0.55, 0); this.arms.push(a);
      const l = new THREE.Group(); l.position.set(s * 0.12, 0, 0); this.rig.add(l);
      add(l, new THREE.CapsuleGeometry(0.095, 0.55, 4, 8), pants, 0, -0.42, 0); add(l, new THREE.BoxGeometry(0.17, 0.1, 0.3), shoes, 0, -0.92, -0.05); this.legs.push(l);
    }
  }
  moveLane(dir) { const n = Math.min(2, Math.max(0, this.lane + dir)); if (n === this.lane) return false; this.lane = n; return true; }
  jump() { if (!this.onGround) return false; this.vy = JUMP_V; this.onGround = false; this.sliding = 0; return true; }
  slide() {
    if (this.onGround) { if (this.sliding > 0) return false; this.sliding = 0.8; return true; }
    this.vy = Math.min(this.vy, -30); this.slideQueued = true; return false;
  }
  update(dt, speed, groundFn, boosting) {
    this.landed = false;
    this.x += (((this.lane - 1) * LANE_W) - this.x) * Math.min(1, dt * 14);
    this.z -= speed * dt;
    if (this.sliding > 0) this.sliding -= dt;
    this.vy += GRAVITY * dt; this.y += this.vy * dt;
    const g = boosting ? 0 : groundFn(this.x, this.z, this.y);
    if (this.y <= g) {
      if (!this.onGround && this.vy < -4) this.landed = true;
      this.y = g; this.vy = 0; this.onGround = true;
      if (this.slideQueued) { this.slideQueued = false; this.sliding = 0.8; }
    } else if (this.y > g + 0.02) this.onGround = false;
    this.phase += dt * (8 + speed * 0.32);
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y += (0 - this.group.rotation.y) * Math.min(1, dt * 10);
    this.shield.visible = !!boosting;
  }
  animate(dt, mode, speed = 20) {
    const r = this.rig; const p = this.phase;
    const k = Math.min(1, dt * 14);
    let rx = 0, ry = 0.95, lean = 0, la = 0, lb = 0, aa = 0, ab = 0;
    if (mode === 'idle') {
      this.phase += dt * 2; const b = Math.sin(this.phase) * 0.02; ry = 0.95 + b; aa = 0.05 + b * 3; ab = 0.05 - b * 3;
      this.group.rotation.y += ((Math.PI * 0.9 - this.group.rotation.y) * Math.min(1, dt * 5));
    } else if (mode === 'dead') {
      this.deadT += dt; rx = -Math.min(1.4, this.deadT * 5); ry = 0.95 - Math.min(0.55, this.deadT * 2.2); aa = -1; ab = 1; la = 0.3; lb = -0.3;
    } else if (this.sliding > 0) {
      rx = 1.35; ry = 0.5; aa = ab = 2.4; la = lb = 0.2;
    } else if (!this.onGround) {
      la = 0.9; lb = -0.5; aa = 2.6; ab = -1.4; rx = 0.1;
      if (this.vy < 0) { la = 0.3; lb = 0.3; aa = ab = 2.2; }
    } else {
      const s = Math.sin(p), c = Math.cos(p);
      la = s * 1.0; lb = -s * 1.0; aa = -s * 0.9; ab = s * 0.9; ry = 0.95 + Math.abs(c) * 0.07 - 0.04; rx = -0.14;
    }
    const tgtLean = ((this.lane - 1) * LANE_W - this.x) * 0.22; lean = tgtLean;
    r.rotation.x += (rx - r.rotation.x) * k; r.rotation.z += (lean - r.rotation.z) * k; r.position.y += (ry - r.position.y) * k;
    this.legs[0].rotation.x += (la - this.legs[0].rotation.x) * k; this.legs[1].rotation.x += (lb - this.legs[1].rotation.x) * k;
    this.arms[0].rotation.x += (aa - this.arms[0].rotation.x) * k; this.arms[1].rotation.x += (ab - this.arms[1].rotation.x) * k;
    if (this.shield.visible) this.shield.rotation.y += dt;
  }
  die() { this.dead = true; this.deadT = 0; }
}
