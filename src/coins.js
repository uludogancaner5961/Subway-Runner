import * as THREE from 'three';

export class CoinSystem {
  constructor(scene, cap = 280) {
    this.cap = cap;
    const geo = new THREE.CylinderGeometry(0.38, 0.38, 0.1, 18);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.7, roughness: 0.28, emissive: 0x7a4d00, emissiveIntensity: 0.6 });
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.frustumCulled = false; this.mesh.count = 0;
    scene.add(this.mesh);
    this.x = new Float32Array(cap); this.y = new Float32Array(cap); this.z = new Float32Array(cap);
    this.active = new Uint8Array(cap);
    this.free = []; for (let i = cap - 1; i >= 0; i--) this.free.push(i);
    this.dummy = new THREE.Object3D(); this.t = 0;
  }
  spawn(x, y, z) {
    if (!this.free.length) return -1;
    const i = this.free.pop();
    this.x[i] = x; this.y[i] = y; this.z[i] = z; this.active[i] = 1;
    return i;
  }
  release(i) { if (i >= 0 && this.active[i]) { this.active[i] = 0; this.free.push(i); } }
  clear() { for (let i = 0; i < this.cap; i++) this.release(i); this.mesh.count = 0; }
  update(dt, player, prevZ, magnetR, onCollect) {
    this.t += dt;
    const px = player.x, py = player.y + 0.95, pz = player.z; const r2 = magnetR * magnetR;
    let n = 0;
    for (let i = 0; i < this.cap; i++) {
      if (!this.active[i]) continue;
      if (magnetR > 0) {
        const dx = px - this.x[i], dy = py - this.y[i], dz = pz - this.z[i];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < r2 && d2 > 0.01) {
          const s = Math.min(1, (34 * dt) / Math.sqrt(d2));
          this.x[i] += dx * s; this.y[i] += dy * s; this.z[i] += dz * s;
        }
      }
      if (this.z[i] <= prevZ + 0.8 && this.z[i] >= pz - 0.8 && Math.abs(this.x[i] - px) < 0.95 && Math.abs(this.y[i] - py) < 1.4) {
        onCollect(this.x[i], this.y[i], this.z[i]); this.release(i); continue;
      }
      if (this.z[i] > pz + 14) continue;
      this.dummy.position.set(this.x[i], this.y[i], this.z[i]);
      this.dummy.rotation.y = this.t * 4 + i;
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(n++, this.dummy.matrix);
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
