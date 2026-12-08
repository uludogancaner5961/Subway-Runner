import { audio } from '../audio.js';
import { getData, save } from '../storage.js';
import { POWER_DEF } from '../powerups.js';

const $ = (id) => document.getElementById(id);

export function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}

export class Hud {
  constructor(game) {
    this.game = game; this.el = $('hud'); this.pause = $('pause');
    this.score = $('hud-score'); this.dist = $('hud-dist'); this.coins = $('hud-coins'); this.pw = $('hud-powerups'); this.banner = $('zone-banner');
    this.cache = {}; this.chips = {};
    $('btn-pause').addEventListener('click', () => { audio.sfx('click'); game.pause(); });
    $('btn-mute').addEventListener('click', () => this.toggleMute());
    $('pause-resume').addEventListener('click', () => { audio.sfx('click'); game.resume(); });
    $('pause-restart').addEventListener('click', () => game.restart());
    $('pause-menu').addEventListener('click', () => { audio.sfx('click'); game.toMenu(); });
    game.on('state', (s) => {
      this.el.classList.toggle('hidden', !['playing', 'paused', 'dying'].includes(s));
      this.pause.classList.toggle('hidden', s !== 'paused');
      if (s === 'playing' && !this.game.time) { this.pw.innerHTML = ''; this.chips = {}; }
      this.refreshMute();
    });
    game.on('hud', (d) => this.update(d));
    game.on('zone', (n) => { this.banner.textContent = n; this.banner.classList.add('show'); clearTimeout(this._bt); this._bt = setTimeout(() => this.banner.classList.remove('show'), 2600); });
  }
  toggleMute() {
    const st = getData().settings; st.muted = !st.muted; save(); this.game.applySettings(); this.refreshMute();
  }
  refreshMute() { $('btn-mute').textContent = getData().settings.muted ? '🔇' : '🔊'; }
  update(d) {
    if (this.cache.score !== d.score) { this.cache.score = d.score; this.score.textContent = d.score.toLocaleString('tr-TR'); }
    if (this.cache.dist !== d.distance) { this.cache.dist = d.distance; this.dist.textContent = d.distance + ' m'; }
    if (this.cache.coins !== d.coins) { this.cache.coins = d.coins; this.coins.textContent = d.coins; }
    for (const k of Object.keys(POWER_DEF)) {
      const v = d.timers[k];
      if (v !== undefined && !this.chips[k]) {
        const c = document.createElement('div'); c.className = 'pw-chip';
        c.innerHTML = `<span>${POWER_DEF[k].icon}</span><i><b></b></i>`; this.pw.appendChild(c); this.chips[k] = c;
      }
      if (v === undefined && this.chips[k]) { this.chips[k].remove(); delete this.chips[k]; }
      if (v !== undefined) this.chips[k].querySelector('b').style.width = (v * 100).toFixed(0) + '%';
    }
  }
}
