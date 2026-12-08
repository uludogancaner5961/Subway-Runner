import './styles/main.css';
import './styles/menu.css';
import './styles/game.css';
import { Game } from './game.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { GameOver } from './ui/gameover.js';

const loading = document.getElementById('loading');
try {
  const game = new Game(document.getElementById('game-canvas'));
  new Hud(game); new Menu(game); new GameOver(game);
  game.toMenu();
  loading.classList.add('hidden');
  window.__game = game;
} catch (e) {
  console.error(e);
  loading.querySelector('.spinner').style.display = 'none';
  document.getElementById('loading-text').textContent = 'Oyun başlatılamadı. Tarayıcınızda WebGL açık olmalı (' + (e && e.message ? e.message : e) + ')';
}
