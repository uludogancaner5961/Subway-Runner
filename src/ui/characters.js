import { CHARACTERS } from '../player.js';
import { getData, save } from '../storage.js';
import { audio } from '../audio.js';
import { toast } from './hud.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function charSvg(c) {
  return `<svg viewBox="0 0 60 90" class="char-svg" aria-hidden="true">
    <rect x="18" y="52" width="9" height="28" rx="4" fill="${hex(c.pants)}"/><rect x="33" y="52" width="9" height="28" rx="4" fill="${hex(c.pants)}"/>
    <rect x="16" y="78" width="13" height="7" rx="3" fill="${hex(c.shoes)}"/><rect x="31" y="78" width="13" height="7" rx="3" fill="${hex(c.shoes)}"/>
    <rect x="15" y="28" width="30" height="28" rx="10" fill="${hex(c.shirt)}"/>
    <rect x="6" y="30" width="8" height="24" rx="4" fill="${hex(c.shirt)}"/><rect x="46" y="30" width="8" height="24" rx="4" fill="${hex(c.shirt)}"/>
    <circle cx="30" cy="17" r="12" fill="${hex(c.skin)}"/>
    <path d="M17 15 Q30 -2 43 15 Z" fill="${hex(c.hatColor)}"/>
    <circle cx="25" cy="18" r="1.8" fill="#222"/><circle cx="35" cy="18" r="1.8" fill="#222"/></svg>`;
}

export class CharactersPanel {
  constructor(game, openShop) { this.game = game; this.openShop = openShop; }
  render(body) {
    const d = getData();
    body.innerHTML = '<div class="grid">' + CHARACTERS.map((c) => {
      const owned = d.owned.includes(c.id); const sel = d.selected === c.id;
      return `<div class="card ${sel ? 'selected' : ''} ${owned ? '' : 'locked'}">
        ${charSvg(c)}<h3>${c.name}</h3><p>${c.desc}</p>
        <button class="btn small" data-id="${c.id}">${sel ? '✔ SEÇİLİ' : owned ? 'SEÇ' : '🔒 ' + c.price}</button></div>`;
    }).join('') + '</div>';
    body.querySelectorAll('button[data-id]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.id; const c = CHARACTERS.find((x) => x.id === id);
      if (!d.owned.includes(id)) { audio.sfx('error'); toast(`${c.name} kilitli — Market'ten satın al`); this.openShop(); return; }
      d.selected = id; save(); audio.sfx('click'); this.game.setCharacter(id); this.render(body);
    }));
  }
}
