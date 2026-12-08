// Klavye + dokunmatik/fare kaydırma kontrolleri
export class Controls {
  constructor(el, h) {
    this.h = h; this.enabled = false; this.sx = 0; this.sy = 0; this.tracking = false;
    window.addEventListener('keydown', (e) => this.key(e));
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    const up = () => { this.tracking = false; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  key(e) {
    if (e.repeat) return;
    const k = e.key;
    if (k === 'Escape' || k === 'p' || k === 'P') { this.h.pause && this.h.pause(); e.preventDefault(); return; }
    if (!this.enabled) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.h.left();
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') this.h.right();
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') this.h.jump();
    else if (k === 'ArrowDown' || k === 's' || k === 'S') this.h.slide();
    else return;
    e.preventDefault();
  }
  down(e) { this.tracking = true; this.sx = e.clientX; this.sy = e.clientY; }
  move(e) {
    if (!this.tracking || !this.enabled) return;
    const dx = e.clientX - this.sx; const dy = e.clientY - this.sy;
    const T = 28;
    if (Math.abs(dx) < T && Math.abs(dy) < T) return;
    if (Math.abs(dx) > Math.abs(dy)) (dx > 0 ? this.h.right : this.h.left)();
    else (dy < 0 ? this.h.jump : this.h.slide)();
    this.sx = e.clientX; this.sy = e.clientY;
  }
}
