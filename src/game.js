import * as THREE from 'three';
import { ZONES, BASE_SPEED, MAX_SPEED } from './config.js';
import { audio } from './audio.js';
import { getData, save } from './storage.js';
import { Player } from './player.js';
import { Controls } from './controls.js';
import { FollowCamera } from './camera.js';
import { World } from './world.js';
import { CoinSystem } from './coins.js';
import { PowerupSystem, POWER_DEF } from './powerups.js';
import { Particles } from './particles.js';
import { groundHeight, checkCrash } from './collision.js';

const isMobile = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && window.innerWidth < 900);

export class Game {
  constructor(canvas) {
    this.canvas = canvas; this.state = 'menu'; this.handlers = {};
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(ZONES[0].fog); scene.fog = new THREE.Fog(ZONES[0].fog, 60, 260);
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
    this.hemi = new THREE.HemisphereLight(0xbfdfff, 0x77776a, 0.95); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff1d6, 1.6); this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 20; sc.bottom = -20; sc.near = 1; sc.far = 70;
    this.sun.shadow.bias = -0.0008; scene.add(this.sun); scene.add(this.sun.target);
    // Gökyüzü kubbesi + yıldızlar
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { top: { value: new THREE.Color(ZONES[0].sky) }, bot: { value: new THREE.Color(ZONES[0].fog) } },
      vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 top;uniform vec3 bot;varying float h;void main(){gl_FragColor=vec4(mix(bot,top,clamp(h*1.8,0.,1.)),1.);\n#include <colorspace_fragment>\n}',
      side: THREE.BackSide, depthWrite: false, fog: false
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(450, 16, 10), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky);
    const sp = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) { const a = Math.random() * 6.283, y = Math.random() * 0.9 + 0.1, r = Math.sqrt(1 - y * y); sp[i * 3] = Math.cos(a) * r * 420; sp[i * 3 + 1] = y * 420; sp[i * 3 + 2] = Math.sin(a) * r * 420; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.stars.frustumCulled = false; scene.add(this.stars);

    this.particles = new Particles(scene); this.coins = new CoinSystem(scene); this.powerups = new PowerupSystem(scene);
    this.world = new World(scene, { scene, hemi: this.hemi, sun: this.sun, skyMat: this.skyMat, stars: this.stars }, this.coins, this.powerups);
    this.world.onZone = (name, idx) => { if (this.state === 'playing' && idx > 0) this.emit('zone', name); };
    this.player = new Player(scene);
    this.cam = new FollowCamera(this.camera);
    this.controls = new Controls(canvas, {
      left: () => this.move(-1), right: () => this.move(1), jump: () => this.doJump(), slide: () => this.doSlide(), pause: () => this.togglePause()
    });
    this.dprScale = 1; this.resetRun(); this.applySettings();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'playing') this.pause(); });
    window.addEventListener('blur', () => { if (this.state === 'playing') this.pause(); });
    this.player.setCharacter(getData().selected);
    this.last = performance.now(); this.fpsAcc = 0; this.fpsN = 0;
    this.world.reset(); this.world.update(0, 0, 0);
    this.resize();
    requestAnimationFrame((t) => this.frame(t));
  }
  on(evt, fn) { (this.handlers[evt] = this.handlers[evt] || []).push(fn); }
  emit(evt, data) { (this.handlers[evt] || []).forEach((f) => f(data)); }
  setState(s) { this.state = s; this.controls.enabled = s === 'playing'; this.emit('state', s); }

  applySettings() {
    const st = getData().settings;
    audio.configure({ music: st.music, sfx: st.sfx, muted: st.muted });
    const q = st.quality === 'auto' ? (isMobile ? 'low' : 'high') : st.quality;
    this.quality = q;
    this.renderer.shadowMap.enabled = q === 'high'; this.sun.castShadow = q === 'high';
    this.basePR = q === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, 1.25);
    this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
    this.resize();
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.basePR * this.dprScale); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.cam.portrait = w / h < 0.8 ? 1.0 + (0.8 - w / h) * 1.1 : 1;
    this.camera.updateProjectionMatrix();
  }

  resetRun() {
    this.time = 0; this.distance = 0; this.score = 0; this.runCoins = 0; this.runGold = 0; this.speed = BASE_SPEED;
    this.runStats = { jumps: 0, slides: 0, powerups: 0 }; this.dustT = 0; this.graceT = 0; this.prevZ = 0; this.deadT = 0;
  }
  start() {
    audio.init(); audio.resume(); audio.sfx('click');
    this.world.reset(); this.player.reset(); this.player.setCharacter(getData().selected);
    this.player.group.rotation.y = Math.PI * 0.9;
    this.powerups.levels = { ...getData().upgrades };
    this.particles.clear(); this.resetRun(); this.world.update(0, 0, 0);
    this.setState('playing'); audio.stopMusic(); audio.startMusic();
  }
  restart() { this.start(); }
  toMenu() {
    this.world.reset(); this.player.reset(); this.player.setCharacter(getData().selected); this.particles.clear(); this.resetRun();
    this.world.update(0, 0, 0); this.cam.snap(this.player, 'menu');
    this.setState('menu'); audio.init(); audio.stopMusic();
  }
  pause() { if (this.state !== 'playing') return; this.setState('paused'); audio.stopMusic(); }
  resume() { if (this.state !== 'paused') return; this.setState('playing'); audio.startMusic(); }
  togglePause() { if (this.state === 'playing') this.pause(); else if (this.state === 'paused') this.resume(); }
  setCharacter(id) { this.player.setCharacter(id); }

  move(d) { if (this.player.moveLane(d)) { audio.sfx('switch'); } }
  doJump() { if (this.player.jump()) { this.runStats.jumps++; audio.sfx('jump'); this.particles.emit(this.player.x, 0.1, this.player.z, 8, { color: 0xcccccc, speed: 1.5, life: 0.4 }); } }
  doSlide() { if (this.player.slide()) { this.runStats.slides++; audio.sfx('slide'); } }

  frame(t) {
    requestAnimationFrame((tt) => this.frame(tt));
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsN >= 90) { // uyarlanabilir çözünürlük
      const avg = this.fpsAcc / this.fpsN; this.fpsAcc = 0; this.fpsN = 0;
      if (avg > 1 / 40 && this.dprScale > 0.6) { this.dprScale -= 0.12; this.resize(); }
      else if (avg < 1 / 58 && this.dprScale < 1) { this.dprScale = Math.min(1, this.dprScale + 0.08); this.resize(); }
    }
    try { this.update(dt); this.renderer.render(this.scene, this.camera); } catch (e) { console.error(e); }
  }
  update(dt) {
    const p = this.player;
    if (this.state === 'menu') {
      p.animate(dt, 'idle'); this.world.update(dt, 0, 0); this.cam.update(dt, p, 0, 'menu');
      this.coins.update(dt, { x: 99, y: -99, z: 99 }, 99, 0, () => {}); this.particles.update(dt);
    } else if (this.state === 'playing') this.updatePlaying(dt);
    else if (this.state === 'dying') this.updateDying(dt);
    this.sky.position.copy(this.camera.position); this.stars.position.copy(this.camera.position);
    this.sun.position.set(p.x + 8, 18, p.z + 6); this.sun.target.position.set(p.x, 0, p.z - 6);
  }
  updatePlaying(dt) {
    const p = this.player; this.time += dt;
    const boost = this.powerups.isActive('boost');
    const base = Math.min(MAX_SPEED, BASE_SPEED + this.time * 0.16);
    const target = base * (boost ? 1.5 : 1);
    this.speed += (target - this.speed) * Math.min(1, dt * 3);
    const run = Math.min(1, 0.35 + (this.time / 0.9) * 0.65);
    this.prevZ = p.z;
    p.update(dt, this.speed * run, (x, z, f) => groundHeight(this.world.obstacles, x, z, f), boost);
    p.animate(dt, 'run', this.speed);
    if (p.landed) { audio.sfx('land'); this.particles.emit(p.x, 0.1, p.z, 10, { color: 0xdddddd, speed: 2, life: 0.4 }); }
    this.distance = -p.z; this.score = Math.floor(this.distance) + this.runCoins * 10;
    if (boost) this.graceT = 1.2; else if (this.graceT > 0) this.graceT -= dt;
    if (!boost && this.graceT <= 0) {
      const hit = checkCrash(this.world.obstacles, p);
      if (hit) { this.die(hit); return; }
    }
    const mag = this.powerups.isActive('magnet') ? 8 : 0; const dbl = this.powerups.isActive('double') ? 2 : 1;
    this.coins.update(dt, p, this.prevZ, mag, (x, y, z) => {
      this.runCoins += dbl; this.runGold += dbl; audio.sfx('coin');
      this.particles.emit(x, y, z, 6, { color: 0xffd54f, speed: 2.5, life: 0.4, gravity: -2 });
    });
    this.powerups.update(dt, p, this.prevZ, (type) => {
      this.powerups.activate(type); this.runStats.powerups++; audio.sfx('power');
      this.particles.emit(p.x, p.y + 1, p.z, 24, { color: POWER_DEF[type].color, speed: 4, life: 0.7 });
    });
    this.dustT -= dt;
    if (this.dustT <= 0 && p.onGround) {
      this.dustT = boost ? 0.02 : 0.07;
      this.particles.emit(p.x, p.y + 0.05, p.z + 0.3, boost ? 3 : 1, { color: boost ? 0x00e5ff : 0xb8b0a0, speed: boost ? 2 : 0.8, life: 0.45, gravity: 0, vz: 3 });
    }
    this.world.update(dt, p.z, this.distance); this.particles.update(dt);
    this.cam.update(dt, p, (this.speed - BASE_SPEED) / (MAX_SPEED * 1.5 - BASE_SPEED), 'play');
    this.emit('hud', this.hudData());
  }
  hudData() {
    const timers = {}; for (const k of Object.keys(POWER_DEF)) if (this.powerups.timers[k] > 0) timers[k] = this.powerups.timers[k] / this.powerups.maxT[k];
    return { score: this.score, coins: this.runCoins, distance: Math.floor(this.distance), timers };
  }
  die(hit) {
    const p = this.player;
    audio.sfx('crash'); audio.stopMusic(); p.die(); this.deadT = 0; this.crashObs = hit;
    this.cam.shake(0.7); this.particles.emit(p.x, p.y + 1, p.z, 50, { color: 0xff8a65, speed: 7, life: 0.9 });
    this.setState('dying');
  }
  updateDying(dt) {
    const p = this.player; this.deadT += dt;
    p.animate(dt, 'dead'); this.particles.update(dt);
    this.cam.update(dt, p, 0, 'play'); this.coins.update(dt, { x: 99, y: -99, z: 99 }, p.z + 1, 0, () => {});
    if (this.deadT > 1.1) this.finish();
  }
  finish() {
    const d = getData(); const st = d.stats;
    const dist = Math.floor(this.distance); const score = this.score;
    const record = score > d.highScore;
    if (record) d.highScore = score;
    d.bestDistance = Math.max(d.bestDistance, dist);
    st.totalCoins += this.runCoins; st.totalJumps += this.runStats.jumps; st.totalSlides += this.runStats.slides;
    st.totalPowerups += this.runStats.powerups; st.totalRuns += 1; st.totalDistance += dist;
    st.bestScore = Math.max(st.bestScore, score); st.bestCoins = Math.max(st.bestCoins, this.runCoins); st.bestDistance = Math.max(st.bestDistance, dist);
    d.gold += this.runGold; save();
    this.setState('over');
    this.emit('gameover', { score, highScore: d.highScore, coins: this.runCoins, distance: dist, record });
  }
}
