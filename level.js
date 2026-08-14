'use strict';
/* level.js — constantes, diseño del nivel y acceso a tiles */
(() => {
  const TILE = 32, ROWS = 12, COLS = 155, W = 480, H = 270, GROUND_ROW = 8;
  window.TILE = TILE;
  window.ROWS = ROWS;
  window.COLS = COLS;
  window.W = W; window.H = H;
  window.GROUND_ROW = GROUND_ROW;
  window.SOLID = { '#': true, 'B': true, '?': true, 'U': true, 'P': true };

  let grid;

  window.tileAt = function (c, r) {
    return c < 0 || c >= COLS || r < 0 || r >= ROWS ? '#' : grid[r][c];
  };
  window.getGrid = () => grid;

  function makeGoomba(c, r) {
    return { type: 'G', x: c * TILE + 4, y: r * TILE + 6, w: 26, h: 26,
             vx: 0.6, dir: -1, walk: 0, alive: true, squashed: false, t: 0 };
  }
  function makeBat(c, r) {
    return { type: 'F', x: c * TILE, y: r * TILE, w: 22, h: 18,
             vx: 1.4, dir: 1, alive: true, squashed: false, t: 0, baseY: r * TILE };
  }

  window.buildLevel = function () {
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
    for (let c = 0; c < COLS; c++) for (let r = GROUND_ROW; r < ROWS; r++) grid[r][c] = '#';
    const pits = [[22,27],[44,49],[68,73],[96,101],[124,129]];
    for (const [a,b] of pits)
      for (let c = a; c <= b; c++) for (let r = GROUND_ROW; r < ROWS; r++) grid[r][c] = '.';
    // plataformas de ladrillo sobre huecos
    for (let c = 68; c <= 73; c++) grid[6][c] = 'B';
    for (let c = 96; c <= 101; c++) grid[6][c] = 'B';
    for (let c = 124; c <= 129; c++) grid[6][c] = 'B';

    const set = (c, r, ch) => { if (c >= 0 && c < COLS) grid[r][c] = ch; };
    set(30,5,'?'); set(33,4,'?'); set(34,4,'?'); set(36,3,'B');
    set(40,3,'B'); set(41,3,'?');
    set(53,5,'?'); set(54,5,'?'); set(55,5,'?');
    set(60,4,'B'); set(61,4,'B'); set(62,4,'B');
    set(76,4,'?'); set(77,4,'^'); set(78,4,'?');
    set(84,6,'B'); set(85,6,'B'); set(86,6,'B');
    set(110,4,'B'); set(111,4,'?'); set(112,4,'B');
    set(133,4,'?'); set(134,4,'?');

    const putCoin = (c, r) => { if (c >= 0 && c < COLS) grid[r][c] = 'o'; };
    for (let c = 8; c <= 11; c++) putCoin(c, 7);
    for (let c = 15; c <= 17; c++) putCoin(c, 6);
    putCoin(25,7); putCoin(26,7);
    putCoin(47,4); putCoin(48,4);
    putCoin(70,4); putCoin(71,4);
    putCoin(98,4); putCoin(99,4);
    putCoin(114,7); putCoin(115,7); putCoin(116,7);

    // enemigos y pinchos
    const goombaCols = [14,20,26,34,46,58,64,72,82,92,108,118,132,140,147];
    const batCols = [45,98,115,127];
    const spikeCols = [50,74,104,126,137];

    const coins = [], enemies = [], spikes = [], stars = [];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const ch = grid[r][c];
      if (ch === 'o') coins.push({ c, r, taken: false });
      else if (ch === '^') stars.push({ c, r });
      else if (ch === 'G') enemies.push(makeGoomba(c, r));
      else if (ch === 'F') enemies.push(makeBat(c, r));
      else if (ch === 'S') spikes.push({ c, r });
      if (ch === 'o' || ch === '^' || ch === 'G' || ch === 'F' || ch === 'S') grid[r][c] = '.';
    }
    for (const c of goombaCols) enemies.push(makeGoomba(c, GROUND_ROW - 1));
    for (const c of batCols) enemies.push(makeBat(c, 4));
    for (const c of spikeCols) spikes.push({ c: c, r: GROUND_ROW - 1 });

    // bandera
    const flagCol = 152;
    for (let r = 2; r <= GROUND_ROW; r++) grid[r][flagCol] = 'P';

    return {
      coins, enemies, spikes, stars,
      flagX: flagCol * TILE, flagTopRow: 2
    };
  };
})();
