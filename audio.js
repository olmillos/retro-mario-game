'use strict';
/* audio.js — sonido chiptune (Web Audio) */
(() => {
  const AudioC = window.AudioContext || window.webkitAudioContext;
  let ac = null;

  window.ensureAudio = function () {
    if (!ac && AudioC) ac = new AudioC();
    if (ac && ac.state === 'suspended') ac.resume();
  };

  function tone(freq, dur, type, vol, slide) {
    if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) { o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur); }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol) {
    if (!ac) return;
    const t = ac.currentTime;
    const len = Math.ceil(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(g).connect(ac.destination);
    src.start(t);
  }

  window.sfx = {
    jump() { ensureAudio(); tone(280, .12, 'square', .13, 420); },
    coin() { ensureAudio(); tone(900, .08, 'square', .11); tone(1350, .13, 'square', .11, 300); },
    brick() { ensureAudio(); noise(.09, .18); tone(180, .08, 'square', .11, -80); },
    stomp() { ensureAudio(); noise(.10, .20); tone(520, .09, 'square', .15, -360); },
    hurt() { ensureAudio(); tone(260, .28, 'sawtooth', .15, -140); noise(.2, .1); },
    star() { ensureAudio(); tone(520, .07, 'square', .11, 260); tone(780, .07, 'square', .11, 390); tone(1040, .09, 'square', .11, 520); },
    flag() { ensureAudio(); for (let i = 0; i < 8; i++) setTimeout(() => tone(500 + i * 90, .1, 'square', .09), i * 90); },
    win() { ensureAudio(); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .18, 'square', .12), i * 140)); },
    lose() { ensureAudio(); [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .22, 'triangle', .14), i * 180)); }
  };

  // Música
  const melody = [
    [523,.11],[523,.11],[0,.22],[523,.11],[0,.11],[659,.11],[0,.22],
    [784,.11],[0,.11],[659,.22],[0,.22],[523,.22],
    [0,.11],[659,.11],[784,.22],[659,.22],[523,.22],
    [0,.11],[392,.11],[392,.11],[523,.22],[0,.22],[659,.22],
    [0,.11],[784,.22],[659,.11],[523,.11],[587,.22],[0,.22]
  ];
  let timer = null, note = 0;

  window.playMusic = function () {
    ensureAudio();
    if (!ac || timer) return;
    const step = () => {
      if (!ac) return;
      const [f, d] = melody[note % melody.length];
      if (f > 0) tone(f, d, 'triangle', .04);
      note++;
      timer = setTimeout(step, d * 1000 + 10);
    };
    step();
  };
  window.stopMusic = function () {
    if (timer) { clearTimeout(timer); timer = null; }
  };
})();
