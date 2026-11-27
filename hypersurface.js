// Hypersurface — a looping 2D slice through 4D simplex noise, drawn as contours and heard as a drone.
// Self-contained ABX code-project script: no dependencies, Canvas 2D (no WebGL), Web Audio on click.
// 4D simplex noise after Stefan Gustavson, "Simplex noise demystified" (2005, public domain).
// Everything else: original, MIT.
(() => {
  'use strict';

  // ---------------------------------------------------------------- token data + seeded PRNG
  function readTokenData() {
    if (window.abxTokenData) return window.abxTokenData;
    try {
      const p = new URLSearchParams(location.search).get('abx');
      if (p) return JSON.parse(p);
    } catch (e) { /* fall through */ }
    let h = '0x';
    for (let i = 0; i < 64; i++) h += '0123456789abcdef'[(Math.random() * 16) | 0];
    return { tokenId: '0', seed: h };
  }
  const tokenData = readTokenData();
  const seedHex = String(tokenData.seed || '').replace(/^0x/i, '').padEnd(64, '0').slice(0, 64);

  let sa = parseInt(seedHex.slice(0, 8), 16) >>> 0;
  let sb = parseInt(seedHex.slice(8, 16), 16) >>> 0;
  let sc = parseInt(seedHex.slice(16, 24), 16) >>> 0;
  let sd = parseInt(seedHex.slice(24, 32), 16) >>> 0;
  function rnd() { // sfc32
    sa >>>= 0; sb >>>= 0; sc >>>= 0; sd >>>= 0;
    let t = (sa + sb) | 0;
    sa = sb ^ (sb >>> 9);
    sb = (sc + (sc << 3)) | 0;
    sc = (sc << 21) | (sc >>> 11);
    sd = (sd + 1) | 0;
    t = (t + sd) | 0;
    sc = (sc + t) | 0;
    return (t >>> 0) / 4294967296;
  }
  for (let i = 0; i < 24; i++) rnd();
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const range = (lo, hi) => lo + rnd() * (hi - lo);
  const irange = (lo, hi) => Math.floor(range(lo, hi + 1));

  // ---------------------------------------------------------------- 4D simplex noise
  const perm = new Uint8Array(512);
  {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  }
  const G = new Float32Array([
    0,1,1,1, 0,1,1,-1, 0,1,-1,1, 0,1,-1,-1, 0,-1,1,1, 0,-1,1,-1, 0,-1,-1,1, 0,-1,-1,-1,
    1,0,1,1, 1,0,1,-1, 1,0,-1,1, 1,0,-1,-1, -1,0,1,1, -1,0,1,-1, -1,0,-1,1, -1,0,-1,-1,
    1,1,0,1, 1,1,0,-1, 1,-1,0,1, 1,-1,0,-1, -1,1,0,1, -1,1,0,-1, -1,-1,0,1, -1,-1,0,-1,
    1,1,1,0, 1,1,-1,0, 1,-1,1,0, 1,-1,-1,0, -1,1,1,0, -1,1,-1,0, -1,-1,1,0, -1,-1,-1,0,
  ]);
  const F4 = (Math.sqrt(5) - 1) / 4;
  const G4 = (5 - Math.sqrt(5)) / 20;

  function corner(gi, x, y, z, w) {
    let t = 0.6 - x * x - y * y - z * z - w * w;
    if (t < 0) return 0;
    t *= t;
    const g = (gi & 31) * 4;
    return t * t * (G[g] * x + G[g + 1] * y + G[g + 2] * z + G[g + 3] * w);
  }

  function noise4(x, y, z, w) {
    const s = (x + y + z + w) * F4;
    const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), l = Math.floor(w + s);
    const t = (i + j + k + l) * G4;
    const x0 = x - (i - t), y0 = y - (j - t), z0 = z - (k - t), w0 = w - (l - t);

    let rx = 0, ry = 0, rz = 0, rw = 0;
    if (x0 > y0) rx++; else ry++;
    if (x0 > z0) rx++; else rz++;
    if (x0 > w0) rx++; else rw++;
    if (y0 > z0) ry++; else rz++;
    if (y0 > w0) ry++; else rw++;
    if (z0 > w0) rz++; else rw++;

    const i1 = rx >= 3 ? 1 : 0, j1 = ry >= 3 ? 1 : 0, k1 = rz >= 3 ? 1 : 0, l1 = rw >= 3 ? 1 : 0;
    const i2 = rx >= 2 ? 1 : 0, j2 = ry >= 2 ? 1 : 0, k2 = rz >= 2 ? 1 : 0, l2 = rw >= 2 ? 1 : 0;
    const i3 = rx >= 1 ? 1 : 0, j3 = ry >= 1 ? 1 : 0, k3 = rz >= 1 ? 1 : 0, l3 = rw >= 1 ? 1 : 0;

    const x1 = x0 - i1 + G4, y1 = y0 - j1 + G4, z1 = z0 - k1 + G4, w1 = w0 - l1 + G4;
    const x2 = x0 - i2 + 2 * G4, y2 = y0 - j2 + 2 * G4, z2 = z0 - k2 + 2 * G4, w2 = w0 - l2 + 2 * G4;
    const x3 = x0 - i3 + 3 * G4, y3 = y0 - j3 + 3 * G4, z3 = z0 - k3 + 3 * G4, w3 = w0 - l3 + 3 * G4;
    const x4 = x0 - 1 + 4 * G4, y4 = y0 - 1 + 4 * G4, z4 = z0 - 1 + 4 * G4, w4 = w0 - 1 + 4 * G4;

    const ii = i & 255, jj = j & 255, kk = k & 255, ll = l & 255;
    return 27 * (
      corner(perm[ii + perm[jj + perm[kk + perm[ll]]]], x0, y0, z0, w0) +
      corner(perm[ii + i1 + perm[jj + j1 + perm[kk + k1 + perm[ll + l1]]]], x1, y1, z1, w1) +
      corner(perm[ii + i2 + perm[jj + j2 + perm[kk + k2 + perm[ll + l2]]]], x2, y2, z2, w2) +
      corner(perm[ii + i3 + perm[jj + j3 + perm[kk + k3 + perm[ll + l3]]]], x3, y3, z3, w3) +
      corner(perm[ii + 1 + perm[jj + 1 + perm[kk + 1 + perm[ll + 1]]]], x4, y4, z4, w4)
    );
  }

  // ---------------------------------------------------------------- traits from the seed
  const PALETTES = [
    { name: 'Abyss', bg: '#04060c', ink: ['#16324f', '#1f6f8b', '#4fb3bf', '#a8e6cf', '#f4f7d9'], glow: true },
    { name: 'Ember', bg: '#0a0503', ink: ['#4a1408', '#9b2f17', '#de6a2a', '#f3a845', '#fde8b0'], glow: true },
    { name: 'Aurora', bg: '#02080a', ink: ['#0a3a36', '#11735b', '#35d07f', '#b0f5c6', '#ecfff5'], glow: true },
    { name: 'Ultraviolet', bg: '#06030e', ink: ['#2a0f52', '#5b2a98', '#a25bff', '#ff78d6', '#ffd9f4'], glow: true },
    { name: 'Paper', bg: '#eee8da', ink: ['#cfc5ae', '#9c8f77', '#5a5141', '#211d16', '#b23f28'], glow: false },
    { name: 'Cyanotype', bg: '#0e2c52', ink: ['#24507f', '#4f7cad', '#93b5dc', '#d6e5f5', '#ffffff'], glow: false },
  ];
  const SCALES = [
    { name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11] },
    { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
    { name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10] },
    { name: 'Hirajoshi', steps: [0, 2, 3, 7, 8] },
    { name: 'Whole tone', steps: [0, 2, 4, 6, 8, 10] },
    { name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10] },
  ];
  const WARPS = [{ name: 'Calm', amt: 0 }, { name: 'Folded', amt: 0.45 }, { name: 'Turbulent', amt: 0.95 }];
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const palette = pick(PALETTES);
  const scale = pick(SCALES);
  const warp = pick(WARPS);
  const rootMidi = irange(36, 47);
  const levels = irange(6, 15);
  const loopSecs = pick([24, 32, 40, 48]);
  const probeCount = pick([3, 4, 5]);
  const freq = range(1.5, 3.1);
  const orbit = range(0.55, 1.05);
  const offX = range(-50, 50), offY = range(-50, 50);

  const probes = [];
  for (let p = 0; p < probeCount; p++) {
    probes.push({
      fx: irange(1, 3), fy: irange(1, 3),
      px: range(0, Math.PI * 2), py: range(0, Math.PI * 2),
      ax: range(0.22, 0.36), ay: range(0.22, 0.36),
      x: 0.5, y: 0.5, v: 0.5, band: -1, flash: -10, flashColor: null, lastPluck: -10,
    });
  }

  const traits = {
    Palette: palette.name,
    Scale: scale.name,
    Root: NOTE_NAMES[rootMidi % 12],
    Contours: String(levels),
    Loop: loopSecs + 's',
    Probes: String(probeCount),
    Field: warp.name,
  };
  window.hypersurface = { traits, tokenData };

  // ---------------------------------------------------------------- colour helpers
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const inkRgb = palette.ink.map(hexRgb);
  function inkAt(u) {
    const f = Math.max(0, Math.min(1, u)) * (inkRgb.length - 1);
    const i = Math.min(inkRgb.length - 2, Math.floor(f)), r = f - i;
    const A = inkRgb[i], B = inkRgb[i + 1];
    return [A[0] + (B[0] - A[0]) * r, A[1] + (B[1] - A[1]) * r, A[2] + (B[2] - A[2]) * r];
  }
  const rgba = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')';
  const levelColor = [];
  for (let k = 0; k < levels; k++) levelColor.push(inkAt(levels === 1 ? 1 : k / (levels - 1)));

  // ---------------------------------------------------------------- the field
  // (zc, wc) walk a circle, so the field at time t + loopSecs equals the field at t.
  function field(x, y, zc, wc) {
    let px = x * freq + offX, py = y * freq + offY;
    if (warp.amt > 0) {
      const qx = noise4(px * 0.6 + 11.3, py * 0.6 - 4.1, zc * 0.6, wc * 0.6 + 3.7);
      const qy = noise4(px * 0.6 - 7.9, py * 0.6 + 2.3, wc * 0.6 - 5.1, zc * 0.6);
      px += warp.amt * qx; py += warp.amt * qy;
    }
    const v = noise4(px, py, zc, wc) + 0.38 * noise4(px * 2.13 + 19.1, py * 2.13 - 31.7, zc * 1.6, wc * 1.6);
    const n = v / 1.25;
    return 0.5 + 0.5 * (n < -1 ? -1 : n > 1 ? 1 : n);
  }

  // ---------------------------------------------------------------- canvas
  document.documentElement.style.cssText = 'margin:0;height:100%;background:' + palette.bg;
  document.body.style.cssText = 'margin:0;height:100%;overflow:hidden;background:' + palette.bg +
    ';display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'Hypersurface: animated contour lines of a 4D noise field. Click to hear it.');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const hint = document.createElement('div');
  hint.textContent = 'click to listen';
  hint.style.cssText = 'position:fixed;left:0;right:0;bottom:22px;text-align:center;' +
    'font:11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.32em;text-transform:uppercase;' +
    'color:' + palette.ink[palette.glow ? 3 : 2] + ';opacity:0;transition:opacity 1.2s;pointer-events:none';
  document.body.appendChild(hint);

  const under = document.createElement('canvas');
  const uctx = under.getContext('2d');
  let uimg = null;
  const bgRgb = hexRgb(palette.bg);
  const washStrength = palette.glow ? 0.42 : 0.22;

  let size = 0, dpr = 1, cols = 0, grid = null;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    size = Math.max(64, Math.min(window.innerWidth, window.innerHeight));
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    cols = Math.round(Math.max(90, Math.min(150, size / 5)));
    grid = new Float32Array((cols + 1) * (cols + 1));
    under.width = under.height = cols + 1;
    uimg = uctx.createImageData(cols + 1, cols + 1);
  }

  // soft colour wash of the field itself, drawn under the contour lines
  function wash() {
    const d = uimg.data, N = grid.length;
    for (let i = 0; i < N; i++) {
      const v = grid[i];
      const c = inkAt(v);
      const m = washStrength * v * v;
      const o = i * 4;
      d[o] = bgRgb[0] + (c[0] - bgRgb[0]) * m;
      d[o + 1] = bgRgb[1] + (c[1] - bgRgb[1]) * m;
      d[o + 2] = bgRgb[2] + (c[2] - bgRgb[2]) * m;
      d[o + 3] = 255;
    }
    uctx.putImageData(uimg, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // ---------------------------------------------------------------- marching squares
  const paths = [];
  function contours() {
    const n = cols + 1, W = canvas.width, step = W / cols;
    for (let k = 0; k < levels; k++) paths[k] = new Path2D();
    for (let gy = 0; gy < cols; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const i0 = gy * n + gx;
        const a = grid[i0], b = grid[i0 + 1], c = grid[i0 + n + 1], d = grid[i0 + n];
        const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
        const x0 = gx * step, y0 = gy * step;
        for (let k = 0; k < levels; k++) {
          const t = (k + 1) / (levels + 1);
          if (t < lo || t >= hi) continue;
          const idx = (a >= t ? 8 : 0) | (b >= t ? 4 : 0) | (c >= t ? 2 : 0) | (d >= t ? 1 : 0);
          // edge points: top (a-b), right (b-c), bottom (d-c), left (a-d)
          const tx = x0 + step * (t - a) / (b - a), ty = y0;
          const rx = x0 + step, ry = y0 + step * (t - b) / (c - b);
          const bx = x0 + step * (t - d) / (c - d), by = y0 + step;
          const lx = x0, ly = y0 + step * (t - a) / (d - a);
          const P = paths[k];
          switch (idx) {
            case 1: case 14: P.moveTo(lx, ly); P.lineTo(bx, by); break;
            case 2: case 13: P.moveTo(bx, by); P.lineTo(rx, ry); break;
            case 3: case 12: P.moveTo(lx, ly); P.lineTo(rx, ry); break;
            case 4: case 11: P.moveTo(tx, ty); P.lineTo(rx, ry); break;
            case 6: case 9: P.moveTo(tx, ty); P.lineTo(bx, by); break;
            case 7: case 8: P.moveTo(lx, ly); P.lineTo(tx, ty); break;
            case 5: case 10: {
              const centre = (a + b + c + d) * 0.25 >= t;
              if ((idx === 5) === centre) { P.moveTo(lx, ly); P.lineTo(tx, ty); P.moveTo(bx, by); P.lineTo(rx, ry); }
              else { P.moveTo(lx, ly); P.lineTo(bx, by); P.moveTo(tx, ty); P.lineTo(rx, ry); }
              break;
            }
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------- audio
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const nSteps = scale.steps.length;
  const degreeMidi = (deg, base) => base + scale.steps[((deg % nSteps) + nSteps) % nSteps] + 12 * Math.floor(deg / nSteps);

  let audio = null, sounding = false;
  function buildAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ac = new AC();
    const master = ac.createGain(); master.gain.value = 0;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.3;
    comp.connect(master); master.connect(ac.destination);
    const meter = ac.createAnalyser(); meter.fftSize = 2048; master.connect(meter);
    const buf = new Float32Array(meter.fftSize);
    window.hypersurface.level = () => { // output RMS, for testing
      meter.getFloatTimeDomainData(buf);
      let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      return Math.sqrt(s / buf.length);
    };

    const dry = ac.createGain(); dry.gain.value = 1; dry.connect(comp);
    const send = ac.createGain(); send.gain.value = 1;
    const delay = ac.createDelay(2); delay.delayTime.value = 60 / 140 * 1.5 * (loopSecs / 32);
    const fb = ac.createGain(); fb.gain.value = 0.42;
    const damp = ac.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 2400;
    const wet = ac.createGain(); wet.gain.value = 0.45;
    send.connect(delay); delay.connect(damp); damp.connect(fb); fb.connect(delay); damp.connect(wet); wet.connect(comp);

    const voices = probes.map((p, i) => {
      // probe 0 is the bass; the others take spread-out scale degrees
      const midi = i === 0 ? rootMidi :degreeMidi(i * 2, rootMidi + 12);
      const f = mtof(midi);
      const o1 = ac.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = f;
      const o2 = ac.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f; o2.detune.value = 7;
      const o3 = ac.createOscillator(); o3.type = 'sine'; o3.frequency.value = f / 2;
      const filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 400; filt.Q.value = 5;
      const g = ac.createGain(); g.gain.value = 0;
      const sub = ac.createGain(); sub.gain.value = i === 0 ? 0.6 : 0.15;
      o1.connect(filt); o2.connect(filt); o3.connect(sub); sub.connect(filt);
      filt.connect(g); g.connect(dry);
      const s = ac.createGain(); s.gain.value = 0.35; g.connect(s); s.connect(send);
      o1.start(); o2.start(); o3.start();
      return { filt, g };
    });
    return { ac, master, dry, send, voices };
  }

  function pluck(k, pan) {
    if (!audio || !sounding) return;
    const ac = audio.ac, now = ac.currentTime;
    const f = mtof(Math.min(96, degreeMidi(k, rootMidi + 24)));
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const o2 = ac.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.16, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    const g2 = ac.createGain(); g2.gain.value = 0.18;
    let out = g;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    o.connect(g); o2.connect(g2); g2.connect(g);
    out.connect(audio.dry); out.connect(audio.send);
    o.start(now); o2.start(now); o.stop(now + 1.9); o2.stop(now + 1.9);
  }

  function toggleSound() {
    if (!audio) audio = buildAudio();
    if (!audio) return;
    const ac = audio.ac, now = ac.currentTime;
    sounding = !sounding;
    if (sounding) {
      ac.resume();
      audio.master.gain.cancelScheduledValues(now);
      audio.master.gain.setTargetAtTime(0.85, now, 0.6);
    } else {
      audio.master.gain.cancelScheduledValues(now);
      audio.master.gain.setTargetAtTime(0, now, 0.25);
    }
    hint.style.opacity = '0';
    hintDone = true;
  }
  canvas.addEventListener('click', toggleSound);
  document.body.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); toggleSound(); } });

  // ---------------------------------------------------------------- pointer: slice depth (3rd axis)
  let depth = 0, depthTarget = 0;
  window.addEventListener('pointermove', (e) => {
    depthTarget = ((e.clientY / Math.max(1, window.innerHeight)) - 0.5) * 0.9;
  });
  window.addEventListener('pointerleave', () => { depthTarget = 0; });

  // ---------------------------------------------------------------- frame
  // Automated renderers (thumbnails) and ?still get the t = 0 frame, held, with no hint:
  // a capture taken at any moment is then the same image.
  const still = navigator.webdriver === true || /[?&]still(=|&|$)/.test(location.search);
  const start = performance.now();
  let firstFrame = true, hintDone = still;
  const TAU = Math.PI * 2;

  function frame(now) {
    const t = still ? 0 : (now - start) / 1000;
    const theta = TAU * (t / loopSecs);
    if (!still) depth += (depthTarget - depth) * 0.04;
    const zc = orbit * Math.cos(theta) + depth;
    const wc = orbit * Math.sin(theta);

    // sample the grid
    const n = cols + 1;
    for (let gy = 0; gy <= cols; gy++) {
      const y = gy / cols;
      for (let gx = 0; gx <= cols; gx++) grid[gy * n + gx] = field(gx / cols, y, zc, wc);
    }
    contours();

    const W = canvas.width;
    ctx.globalCompositeOperation = 'source-over';
    wash();
    const cell = W / cols;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(under, -cell / 2, -cell / 2, W + cell, W + cell);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const base = W / 700;
    for (let k = 0; k < levels; k++) {
      const u = levels === 1 ? 1 : k / (levels - 1);
      const col = levelColor[k];
      const index = k % 4 === 3;
      const lw = base * (0.7 + 1.5 * u * u) * (index ? 2.2 : 1);
      if (palette.glow) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(col, 0.07 + 0.08 * u);
        ctx.lineWidth = lw * 6;
        ctx.stroke(paths[k]);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = rgba(col, index ? 1 : 0.5 + 0.45 * u);
      ctx.lineWidth = lw;
      ctx.stroke(paths[k]);
    }

    // probes: move, sample, sound
    const eps = 1 / cols;
    for (let i = 0; i < probes.length; i++) {
      const p = probes[i];
      p.x = 0.5 + p.ax * Math.sin(p.fx * theta + p.px);
      p.y = 0.5 + p.ay * Math.sin(p.fy * theta + p.py);
      const v = field(p.x, p.y, zc, wc);
      const gx = field(p.x + eps, p.y, zc, wc) - v, gy = field(p.x, p.y + eps, zc, wc) - v;
      const slope = Math.min(1, Math.hypot(gx, gy) * cols * 0.18);
      p.v = v;

      const band = Math.floor(v * (levels + 1));
      if (p.band >= 0 && band !== p.band) {
        const k = Math.max(0, Math.min(levels - 1, Math.min(band, p.band)));
        p.flash = t; p.flashColor = levelColor[k];
        if (t - p.lastPluck > 0.09) { pluck(k, (p.x - 0.5) * 1.6); p.lastPluck = t; }
      }
      p.band = band;

      if (audio && sounding) {
        const ac = audio.ac, vc = audio.voices[i];
        const amp = 0.015 + 0.11 * v * v;
        vc.g.gain.setTargetAtTime(amp, ac.currentTime, 0.12);
        vc.filt.frequency.setTargetAtTime(180 + 2600 * slope * slope + 500 * v, ac.currentTime, 0.12);
      }

      // draw
      const cx = p.x * W, cy = p.y * W;
      const top = inkRgb[inkRgb.length - 1];
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = rgba(palette.glow ? top : inkRgb[3], 0.95);
      ctx.beginPath(); ctx.arc(cx, cy, base * 3.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(palette.glow ? top : inkRgb[3], 0.25 + 0.35 * v);
      ctx.lineWidth = base;
      ctx.beginPath(); ctx.arc(cx, cy, base * (8 + 14 * v), 0, TAU); ctx.stroke();
      const age = t - p.flash;
      if (age >= 0 && age < 1.2 && p.flashColor) {
        const e = age / 1.2;
        if (palette.glow) ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(p.flashColor, 0.9 * (1 - e));
        ctx.lineWidth = base * 1.6 * (1 - e) + base * 0.3;
        ctx.beginPath(); ctx.arc(cx, cy, base * (10 + 60 * Math.sqrt(e)), 0, TAU); ctx.stroke();
      }
    }

    if (firstFrame) {
      firstFrame = false;
      if (window.abx && typeof window.abx.traits === 'function') window.abx.traits(traits);
      if (window.abx && typeof window.abx.done === 'function') window.abx.done();
    }
    window.hypersurface.frameMs = performance.now() - now;
    window.hypersurface.audio = audio && { state: audio.ac.state, sounding, gain: audio.master.gain.value };
    if (!hintDone && t > 1.5) { hint.style.opacity = '0.75'; hintDone = true; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
