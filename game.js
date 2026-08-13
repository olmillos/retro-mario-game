'use strict';
/* game.js — motor: física, enemigos, input, HUD y bucle principal */
(() => {
  const TILE = window.TILE, ROWS = window.ROWS, COLS = window.COLS,
        W = window.W, H = window.H, GROUND_ROW = window.GROUND_ROW;

  const STEP = 1 / 60;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  ctx.imageSmoothingEnabled = false;
  window._ctx = ctx;

  // ---------- Estado global compartido con render.js ----------
  window.player = {
    x: 3 * TILE, y: GROUND_ROW * TILE - 28, w: 24, h: 28,
    vx: 0, vy: 0, onGround: false, facing: 1,
    jumps: 2, jumpBuffer: 0, coyote: 0, squash: 0, stretch: 0,
    star: 0, hurt: 0, dead: 0, coinCount: 0, score: 0, lives: 3, time: 0, walk: 0
  };
  window.camX = 0; window.shake = 0; window.state = 'title';
  window.particles = [];

  const $ = id => document.getElementById(id);
  const hudCoins = $('hudCoins'), hudScore = $('hudScore'),
        hudTime = $('hudTime'), hudLives = $('hudLives');
  const fmtTime = t => Math.floor(t / 60) + ':' + (Math.floor(t % 60) < 10 ? '0' : '') + Math.floor(t % 60);

  // ---------- Input ----------
  const input = { left: false, right: false, jump: false, jumpTap: false };
  const keys = {};
  window._input = input;

  // ---------- Nivel ----------
  let level, coins, enemies, spikes, stars, flagX;
  function loadLevel() {
    level = window.buildLevel();
    coins = level.coins; enemies = level.enemies; spikes = level.spikes; stars = level.stars;
    flagX = level.flagX;
    window.coins = coins; window.enemies = enemies; window.spikes = spikes;
    window.stars = stars; window.flagX = flagX; window.grid = window.getGrid();
  }
  loadLevel();

  function resetRun() {
    loadLevel();
    const p = window.player;
    p.x = 3 * TILE; p.y = GROUND_ROW * TILE - 28; p.vx = 0; p.vy = 0;
    p.onGround = false; p.facing = 1; p.jumps = 2; p.jumpBuffer = 0; p.coyote = 0;
    p.squash = 0; p.stretch = 0; p.star = 0; p.hurt = 0; p.dead = 0; p.walk = 0; p.time = 0;
    window.camX = 0; window.shake = 0; window.particles.length = 0;
    updateHUD();
  }

  // ---------- Partículas ----------
  function spawnP(x, y, color, n, spread) {
    for (let i = 0; i < n; i++)
      window.particles.push({
        x, y, vx: (Math.random() * 2 - 1) * spread, vy: -Math.random() * 3 - 1,
        life: 30 + Math.random() * 20, max: 50, color, size: 3 + Math.random() * 3
      });
  }
  window.spawnP = spawnP;

  function collectCoin(cx, cy) {
    const p = window.player;
    p.coinCount++; p.score += 100; sfx.coin();
    spawnP(cx, cy, '#ffd166', 6, 2);
  }
  window.collectCoin = collectCoin;

  // ---------- Física del jugador ----------
  function updatePlayer() {
    const p = window.player;
    if (p.dead > 0) { p.dead--; return; }
    if (p.hurt > 0) p.hurt--;

    const acc = 0.55, max = 4.2;
    if (input.right) { p.vx += acc; p.facing = 1; }
    else if (input.left) { p.vx -= acc; p.facing = -1; }
    else { p.vx -= p.vx * (p.onGround ? 0.30 : 0.05); }
    if (p.vx > max) p.vx = max;
    if (p.vx < -max) p.vx = -max;

    if (input.jumpTap) p.jumpBuffer = 8;
    if (p.jumpBuffer > 0) p.jumpBuffer--;
    if (p.onGround) p.coyote = 8; else if (p.coyote > 0) p.coyote--;

    if (p.jumpBuffer > 0) {
      const canJump = p.onGround || p.coyote > 0;
      const canDouble = !p.onGround && p.jumps > 0;
      if (canJump || canDouble) {
        p.vy = canDouble ? -7 : -11.5;
        p.onGround = false; p.jumps--; p.jumpBuffer = 0; p.stretch = 8;
        if (canDouble) { spawnP(p.x + p.w / 2, p.y + p.h, '#8ff', 6, 2); sfx.jump(); }
      }
    }

    p.vy += 0.5;
    if (p.vy > 10) p.vy = 10;

    // eje X
    p.x += p.vx;
    const xl = p.x, xr = p.x + p.w, top = p.y, bot = p.y + p.h;
    const c1 = Math.floor(xl / TILE), c2 = Math.floor(xr / TILE);
    const r1 = Math.floor(top / TILE), r2 = Math.floor(bot / TILE);
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
      if (window.SOLID[window.tileAt(c, r)] && bot > r * TILE && top < (r + 1) * TILE) {
        if (p.vx > 0) p.x = c * TILE - p.w - 0.01;
        else if (p.vx < 0) p.x = (c + 1) * TILE + 0.01;
        p.vx = 0;
      }
    }

    // eje Y
    p.y += p.vy;
    const top2 = p.y, bot2 = p.y + p.h;
    const c1b = Math.floor(p.x / TILE), c2b = Math.floor((p.x + p.w) / TILE);
    const r1b = Math.floor(top2 / TILE), r2b = Math.floor(bot2 / TILE);
    const wasGround = p.onGround; p.onGround = false;
    for (let r = r1b; r <= r2b; r++) for (let c = c1b; c <= c2b; c++) {
      const ch = window.tileAt(c, r);
      if (!window.SOLID[ch]) continue;
      if (p.vy > 0) {
        p.y = r * TILE - p.h; p.vy = 0; p.onGround = true; p.jumps = 2; p.squash = 6;
      } else if (p.vy < 0) {
        p.y = (r + 1) * TILE; p.vy = 0;
        if (ch === 'B') {
          window.grid[r][c] = '.';
          spawnP(c * TILE + TILE / 2, r * TILE + TILE / 2, '#c96a3a', 6, 3);
          sfx.brick();
        } else if (ch === '?') {
          window.grid[r][c] = 'U'; sfx.coin();
          p.coinCount++; p.score += 200;
          spawnP(c * TILE + TILE / 2, r * TILE, '#ffd166', 4, 2);
        }
      }
    }
    if (p.vy === 0) {
      // de pie: suelo sólido justo bajo los pies
      const r2 = Math.floor(bot2 / TILE);
      for (let c = Math.floor(p.x / TILE); c <= Math.floor((p.x + p.w) / TILE); c++) {
        if (window.SOLID[window.tileAt(c, r2)] && bot2 >= r2 * TILE) { p.onGround = true; break; }
      }
    }
    if (p.vy < -3) p.stretch = 8;
    if (p.onGround && !wasGround) p.squash = Math.min(7, Math.abs(p.vy) * 1.4);
    if (p.onGround && Math.abs(p.vx) > 0.3) p.walk += Math.abs(p.vx) * 0.35;
    if (p.squash > 0) p.squash--;
    if (p.stretch > 0) p.stretch--;

    // monedas
    for (const c of coins) {
      if (c.taken) continue;
      const cx = c.c * TILE + TILE / 2, cy = c.r * TILE + TILE / 2;
      if (Math.abs(p.x + p.w / 2 - cx) < TILE && Math.abs(p.y + p.h / 2 - cy) < TILE)
        { c.taken = true; collectCoin(cx, cy); }
    }
    // estrellas
    for (const s of stars) {
      const sx = s.c * TILE + TILE / 2, sy = s.r * TILE + TILE / 2;
      if (Math.abs(p.x + p.w / 2 - sx) < TILE && Math.abs(p.y + p.h / 2 - sy) < TILE) {
        s.r = -99; p.star = 480; sfx.star(); spawnP(sx, sy, '#ffd166', 14, 3);
      }
    }
    if (p.star > 0) p.star--;
  }

  // ---------- Enemigos ----------
  function hurtPlayer() {
    const p = window.player;
    if (p.hurt > 0 || p.star > 0 || p.dead > 0) return;
    if (p.lives > 1) {
      p.lives--; p.hurt = 70; window.shake = 8; sfx.hurt();
      p.vx = 0; p.vy = -3; p.onGround = false;
    } else {
      p.dead = 90; stopMusic(); sfx.lose(); window.shake = 10;
      $('overStats').textContent = `Monedas ${p.coinCount} · Puntos ${p.score} · Tiempo ${fmtTime(p.time)}`;
      $('overlayOver').classList.remove('hidden');
    }
    updateHUD();
  }
  window.hurtPlayer = hurtPlayer;

  function updateEnemies() {
    const p = window.player;
    for (const e of enemies) {
      if (!e.alive) continue;
      e.t++;
      if (e.type === 'G') {
        e.x += e.vx * e.dir;
        const r = Math.floor((e.y + e.h) / TILE);
        const cL = Math.floor(e.x / TILE), cR = Math.floor((e.x + e.w) / TILE);
        if (window.SOLID[window.tileAt(cL, r)]) e.dir = 1;
        else if (window.SOLID[window.tileAt(cR, r)]) e.dir = -1;
        if (e.dir < 0 && !window.SOLID[window.tileAt(cL - 1, r)]) e.dir = 1;
        else if (e.dir > 0 && !window.SOLID[window.tileAt(cR + 1, r)]) e.dir = -1;
        const below = Math.floor((e.y + e.h + 1) / TILE);
        const c = Math.floor((e.x + e.w / 2) / TILE);
        if (!window.SOLID[window.tileAt(c, below)]) e.y += 1.2;
        if (e.y > ROWS * TILE + 40) e.alive = false;
      } else {
        e.x += e.vx * e.dir;
        e.y = e.baseY + Math.sin(e.t * 0.06) * 8;
        if (Math.random() < 0.01) e.dir = -e.dir;
      }
      if (p.dead > 0 || p.hurt > 0) continue;
      const overlap = p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y;
      if (!overlap) continue;
      if (p.star > 0) {
        e.alive = false; p.score += 300; sfx.stomp(); window.shake = 6;
        spawnP(e.x + e.w / 2, e.y + e.h / 2, '#e94560', 8, 3);
        continue;
      }
      if (p.vy > 0 && p.y + p.h - e.y < 14) {
        e.alive = false; e.squashed = true;
        p.vy = -4.2; p.score += 200; sfx.stomp(); window.shake = 5;
        spawnP(e.x + e.w / 2, e.y + e.h - 4, '#fff', 6, 2);
      } else hurtPlayer();
    }
    // pinchos
    for (const s of spikes) {
      if (p.dead > 0 || p.hurt > 0) continue;
      const sx = s.c * TILE, sy = s.r * TILE;
      if (p.x < sx + TILE && p.x + p.w > sx && p.y < sy + TILE && p.y + p.h > sy) hurtPlayer();
    }
    // bandera final
    if (p.x + p.w >= flagX - 1 && p.dead === 0 && window.state === 'play') {
      window.state = 'win'; stopMusic(); sfx.flag(); sfx.win();
      p.score += Math.max(0, 1000 - Math.floor(p.time * 4));
      $('winStats').textContent = `Monedas ${p.coinCount} · Puntos ${p.score} · Tiempo ${fmtTime(p.time)}`;
      $('overlayWin').classList.remove('hidden');
    }
  }

  function checkPit() {
    const p = window.player;
    if (p.y > H + 60 && window.state === 'play' && p.dead === 0) {
      p.dead = 60; stopMusic(); sfx.lose(); window.shake = 10;
      $('overStats').textContent = `Monedas ${p.coinCount} · Puntos ${p.score} · Tiempo ${fmtTime(p.time)}`;
      $('overlayOver').classList.remove('hidden');
    }
  }

  // ---------- Update ----------
  let acc = 0, last = 0;
  function step() {
    if (window.state === 'play') {
      window.player.time += 1 / 60;
      updatePlayer(); updateEnemies(); checkPit();
      // partículas
      const parts = window.particles;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--;
        if (p.life <= 0) parts.splice(i, 1);
      }
      updateHUD();
      let target = window.player.x - W / 2 + window.player.w / 2;
      window.camX += (target - window.camX) * 0.06;
      window.camX = Math.max(0, Math.min(window.camX, COLS * TILE - W));
      if (window.shake > 0) window.shake--;
      input.jumpTap = false;
    } else if (window.state === 'win' || window.state === 'over') {
      const parts = window.particles;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--;
        if (p.life <= 0) parts.splice(i, 1);
      }
      if (window.shake > 0) window.shake--;
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    acc += dt;
    while (acc >= STEP) { step(); acc -= STEP; }
    window.renderFrame();
    window.requestAnimationFrame(loop);
  }

  function updateHUD() {
    const p = window.player;
    hudCoins.textContent = p.coinCount;
    hudScore.textContent = p.score;
    hudTime.textContent = fmtTime(p.time);
    hudLives.textContent = p.lives;
  }
  window.updateHUD = updateHUD;

  // ---------- UI ----------
  function bindBtn(id, set) {
    const el = $(id);
    const down = e => { e.preventDefault(); el.classList.add('active'); set(true); };
    const up = e => { e.preventDefault(); el.classList.remove('active'); set(false); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('touchstart', e => { e.preventDefault(); down(e); }, { passive: false });
    el.addEventListener('touchend', e => { e.preventDefault(); up(e); }, { passive: false });
  }
  bindBtn('btnLeft', v => input.left = v);
  bindBtn('btnRight', v => input.right = v);
  bindBtn('btnJump', v => { if (v) { input.jump = true; input.jumpTap = true; } else input.jump = false; });

  window.addEventListener('keydown', e => {
    if (e.repeat) { if (e.code === 'Space') input.jumpTap = false; }
    keys[e.code] = true;
    if (e.code === 'ArrowLeft') input.left = true;
    if (e.code === 'ArrowRight') input.right = true;
    if (e.code === 'Space') { if (!e.repeat) input.jumpTap = true; input.jump = true; }
    if (e.code === 'KeyP' && window.state === 'play') { window.state = 'pause'; $('overlayPause').classList.remove('hidden'); stopMusic(); }
  });
  window.addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.code === 'ArrowLeft') input.left = false;
    if (e.code === 'ArrowRight') input.right = false;
    if (e.code === 'Space') input.jump = false;
  });

  $('btnStart').addEventListener('click', () => {
    $('overlayTitle').classList.add('hidden'); resetRun(); window.state = 'play'; playMusic();
  });
  $('btnResume').addEventListener('click', () => {
    $('overlayPause').classList.add('hidden'); window.state = 'play'; playMusic();
  });
  $('btnRestart').addEventListener('click', () => {
    $('overlayPause').classList.add('hidden'); resetRun(); window.state = 'play'; playMusic();
  });
  $('btnRetry').addEventListener('click', () => {
    $('overlayOver').classList.add('hidden'); resetRun(); window.state = 'play'; playMusic();
  });
  $('btnWinRestart').addEventListener('click', () => {
    $('overlayWin').classList.add('hidden'); resetRun(); window.state = 'play'; playMusic();
  });

  // ---------- Tamaño del canvas (móvil) ----------
  function resize() {
    const availW = Math.min(window.innerWidth, 960) - 16;
    const availH = Math.max(120, window.innerHeight - 150);
    let cw = availW, ch = cw * H / W;
    if (ch > availH) { ch = availH; cw = ch * W / H; }
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- Arranque ----------
  last = performance.now();
  window.requestAnimationFrame(loop);
})();
