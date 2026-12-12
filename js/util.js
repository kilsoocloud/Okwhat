// Hollowfall - core utilities
(function () {
  const OW = (window.OW = {});
  OW.TAU = Math.PI * 2;
  OW.rand = (a, b) => a + Math.random() * (b - a);
  OW.ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  OW.pick = (a) => a[Math.floor(Math.random() * a.length)];
  OW.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  OW.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  OW.lerp = (a, b, t) => a + (b - a) * t;
  OW.angDiff = (a, b) => {
    let d = (a - b) % OW.TAU;
    if (d > Math.PI) d -= OW.TAU;
    if (d < -Math.PI) d += OW.TAU;
    return d;
  };
  OW.fmt = (n) => {
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
    if (n < 10 && n !== Math.floor(n)) return n.toFixed(1);
    return Math.round(n) + '';
  };
  OW.pct = (v, d = 0) => (v * 100).toFixed(d) + '%';
  OW.time = (s) => {
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  OW.mulberry = (a) => () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  OW.Noise = function (seed) {
    const r = OW.mulberry(seed), N = 256, p = new Float32Array(N * N);
    for (let i = 0; i < p.length; i++) p[i] = r();
    const sm = (t) => t * t * (3 - 2 * t);
    this.v = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
      const g = (a, b) => p[(b & 255) * N + (a & 255)];
      const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    };
    this.fbm = (x, y, o = 4) => {
      let s = 0, a = 1, f = 1, t = 0;
      for (let i = 0; i < o; i++) { s += this.v(x * f, y * f) * a; t += a; a *= 0.5; f *= 2; }
      return s / t;
    };
  };
  // ---- pixel sprite helpers ----
  OW.mkSprite = (rows, pal) => {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    for (let j = 0; j < h; j++)
      for (let i = 0; i < rows[j].length; i++) {
        const col = pal[rows[j][i]];
        if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
      }
    return c;
  };
  OW.scaleSprite = (src, k) => {
    const c = document.createElement('canvas'); c.width = src.width * k; c.height = src.height * k;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };
  // Scale2x/EPX: doubles resolution and smooths diagonals while keeping pixel-art edges crisp
  OW.epx = (src) => {
    const w = src.width, h = src.height, s32 = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer);
    const out = document.createElement('canvas'); out.width = w * 2; out.height = h * 2;
    const ox = out.getContext('2d'), od = ox.createImageData(w * 2, h * 2), o32 = new Uint32Array(od.data.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const P = s32[y * w + x], A = y > 0 ? s32[(y - 1) * w + x] : P, B = x < w - 1 ? s32[y * w + x + 1] : P, C = x > 0 ? s32[y * w + x - 1] : P, D = y < h - 1 ? s32[(y + 1) * w + x] : P;
      let p1 = P, p2 = P, p3 = P, p4 = P;
      if (C === A && C !== D && A !== B) p1 = A;
      if (A === B && A !== C && B !== D) p2 = B;
      if (D === C && D !== B && C !== A) p3 = C;
      if (B === D && B !== A && D !== C) p4 = D;
      const oi = y * 2 * w * 2 + x * 2; o32[oi] = p1; o32[oi + 1] = p2; o32[oi + w * 2] = p3; o32[oi + w * 2 + 1] = p4;
    }
    ox.putImageData(od, 0, 0); return out;
  };
  // sprite with a glowing pixel outline; k = device pixels per sprite pixel
  OW.glowSprite = (src, color, k = 1) => {
    const M = 3 * k, c = document.createElement('canvas'); c.width = src.width + 2 * M; c.height = src.height + 2 * M;
    const x = c.getContext('2d');
    const s = document.createElement('canvas'); s.width = src.width; s.height = src.height;
    const sx = s.getContext('2d'); sx.drawImage(src, 0, 0);
    sx.globalCompositeOperation = 'source-in'; sx.fillStyle = color; sx.fillRect(0, 0, s.width, s.height);
    for (const [r, a] of [[3 * k, 0.18], [2 * k, 0.4], [1 * k, 1]])
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          x.globalAlpha = a; x.drawImage(s, M + dx, M + dy);
        }
    x.globalAlpha = 1; x.drawImage(src, M, M);
    return c;
  };
  OW.PAL = {
    k: '#0b0a10', w: '#d8d4c0', W: '#9c9886', g: '#5a7a3c', G: '#34502a', r: '#b02a30', R: '#601418',
    o: '#e07a2a', y: '#e8c840', b: '#3a5a9a', B: '#1c2c5a', p: '#8a3aa8', P: '#3c1a56', c: '#58c8d8',
    s: '#8a8a98', S: '#4a4a58', n: '#6a4a2a', N: '#3a2616', f: '#e8b890', t: '#7ad0c0', e: '#f4f4ff',
    l: '#c8e8ff', d: '#222030', h: '#7a1c1c', m: '#a8a0c0', x: '#ff5030',
  };
})();
