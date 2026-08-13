'use strict';
/* render.js — renderizado: fondo parallax, tiles, entidades, partículas */
(() => {
  const TILE = window.TILE, ROWS = window.ROWS, COLS = window.COLS,
        W = window.W, H = window.H, GROUND_ROW = window.GROUND_ROW;
  const ctx = window._ctx;

  // ---------- Fondo con parallax ----------
  function drawBackground() {
    // cielo
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#5c94fc');
    grad.addColorStop(0.7, '#8fc3ff');
    grad.addColorStop(1, '#b8d9ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // sol
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(W - 60, 46, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8a020';
    ctx.beginPath(); ctx.arc(W - 60, 46, 20, 0, 7); ctx.fill();

    // nubes (parallax)
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    const cloudX = (window.camX * 0.15) % 480;
    const clouds = [60, 210, 360];
    for (const cx of clouds) {
      const x = ((cx - cloudX + 480) % 480);
      ctx.fillRect(x, 64, 44, 10); ctx.fillRect(x + 8, 56, 28, 10);
    }

    // colinas lejanas (parallax)
    ctx.fillStyle = '#5aa83f';
    const hillX = (window.camX * 0.3) % 480;
    const hills = [0, 160, 320];
    for (const hx of hills) {
      const x = ((hx - hillX + 480) % 480);
      ctx.beginPath(); ctx.arc(x + 80, H + 40, 90, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 240, H + 40, 110, Math.PI, 0); ctx.fill();
    }
    // colinas cercanas
    ctx.fillStyle = '#3e7d2a';
    const hillX2 = (window.camX * 0.45) % 480;
    for (const hx of [0, 240]) {
      const x = ((hx - hillX2 + 480) % 480);
      ctx.beginPath(); ctx.arc(x + 120, H + 40, 70, Math.PI, 0); ctx.fill();
    }
  }

  // ---------- Tiles ----------
  function drawTile(ch, x, y) {
    switch (ch) {
      case '#':
        ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x, y + 4, TILE, TILE - 4);
        ctx.fillStyle = '#4a3520'; ctx.fillRect(x, y + TILE - 4, TILE, 4);
        ctx.fillStyle = '#6dbf41'; ctx.fillRect(x, y, TILE, 5);
        ctx.fillStyle = '#4d8a2f'; ctx.fillRect(x, y + 5, TILE, 2);
        break;
      case 'B':
        ctx.fillStyle = '#c96a3a'; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#e8a06a'; ctx.fillRect(x, y, TILE, 3);
        ctx.fillStyle = '#5a2f1a';
        ctx.fillRect(x, y + 8, TILE, 2); ctx.fillRect(x, y + 24, TILE, 2);
        ctx.fillRect(x + 14, y, 4, TILE);
        break;
      case '?':
        ctx.fillStyle = '#4a7cff'; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#8fb4ff'; ctx.fillRect(x, y, TILE, 3);
        ctx.fillStyle = '#1f2f6a'; ctx.fillRect(x, y + TILE - 3, TILE, 3);
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('?', x + TILE / 2, y + TILE / 2 + 2);
        break;
      case 'U':
        ctx.fillStyle = '#5a5a8a'; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#3a3a5a'; ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
        break;
      case 'o': {
        const bob = Math.sin(performance.now() * 0.004 + (x / TILE) * 0.3) * 3;
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2 + bob, 11, 0, 7); ctx.fill();
        ctx.fillStyle = '#e8a020'; ctx.fillRect(x + TILE / 2 - 3, y + TILE / 2 - 8 + bob, 6, 3);
        break;
      }
      case '^':
        ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
        ctx.fillStyle = '#e8a020'; ctx.fillRect(x + 6, y + 6, TILE - 12, 4);
        break;
      case 'P':
        ctx.fillStyle = '#4a7cff'; ctx.fillRect(x + TILE / 2 - 2, y, 4, TILE);
        ctx.fillStyle = '#ffd166'; ctx.fillRect(x + TILE / 2 - 2, y, 4, 8);
        break;
    }
  }

  function drawTiles() {
    const cam = window.camX;
    const c0 = Math.floor(cam / TILE) - 1, c1 = Math.floor((cam + W) / TILE) + 1;
    for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
      if (c < 0 || c >= COLS) continue;
      drawTile(window.grid[r][c], c * TILE - cam, r * TILE);
    }
  }

  // monedas y estrellas flotantes (objetos separados de la grid)
  function drawPickups() {
    const cam = window.camX;
    const now = performance.now();
    for (const c of window.coins) {
      if (c.taken) continue;
      const x = c.c * TILE + TILE / 2 - cam;
      const y = c.r * TILE + TILE / 2 + Math.sin(now * 0.004 + c.c * 0.3) * 3;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8a020'; ctx.fillRect(x - 3, y - 8, 6, 3);
    }
    for (const s of window.stars) {
      if (s.r < 0) continue;
      const x = s.c * TILE + TILE / 2 - cam;
      const y = s.r * TILE + TILE / 2;
      ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 10, y - 10, 20, 20);
      ctx.fillStyle = '#e8a020'; ctx.fillRect(x - 10, y - 10, 20, 4);
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 3, 6, 6);
    }
  }

  // ---------- Entidades ----------
  function drawEnemies() {
    const cam = window.camX;
    for (const e of window.enemies) {
      if (!e.alive) continue;
      const x = e.x - cam, y = e.y;
      if (e.squashed) {
        ctx.fillStyle = '#7a3c0f'; ctx.fillRect(x, y + 18, 26, 6);
        continue;
      }
      if (e.type === 'G') {
        const flip = e.dir < 0;
        window.drawSprite(window.GOOMBA, window.GOOMBA_PAL, x, y, 2, flip, 0, 0);
      } else {
        const flap = Math.sin(e.t * 0.3);
        if (flap < 0) {
          ctx.fillStyle = '#3a1f0f'; ctx.fillRect(x + 4, y, 14, 8); ctx.fillRect(x + 2, y + 6, 18, 6);
          ctx.fillStyle = '#fff'; ctx.fillRect(x + 5, y, 12, 2); ctx.fillRect(x + 3, y + 6, 16, 2);
        } else {
          window.drawSprite(window.BAT, window.BAT_PAL, x, y, 1.6, e.dir < 0, 0, 0);
        }
      }
    }
    for (const s of window.spikes) {
      const x = s.c * TILE - cam, y = s.r * TILE;
      ctx.fillStyle = '#c8c8d8';
      ctx.beginPath();
      ctx.moveTo(x, y + TILE); ctx.lineTo(x + TILE / 2, y); ctx.lineTo(x + TILE, y + TILE);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a7a8a';
      ctx.beginPath();
      ctx.moveTo(x, y + TILE - 4); ctx.lineTo(x + TILE / 2, y + 6); ctx.lineTo(x + TILE, y + TILE - 4);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawPlayerSprite() {
    const p = window.player, cam = window.camX;
    let x = Math.round(p.x - cam), y = Math.round(p.y);
    if (p.star > 0) {
      if (Math.sin(performance.now() * 0.02) > 0) ctx.globalAlpha = 0.5;
    } else if (p.hurt > 0) {
      if (Math.floor(p.hurt / 4) % 2 === 0) ctx.globalAlpha = 0.35;
    }
    window.drawSprite(window.HERO, window.HERO_PAL, x, y, 2, p.facing < 0, p.squash, p.stretch);
    ctx.globalAlpha = 1;
  }

  function drawParticles() {
    for (const p of window.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - window.camX, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Frame completo ----------
  window.renderFrame = function () {
    ctx.clearRect(0, 0, W, H);
    drawBackground();

    ctx.save();
    if (window.shake > 0) {
      const m = Math.min(window.shake, 12);
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    drawTiles();
    drawPickups();
    drawEnemies();
    drawPlayerSprite();
    drawParticles();
    ctx.restore();

    // bandera de fin (siempre visible)
    const cam = window.camX;
    const fx = 152 * TILE - cam, fy = 2 * TILE;
    ctx.fillStyle = '#4a7cff'; ctx.fillRect(fx + 6, fy, 4, 7 * TILE + 2);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(fx + 6, fy, 26, 8);
    ctx.fillStyle = '#e8a020'; ctx.fillRect(fx + 26, fy + 4, 8, 4);
  };
})();
