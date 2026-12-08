import * as THREE from 'three';

export const POWER_DEF = {
  magnet: { name: 'Mıknatıs', color: 0xe53935, icon: '🧲', dur: 8, per: 2 },
  double: { name: 'Çift Altın', color: 0xffc107, icon: '✖2', dur: 8, per: 2 },
  boost: { name: 'Hız', color: 0x00e5ff, icon: '🚀', dur: 4, per: 0.8 }
};

function labelSprite(text) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#3a2600'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 32, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(0.6, 0.6, 1); return s;
}

export class PowerupSystem {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.pool = { magnet: [], double: [], boost: [] };
    this.items = [];
    this.timers = { magnet: 0, double: 0, boost: 0 };
    this.maxT = { magnet: 1, double: 1, boost: 1 };
    this.levels = { magnet: 0, double: 0, boost: 0 };
    this.t = 0;
    this.ringGeo = new THREE.TorusGeometry(0.62, 0.035, 8, 28);
  }
  makeMesh(type) {
    const g = new THREE.Group(); const col = POWER_DEF[type].color;
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.35 });
    let core;
    if (type === 'magnet') {
      core = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.11, 10, 20, Math.PI), mat);
      const tipMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
      [-0.3, 0.3].forEach((x) => { const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.14, 10), tipMat); tip.position.set(x, -0.07, 0); core.add(tip); });
    } else if (type === 'double') {
      core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), mat);
      const s = labelSprite('x2'); s.position.set(0, 0, 0); core.add(s);
    } else {
      core = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 14), mat); core.rotation.x = -Math.PI / 2;
    }
    g.add(core);
    const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
    g.add(ring); g.userData.ring = ring; g.userData.core = core;
    return g;
  }
  spawn(type, x, y, z) {
    const mesh = this.pool[type].pop() || this.makeMesh(type);
    mesh.position.set(x, y, z); mesh.visible = true; this.group.add(mesh);
    const it = { type, mesh, x, y, z };
    this.items.push(it); return it;
  }
  release(it) {
    const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1);
    this.group.remove(it.mesh); this.pool[it.type].push(it.mesh);
  }
  clear() {
    [...this.items].forEach((it) => this.release(it));
    this.timers.magnet = this.timers.double = this.timers.boost = 0;
  }
  duration(type) { const d = POWER_DEF[type]; return d.dur + d.per * (this.levels[type] || 0); }
  activate(type) { this.timers[type] = this.maxT[type] = this.duration(type); }
  isActive(type) { return this.timers[type] > 0; }
  update(dt, player, prevZ, onPickup) {
    this.t += dt;
    for (const k of Object.keys(this.timers)) if (this.timers[k] > 0) this.timers[k] = Math.max(0, this.timers[k] - dt);
    for (const it of [...this.items]) {
      const m = it.mesh;
      m.position.y = it.y + Math.sin(this.t * 3 + it.z) * 0.12;
      m.userData.core.rotation.y += dt * 2.5; m.userData.ring.rotation.x = Math.PI / 2; m.userData.ring.rotation.z += dt * 2;
      if (it.z <= prevZ + 1 && it.z >= player.z - 1 && Math.abs(it.x - player.x) < 1.2 && Math.abs(it.y - (player.y + 0.95)) < 1.8) {
        this.release(it); onPickup(it.type);
      }
    }
  }
}
