import { audio } from '../audio.js';

const $ = (id) => document.getElementById(id);

export class GameOver {
  constructor(game) {
    this.el = $('gameover');
    game.on('gameover', (r) => {
      $('go-score').textContent = r.score.toLocaleString('tr-TR');
      $('go-high').textContent = r.highScore.toLocaleString('tr-TR');
      $('go-coins').textContent = r.coins; $('go-dist').textContent = r.distance + ' m';
      $('go-record').classList.toggle('hidden', !r.record);
      this.el.classList.remove('hidden');
    });
    game.on('state', (s) => { if (s !== 'over') this.el.classList.add('hidden'); });
    $('go-again').addEventListener('click', () => { audio.sfx('click'); game.restart(); });
    $('go-menu').addEventListener('click', () => { audio.sfx('click'); game.toMenu(); });
  }
}
