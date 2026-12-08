import { getData, save, subscribe, resetAll } from '../storage.js';
import { audio } from '../audio.js';
import { charById } from '../player.js';
import { CharactersPanel } from './characters.js';
import { ShopPanel } from './shop.js';
import { MissionsPanel, claimableCount } from './missions.js';

const $ = (id) => document.getElementById(id);

export class Menu {
  constructor(game) {
    this.game = game; this.menu = $('menu'); this.panel = $('panel'); this.body = $('panel-body'); this.current = null;
    this.panels = {
      characters: { title: 'KARAKTERLER', p: new CharactersPanel(game, () => this.open('shop')) },
      shop: { title: 'MARKET', p: new ShopPanel(game) },
      missions: { title: 'GÖREVLER', p: new MissionsPanel() },
      settings: { title: 'AYARLAR', p: { render: (b) => this.renderSettings(b) } },
      highscore: { title: 'EN YÜKSEK SKOR', p: { render: (b) => this.renderHigh(b) } }
    };
    this.menu.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => {
      audio.init(); audio.resume(); audio.sfx('click');
      const a = b.dataset.action; if (a === 'play') game.start(); else this.open(a);
    }));
    $('panel-close').addEventListener('click', () => { audio.sfx('click'); this.close(); });
    game.on('state', (s) => { this.menu.classList.toggle('hidden', s !== 'menu'); if (s !== 'menu') this.close(); else this.refresh(); });
    subscribe((d) => {
      document.querySelectorAll('.gold-display').forEach((e) => { e.textContent = d.gold.toLocaleString('tr-TR'); });
      this.refresh();
    });
  }
  refresh() {
    const n = claimableCount(); const b = $('mission-badge');
    b.textContent = n; b.classList.toggle('hidden', n === 0);
    $('menu-char-name').textContent = charById(getData().selected).name;
  }
  open(name) {
    const def = this.panels[name]; if (!def) return;
    this.current = name; $('panel-title').textContent = def.title;
    def.p.render(this.body); this.panel.classList.remove('hidden');
  }
  close() { this.current = null; this.panel.classList.add('hidden'); }
  renderHigh(body) {
    const d = getData(); const s = d.stats; const f = (n) => n.toLocaleString('tr-TR');
    body.innerHTML = `<div class="hs-big"><small>EN YÜKSEK SKOR</small><b>${f(d.highScore)}</b></div>
      <div class="stat-grid"><div><small>En uzun mesafe</small><b>${f(d.bestDistance)} m</b></div><div><small>Tek koşuda altın</small><b>${f(s.bestCoins)}</b></div>
      <div><small>Toplam oyun</small><b>${f(s.totalRuns)}</b></div><div><small>Toplam altın</small><b>${f(s.totalCoins)}</b></div>
      <div><small>Toplam mesafe</small><b>${f(s.totalDistance)} m</b></div><div><small>Toplam zıplama</small><b>${f(s.totalJumps)}</b></div></div>`;
  }
  renderSettings(body) {
    const st = getData().settings;
    body.innerHTML = `<div class="list">
      <div class="row"><div class="info"><h3>Müzik</h3></div><input type="range" id="set-music" min="0" max="1" step="0.05" value="${st.music}"></div>
      <div class="row"><div class="info"><h3>Efekt sesleri</h3></div><input type="range" id="set-sfx" min="0" max="1" step="0.05" value="${st.sfx}"></div>
      <div class="row"><div class="info"><h3>Sesi kapat</h3></div><input type="checkbox" id="set-mute" ${st.muted ? 'checked' : ''}></div>
      <div class="row"><div class="info"><h3>Grafik kalitesi</h3><p>Düşük: gölgesiz, daha akıcı</p></div>
        <select id="set-q"><option value="auto">Otomatik</option><option value="high">Yüksek</option><option value="low">Düşük</option></select></div>
      <div class="row"><div class="info"><h3>İlerlemeyi sıfırla</h3><p>Altın, karakterler ve skorlar silinir</p></div><button class="btn small danger" id="set-reset">SIFIRLA</button></div></div>`;
    $('set-q').value = st.quality;
    const apply = () => { save(); this.game.applySettings(); };
    $('set-music').addEventListener('input', (e) => { st.music = +e.target.value; apply(); });
    $('set-sfx').addEventListener('change', (e) => { st.sfx = +e.target.value; apply(); audio.sfx('coin'); });
    $('set-sfx').addEventListener('input', (e) => { st.sfx = +e.target.value; apply(); });
    $('set-mute').addEventListener('change', (e) => { st.muted = e.target.checked; apply(); });
    $('set-q').addEventListener('change', (e) => { st.quality = e.target.value; apply(); });
    $('set-reset').addEventListener('click', () => {
      if (window.confirm('Tüm ilerleme silinecek. Emin misin?')) { resetAll(); this.game.setCharacter(getData().selected); this.game.applySettings(); this.open('settings'); }
    });
  }
}
