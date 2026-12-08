import { CHARACTERS } from '../player.js';
import { UPGRADES } from '../config.js';
import { getData, save, spendGold } from '../storage.js';
import { audio } from '../audio.js';
import { toast } from './hud.js';
import { charSvg } from './characters.js';

export class ShopPanel {
  constructor(game) { this.game = game; this.tab = 'chars'; }
  render(body) {
    const d = getData();
    let html = `<div class="tabs"><button class="tab ${this.tab === 'chars' ? 'on' : ''}" data-tab="chars">Karakterler</button><button class="tab ${this.tab === 'up' ? 'on' : ''}" data-tab="up">Güçlendirmeler</button></div>`;
    if (this.tab === 'chars') {
      html += '<div class="grid">' + CHARACTERS.map((c) => {
        const owned = d.owned.includes(c.id);
        return `<div class="card ${owned ? 'owned' : ''}">${charSvg(c)}<h3>${c.name}</h3><p>${c.desc}</p>
          <button class="btn small" data-buy="${c.id}" ${owned ? 'disabled' : ''}>${owned ? 'SAHİPSİN' : '🪙 ' + c.price}</button></div>`;
      }).join('') + '</div>';
    } else {
      html += '<div class="list">' + Object.keys(UPGRADES).map((k) => {
        const u = UPGRADES[k]; const lv = d.upgrades[k]; const cost = u.base * (lv + 1); const maxed = lv >= u.max;
        return `<div class="row"><div class="ico">${u.icon}</div><div class="info"><h3>${u.name}</h3><p>${u.desc} · Seviye ${lv}/${u.max}</p>
          <div class="lvl">${Array.from({ length: u.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="btn small" data-up="${k}" ${maxed ? 'disabled' : ''}>${maxed ? 'MAKS' : '🪙 ' + cost}</button></div>`;
      }).join('') + '</div>';
    }
    body.innerHTML = html;
    body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { this.tab = b.dataset.tab; audio.sfx('click'); this.render(body); }));
    body.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => {
      const c = CHARACTERS.find((x) => x.id === b.dataset.buy);
      if (!spendGold(c.price)) { audio.sfx('error'); toast('Yeterli altının yok!'); return; }
      d.owned.push(c.id); d.selected = c.id; save(); this.game.setCharacter(c.id); audio.sfx('buy'); toast(`${c.name} satın alındı!`); this.render(body);
    }));
    body.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.up; const u = UPGRADES[k]; const cost = u.base * (d.upgrades[k] + 1);
      if (d.upgrades[k] >= u.max) return;
      if (!spendGold(cost)) { audio.sfx('error'); toast('Yeterli altının yok!'); return; }
      d.upgrades[k] += 1; save(); audio.sfx('buy'); toast(`${u.name} geliştirildi!`); this.render(body);
    }));
  }
}
