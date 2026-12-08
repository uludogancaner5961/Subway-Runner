import * as THREE from 'three';

export class FollowCamera {
  constructor(camera) {
    this.camera = camera; this.look = new THREE.Vector3(0, 1.2, 0); this.shakeT = 0; this.shakeA = 0;
    this.fov = 62; this.portrait = 1; this.tmp = new THREE.Vector3(); this.tgt = new THREE.Vector3(); this.lt = new THREE.Vector3();
  }
  shake(a) { this.shakeA = a; this.shakeT = 0.5; }
  snap(player, mode) { this.update(10, player, 0, mode, true); }
  update(dt, player, speedRatio, mode, instant = false) {
    const k = instant ? 1 : 1 - Math.exp(-6 * dt);
    const kl = instant ? 1 : 1 - Math.exp(-9 * dt);
    if (mode === 'menu') {
      this.tgt.set(player.x + 1.5, 1.7, player.z + 4.6);
      this.lt.set(player.x, 1.05, player.z);
    } else {
      const p = this.portrait;
      const lift = Math.max(0, player.y - 0.2) * 0.65;
      this.tgt.set(player.x * 0.55, 4.5 * p + lift, player.z + 7.4 * p);
      this.lt.set(player.x * 0.4, 1.6 + lift * 0.6, player.z - 9);
    }
    this.camera.position.lerp(this.tgt, k);
    this.look.lerp(this.lt, kl);
    if (this.shakeT > 0) {
      this.shakeT -= dt; const a = this.shakeA * Math.max(0, this.shakeT / 0.5);
      this.camera.position.x += (Math.random() - 0.5) * a; this.camera.position.y += (Math.random() - 0.5) * a;
    }
    this.camera.lookAt(this.look);
    const wantFov = (mode === 'menu' ? 48 : 60 + speedRatio * 12) + (this.portrait > 1 ? 10 : 0);
    this.fov += (wantFov - this.fov) * Math.min(1, dt * 4);
    if (Math.abs(this.camera.fov - this.fov) > 0.05) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
  }
}
