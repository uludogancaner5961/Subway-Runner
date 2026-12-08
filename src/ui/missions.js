import { MISSIONS } from '../config.js';
import { getData, save } from '../storage.js';
import { audio } from '../audio.js';
import { toast } from './hud.js';

export function missionProgress(m) { return Math.min(m.target, getData().stats[m.key] || 0); }
export function claimableCount() { const d = getData(); return MISSIONS.filter((m) => !d.claimed[m.id] && missionProgress(m) >= m.target).length; }

export class MissionsPanel {
  render(body) {
    const d = getData();
    body.innerHTML = '<div class="list">' + MISSIONS.map((m) => {
      const p = missionProgress(m); const done = p >= m.target; const claimed = !!d.claimed[m.id];
      return `<div class="row"><div class="info"><h3>${m.text}</h3><p>${p.toLocaleString('tr-TR')} / ${m.target.toLocaleString('tr-TR')} · Ödül: 🪙 ${m.reward}</p>
        <div class="bar"><b style="width:${(p / m.target) * 100}%"></b></div></div>
        <button class="btn small ${done && !claimed ? 'glow' : ''}" data-m="${m.id}" ${done && !claimed ? '' : 'disabled'}>${claimed ? '✔ ALINDI' : done ? 'ÖDÜLÜ AL' : 'DEVAM'}</button></div>`;
    }).join('') + '</div>';
    body.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
      const m = MISSIONS.find((x) => x.id === b.dataset.m);
      if (d.claimed[m.id] || missionProgress(m) < m.target) return;
      d.claimed[m.id] = true; d.gold += m.reward; save(); audio.sfx('buy'); toast(`+${m.reward} altın kazandın!`); this.render(body);
    }));
  }
}
