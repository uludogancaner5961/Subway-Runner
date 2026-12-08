import * as THREE from 'three';

export class Particles {
  constructor(scene, max = 600) {
    this.max = max; this.i = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.base = new Float32Array(max * 3); this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.maxLife = new Float32Array(max).fill(1); this.grav = new Float32Array(max);
    for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -1000;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this._c = new THREE.Color();
  }
  emit(x, y, z, n, o = {}) {
    const c = this._c.set(o.color !== undefined ? o.color : 0xffffff);
    const sp = o.speed !== undefined ? o.speed : 3;
    const life = o.life !== undefined ? o.life : 0.6;
    const g = o.gravity !== undefined ? o.gravity : -6;
    for (let k = 0; k < n; k++) {
      const i = this.i; this.i = (this.i + 1) % this.max;
      const a = Math.random() * Math.PI * 2; const b = Math.random() * 2 - 1; const r = Math.sqrt(1 - b * b);
      const j = i * 3;
      this.pos[j] = x + (Math.random() - 0.5) * 0.2; this.pos[j + 1] = y; this.pos[j + 2] = z + (Math.random() - 0.5) * 0.2;
      this.vel[j] = Math.cos(a) * r * sp + (o.vx || 0);
      this.vel[j + 1] = Math.abs(b) * sp * (o.up !== undefined ? o.up : 1) + (o.vy || 0);
      this.vel[j + 2] = Math.sin(a) * r * sp + (o.vz || 0);
      this.life[i] = this.maxLife[i] = life * (0.6 + Math.random() * 0.6);
      this.grav[i] = g;
      this.base[j] = c.r; this.base[j + 1] = c.g; this.base[j + 2] = c.b;
    }
  }
  clear() {
    for (let i = 0; i < this.max; i++) { this.life[i] = 0; this.pos[i * 3 + 1] = -1000; this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = 0; }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt; const j = i * 3;
      if (this.life[i] <= 0) { this.pos[j + 1] = -1000; this.col[j] = this.col[j + 1] = this.col[j + 2] = 0; continue; }
      this.vel[j + 1] += this.grav[i] * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      const f = this.life[i] / this.maxLife[i];
      this.col[j] = this.base[j] * f; this.col[j + 1] = this.base[j + 1] * f; this.col[j + 2] = this.base[j + 2] * f;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
