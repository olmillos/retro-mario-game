'use strict';
/* sprites.js — pixel art + dibujado de sprites */
(() => {
  window.HERO = [
    '..HHHHHHHHHH....',
    '.HHHHHHHHHHHHH..',
    'HYYYYYYYYYYYYYH.',
    '.HHHHHHHHHHHHH..',
    '..SSSSSSSSSS....',
    '..SSSKSSSKSS....',
    '.SSSKWWKWWKSS...',
    '.SSSSKKSKKS.....',
    '..SSSSSSSSSS....',
    '...BBBBBBBBB....',
    '..BBBBBBBBBBB...',
    '..BBWWBBWWBB....',
    '..BBBBBBBBBBB...',
    '..RRRRRRRRRR....',
    '..RR.RRRR.RRR...',
    '..K..KKKK..K....'
  ];
  window.HERO_PAL = {
    H: '#e94560', Y: '#ffd166', S: '#f6c9a0', K: '#3a1f0f',
    W: '#ffffff', B: '#4a7cff', R: '#a32743'
  };

  window.GOOMBA = [
    '..BBBBBBBBBB....',
    '.BBBBBBBBBBBB...',
    'BBKBBBBBBBBKBB..',
    'BBKKBBBBBBKKBB..',
    'BBBBKBBBBKBBBB..',
    'BBBBBBBBBBBBBB..',
    '.BBBBBBBBBBBB...',
    '..BBBBBBBBBB....',
    '.K.KKKKKKKK.K...',
    '.KKKKKKKKKKKK...',
    '..KKKKKKKKKK....',
    '................',
    '................',
    '................',
    '................',
    '................'
  ];
  window.GOOMBA_PAL = { B: '#7a3c0f', K: '#3a1f0f' };

  window.BAT = [
    '....KKKKKK....',
    '..KKKKKKKKKK..',
    '.KKWWKKKKWWKK.',
    'KKKKKKKKKKKKKK',
    'KKKKKKKKKKKKKK',
    'KKWWKKKKKKWWKK',
    '.KKKKKKKKKKKK.',
    '..KKKKKKKKKK..',
    '....KKKKKK....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ];
  window.BAT_PAL = { K: '#3a1f0f', W: '#ffffff' };

  window.drawSprite = function (map, pal, x, y, scale, flip, squash, stretch) {
    const ctx = window._ctx;
    const w = 16, h = map.length;
    let sx = squash, sy = stretch;
    if (squash > 0) { sy = squash; sx = -squash * 0.5; }
    if (stretch > 0) { sx = stretch; sy = -stretch * 0.5; }
    const px = scale * (1 + sx * 0.05), py = scale * (1 + sy * 0.05);
    for (let r = 0; r < h; r++) {
      const row = map[r]; if (!row) continue;
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch]; if (!col) continue;
        const dx = flip ? (w - 1 - c) : c;
        ctx.fillStyle = col;
        ctx.fillRect(x + dx * px, y + r * py, px + 0.5, py + 0.5);
      }
    }
  };
})();
