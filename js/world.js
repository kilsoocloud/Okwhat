// Hollowfall - procedural open world: biomes, ruins, roads, bridges, props
(function () {
  const OW = window.OW;
  const T = 16, W = 192, H = 192;
  const TL = { GRASS: 0, FOREST: 1, MUD: 2, SNOW: 3, ROCK: 4, HILL: 5, SHALLOW: 6, DEEP: 7, ROAD: 8, BRIDGE: 9, RUIN: 10, WALL: 11, ICE: 12 };
  const OB = { NONE: 0, TREE: 1, DEAD: 2, PINE: 3, BOULDER: 4, BUSH: 5, SHROOM: 6, PILLAR: 7, ROCK: 8 };
  const BLOCK_OBJ = new Set([1, 2, 3, 4, 7]);
  const COL = {
    [TL.GRASS]: ['#2c3a24', '#364630', '#23301d'], [TL.FOREST]: ['#1f2e1c', '#283a24', '#17241500'.slice(0, 7)],
    [TL.MUD]: ['#2b2a1f', '#3c4a26', '#22221a'], [TL.SNOW]: ['#8e9aae', '#a8b4c6', '#7a869a'],
    [TL.ROCK]: ['#484640', '#58564e', '#3a3832'], [TL.HILL]: ['#3a4430', '#465238', '#2e3826'],
    [TL.SHALLOW]: ['#1f3d58', '#27506e', '#183248'], [TL.DEEP]: ['#0f2038', '#142a48', '#0b1830'],
    [TL.ROAD]: ['#5a4a38', '#6a5a46', '#4a3c2c'], [TL.BRIDGE]: ['#6b4a2a', '#7c5a34', '#4a321c'],
    [TL.RUIN]: ['#55504a', '#625c54', '#474240'], [TL.WALL]: ['#6e6a64', '#8a857c', '#3e3b38'], [TL.ICE]: ['#6a8aa8', '#8aaac8', '#587890'],
  };
  const MINI = { 0: '#3a4a2e', 1: '#243a22', 2: '#38381e', 3: '#b0bccc', 4: '#585650', 5: '#4a5a3a', 6: '#2a5070', 7: '#142a48', 8: '#8a7050', 9: '#8a6a3a', 10: '#706a60', 11: '#9a958c', 12: '#8aaac8' };

  const genWorldInner = function (seed) {
    const rng = OW.mulberry(seed);
    const nE = new OW.Noise(seed), nT = new OW.Noise(seed + 7), nM = new OW.Noise(seed + 13), nD = new OW.Noise(seed + 21);
    const tiles = new Uint8Array(W * H), obj = new Uint8Array(W * H), biome = new Uint8Array(W * H);
    const cx = W / 2, cy = H / 2;
    const idx = (x, y) => y * W + x;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = nE.fbm(x * 0.035, y * 0.035, 4), t = nT.fbm(x * 0.02 + 50, y * 0.02, 3), m = nM.fbm(x * 0.03, y * 0.03 + 90, 3);
      let b = 0;
      const dc = Math.hypot(x - cx, y - cy);
      if (t < 0.4 && dc > 22) b = 4; else if (m > 0.55 && e < 0.52 && dc > 18) b = 2; else if (e > 0.58) b = 3; else if (m > 0.47) b = 1;
      if (dc < 14) b = 0;
      biome[idx(x, y)] = b;
      let tl = [TL.ROCK, TL.FOREST, TL.MUD, TL.HILL, TL.SNOW][b];
      if (b === 0) tl = nD.v(x * 0.2, y * 0.2) > 0.4 ? TL.GRASS : TL.ROCK;
      const wl = b === 2 ? 0.4 : 0.32;
      if (e < wl && dc > 16) tl = e < wl - 0.05 ? TL.DEEP : TL.SHALLOW;
      if (tl === TL.DEEP && b === 4) tl = TL.ICE; // frozen lakes
      tiles[idx(x, y)] = tl;
      if (tl !== TL.SHALLOW && tl !== TL.DEEP && tl !== TL.ICE && dc > 6) {
        const r = rng();
        if (b === 1 && r < 0.12) obj[idx(x, y)] = OB.TREE;
        else if (b === 2) obj[idx(x, y)] = r < 0.04 ? OB.DEAD : r < 0.09 ? OB.SHROOM : 0;
        else if (b === 3) obj[idx(x, y)] = r < 0.011 ? OB.BOULDER : r < 0.05 ? OB.ROCK : r < 0.10 ? OB.BUSH : 0;
        else if (b === 4) obj[idx(x, y)] = r < 0.07 ? OB.PINE : r < 0.078 ? OB.BOULDER : r < 0.115 ? OB.ROCK : 0;
        else if (b === 0) obj[idx(x, y)] = r < 0.011 ? OB.BOULDER : r < 0.04 ? OB.ROCK : r < 0.09 ? OB.BUSH : 0;
      }
    }
    const props = [];
    const land = (x, y) => x > 2 && y > 2 && x < W - 3 && y < H - 3 && ![TL.DEEP, TL.SHALLOW, TL.WALL, TL.ICE].includes(tiles[idx(x, y)]) && !BLOCK_OBJ.has(obj[idx(x, y)]);
    // ruins
    const ruins = [{ x: cx, y: cy, w: 9, h: 9, start: true }];
    for (let tries = 0; tries < 200 && ruins.length < 22; tries++) {
      const x = OW.ri(10, W - 20), y = OW.ri(10, H - 20), w = OW.ri(6, 11), h = OW.ri(6, 10);
      if (!land(x, y) || ruins.some((r) => Math.hypot(r.x - x, r.y - y) < 20)) continue;
      ruins.push({ x, y, w, h });
    }
    for (const r of ruins) {
      const x0 = Math.floor(r.x - r.w / 2), y0 = Math.floor(r.y - r.h / 2);
      for (let y = y0; y < y0 + r.h; y++) for (let x = x0; x < x0 + r.w; x++) {
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
        const edge = x === x0 || y === y0 || x === x0 + r.w - 1 || y === y0 + r.h - 1;
        const i = idx(x, y); obj[i] = 0;
        if (edge && !r.start) {
          const door = (x === x0 + (r.w >> 1) && (y === y0 || y === y0 + r.h - 1)) || (y === y0 + (r.h >> 1) && (x === x0 || x === x0 + r.w - 1));
          tiles[i] = !door && rng() > 0.28 ? TL.WALL : TL.RUIN;
        } else { tiles[i] = TL.RUIN; if (!edge && !r.start && rng() < 0.07) obj[i] = OB.PILLAR; }
      }
      const px = (r.x) * T + 8, py = (r.y) * T + 8;
      obj[idx(Math.floor(r.x), Math.floor(r.y))] = 0;
      if (r.start) { props.push({ t: 'shrine', x: px - 24, y: py - 20, sh: OW.SHRINES[0] }, { t: 'chest', x: px + 24, y: py - 20, tier: 0 }); }
      else {
        props.push({ t: 'chest', x: px, y: py, tier: Math.random() < 0.35 ? 2 : 1 });
        if (Math.random() < 0.5) props.push({ t: 'shrine', x: px + 20, y: py + 14, sh: OW.pick(OW.SHRINES) });
      }
    }
    // roads + bridges
    // roads: smooth curved paths (cubic bezier with sideways bow) stamped as ~2-tile-wide brushes; ruins linked to their nearest neighbours
    const road = (x0, y0, x1, y1) => {
      const len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / len, ny = (x1 - x0) / len, b1 = (Math.random() - 0.5) * len * 0.45, b2 = (Math.random() - 0.5) * len * 0.45;
      const c1x = x0 + (x1 - x0) * 0.33 + nx * b1, c1y = y0 + (y1 - y0) * 0.33 + ny * b1, c2x = x0 + (x1 - x0) * 0.66 + nx * b2, c2y = y0 + (y1 - y0) * 0.66 + ny * b2;
      const steps = Math.ceil(len * 2.2), ph = Math.random() * 6.28;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, u = 1 - t, wob = Math.sin(t * 9 + ph) * 0.7 * Math.sin(t * Math.PI);
        const px = u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x1 + nx * wob, py = u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y1 + ny * wob;
        for (let yy = Math.floor(py - 1.2); yy <= Math.ceil(py + 1.2); yy++) for (let xx = Math.floor(px - 1.2); xx <= Math.ceil(px + 1.2); xx++) {
          if (xx < 1 || yy < 1 || xx >= W - 1 || yy >= H - 1 || Math.hypot(xx - px, yy - py) > 1.05) continue;
          const i2 = idx(xx, yy), tt = tiles[i2]; if (tt === TL.WALL || tt === TL.RUIN || tt === TL.BRIDGE) continue;
          tiles[i2] = tt === TL.DEEP || tt === TL.SHALLOW || tt === TL.ICE ? TL.BRIDGE : TL.ROAD; obj[i2] = 0;
        }
      }
    };
    const linked = new Set();
    for (const a of ruins) {
      const near = ruins.filter((r) => r !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)).slice(0, 2);
      for (const b of near) { const k = ruins.indexOf(a) < ruins.indexOf(b) ? ruins.indexOf(a) + '-' + ruins.indexOf(b) : ruins.indexOf(b) + '-' + ruins.indexOf(a); if (linked.has(k)) continue; linked.add(k); road(Math.floor(a.x), Math.floor(a.y), Math.floor(b.x), Math.floor(b.y)); }
    }
    { const start = ruins.reduce((m, r) => (Math.hypot(r.x - cx, r.y - cy) < Math.hypot(m.x - cx, m.y - cy) ? r : m), ruins[0]); // make sure the whole network is connected to the start
      const comp = (s0) => { const seen = new Set([s0]); let ch = true; while (ch) { ch = false; for (const k of linked) { const [i, j] = k.split('-').map(Number); if (seen.has(ruins[i]) !== seen.has(ruins[j])) { seen.add(ruins[i]); seen.add(ruins[j]); ch = true; } } } return seen; };
      for (let g = 0; g < 30; g++) { const seen = comp(start); if (seen.size >= ruins.length) break; let best = null; for (const a of seen) for (const b of ruins) if (!seen.has(b)) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (!best || d < best.d) best = { a, b, d }; }
        linked.add(ruins.indexOf(best.a) + '-' + ruins.indexOf(best.b)); road(Math.floor(best.a.x), Math.floor(best.a.y), Math.floor(best.b.x), Math.floor(best.b.y)); } }
    for (const r of ruins) { // keep doorways clear
      obj[idx(Math.floor(r.x), Math.floor(r.y))] = 0;
    }
    // scattered props
    const scatter = (n, fn, minD = 8) => {
      for (let i = 0, g = 0; i < n && g < n * 30; g++) {
        const x = OW.ri(3, W - 4), y = OW.ri(3, H - 4);
        if (!land(x, y) || Math.hypot(x - cx, y - cy) < minD) continue;
        if (props.some((q) => Math.hypot(q.x - (x * T + 8), q.y - (y * T + 8)) < 30)) continue; // never stack props
        fn(x * T + 8, y * T + 8, biome[idx(x, y)]); i++;
      }
    };
    scatter(60, (x, y) => props.push({ t: 'chest', x, y, tier: Math.random() < 0.2 ? 1 : 0 }));
    scatter(60, (x, y) => props.push({ t: 'shrine', x, y, sh: OW.pick(OW.SHRINES) }));
    const ALT = [
      { n: '+4 to a random attribute', f: (p) => { const k = OW.pick(OW.ATTRS); p.perm.attrs[k] = (p.perm.attrs[k] || 0) + 4; return `+4 ${OW.ATTR[k].name}`; } },
      { n: '+10% max health', f: (p) => { p.perm.hpPct += 0.1; return '+10% max health'; } },
      { n: '+6% experience', f: (p) => { p.perm.xpPct += 0.06; return '+6% experience'; } },
      { n: '+5% damage', f: (p) => { p.perm.dmgPct += 0.05; return '+5% damage'; } },
      { n: '+1 to all attributes', f: (p) => { OW.ATTRS.forEach((k) => (p.perm.attrs[k] = (p.perm.attrs[k] || 0) + 1)); return '+1 all attributes'; } },
    ];
    scatter(5, (x, y) => props.push({ t: 'anvil', x, y, uses: 0 }), 12);
    scatter(18, (x, y) => props.push({ t: 'altar', x, y, alt: OW.pick(ALT) }), 14);
    scatter(10, (x, y) => props.push({ t: 'secret', x, y }), 20);
    scatter(14, (x, y, b) => { if (b === 1 || b === 2) props.push({ t: 'spring', x, y }); }, 12);
    // ---- minimap image ----
    const mini = document.createElement('canvas'); mini.width = W; mini.height = H;
    { const mg = mini.getContext('2d'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { mg.fillStyle = MINI[tiles[idx(x, y)]]; mg.fillRect(x, y, 1, 1); } }
    // ---- decorations (non-blocking, purely visual; generated after everything else with their own RNG so seeds stay stable) ----
    const decor = [], dr = OW.mulberry((seed ^ 0xdec0de) >>> 0), rr = (a, b) => a + dr() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1));
    const dput = (t, x, y, v) => decor.push({ t, x, y, v: v === undefined ? ri(0, 2) : v, ph: dr() * 6.28 });
    const dland = (px, py) => { const tx = Math.floor(px / T), ty = Math.floor(py / T); return land(tx, ty); };
    for (let n = 0, g = 0; n < 10 && g < 600; g++) { // graveyards
      const x = ri(8, W - 9), y = ri(8, H - 9); if (!land(x, y) || Math.hypot(x - cx, y - cy) < 14) continue; n++;
      const gx = x * T + 8, gy = y * T + 8, cnt = ri(6, 11);
      for (let i = 0; i < cnt; i++) { const px = gx + ((i % 4) - 1.5) * 20 + rr(-3, 3), py = gy + Math.floor(i / 4) * 22 + rr(-3, 3); if (dland(px, py)) dput('grave', px, py, ri(0, 3)); }
      dput('lantern', gx - 28, gy - 14); if (dland(gx + 30, gy + 6)) dput('corpse', gx + 30, gy + 6); dput('bones', gx + 4, gy + 44 > 0 ? gy + 40 : gy);
    }
    for (let n = 0, g = 0; n < 90 && g < 900; g++) { const x = ri(4, W - 5), y = ri(4, H - 5); if (!land(x, y) || Math.hypot(x - cx, y - cy) < 6) continue; n++; dput('corpse', x * T + rr(2, 14), y * T + rr(2, 14), ri(0, 3)); }
    for (let n = 0, g = 0; n < 110 && g < 900; g++) { const x = ri(4, W - 5), y = ri(4, H - 5); if (!land(x, y)) continue; n++; dput('bones', x * T + rr(2, 14), y * T + rr(2, 14), ri(0, 2)); }
    for (let n = 0, g = 0; n < 14 && g < 600; g++) { const x = ri(6, W - 7), y = ri(6, H - 7); if (!land(x, y) || Math.hypot(x - cx, y - cy) < 8) continue; n++; dput('camp', x * T + 8, y * T + 8, ri(0, 1)); if (dland(x * T + 26, y * T + 10)) dput('corpse', x * T + 26, y * T + 10, 0); }
    let roadN = 0; for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const t = tiles[idx(x, y)]; // roads: lanterns and signposts
      if (t === TL.ROAD && dr() < 0.045) { const side = dr() < 0.5 ? -1 : 1, px = x * T + 8 + side * 9, py = y * T + 8; if (dland(px, py)) { dput(dr() < 0.12 ? 'sign' : 'lantern', px, py); roadN++; } }
      else if (t === TL.RUIN && dr() < 0.022) dput(['torch', 'banner', 'lantern', 'bones', 'web'][ri(0, 4)], x * T + 8, y * T + 8);
      else if (t === TL.FOREST && dr() < 0.004) dput('web', x * T + 8, y * T + 8);
      else if ((t === TL.GRASS || t === TL.MUD) && dr() < 0.0025) dput('skullpile', x * T + 8, y * T + 8); }
    // ---- chunked 4x renderer (lazy + cached), with baked shadows ----
    const RS = 4, CS = 8, CW = CS * T, NCX = Math.ceil(W / CS), NCY = Math.ceil(H / CS), cache = new Map();
    const hr = (x, y, k) => { let h = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 7919, 668265263) ^ Math.imul(k + 17, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], RGB = {}; for (const k in COL) RGB[k] = COL[k].map(hex);
    const nG = new OW.Noise(seed + 101), nW = new OW.Noise(seed + 131);
    const tl = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : tiles[y * W + x]);
    const renderChunk = (ccx, ccy) => {
      const c = document.createElement('canvas'); c.width = c.height = CW * RS;
      const g = c.getContext('2d'); g.scale(RS, RS); g.translate(-ccx * CW, -ccy * CW); g.imageSmoothingEnabled = false;
      const xa = Math.max(0, ccx * CS - 2), xb = Math.min(W - 1, ccx * CS + CS + 1), ya = Math.max(0, ccy * CS - 2), yb = Math.min(H - 1, ccy * CS + CS + 1);
      // organic base: per-sample colour from low-freq noise, with domain-warped tile borders (no per-tile grid)
      { const S = 0.5, N = Math.round(CW / S), img = g.createImageData(N, N), d32 = new Uint32Array(img.data.buffer), ox = ccx * CW, oy = ccy * CW;
        const crisp = (t) => t === TL.WALL || t === TL.BRIDGE || t === TL.RUIN || t === -1;
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const wx = ox + (i + 0.5) * S, wy = oy + (j + 0.5) * S;
          const t0 = tl(Math.floor(wx / T), Math.floor(wy / T)); let t = t0;
          if (!crisp(t0)) { const t1 = tl(Math.floor((wx + (nW.v(wx / 14, wy / 14) - 0.5) * 7) / T), Math.floor((wy + (nW.v(wx / 14 + 50, wy / 14 + 50) - 0.5) * 7) / T)); if (!crisp(t1)) t = t1; }
          const m = nG.fbm(wx / 22, wy / 22, 3), f = nG.v(wx / 4 + 90, wy / 4 + 90), gr = hr(i + ccx * 4096, j + ccy * 4096, 7), br = 1 + (f - 0.5) * 0.2 + (gr - 0.5) * 0.07;
          const cf = (tt) => { const rgb = RGB[tt === -1 ? TL.GRASS : tt === TL.WALL ? TL.RUIN : tt], water = tt === TL.DEEP || tt === TL.SHALLOW || tt === TL.ICE, a = rgb[0], b2 = m > 0.5 ? rgb[1] : rgb[2], k = Math.min(1, Math.abs(m - 0.5) * (water ? 1.4 : 2.2)) * 0.85; return [(a[0] + (b2[0] - a[0]) * k), (a[1] + (b2[1] - a[1]) * k), (a[2] + (b2[2] - a[2]) * k)]; };
          let c = null;
          if (t0 !== TL.WALL && t0 !== TL.RUIN && t0 !== TL.BRIDGE) { // smooth road edges: bilinear road field + soft threshold
            const fx = wx / T - 0.5, fy = wy / T - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), ux = fx - ix, uy = fy - iy;
            const q = (xx, yy) => (tl(xx, yy) === TL.ROAD ? 1 : 0), fld = q(ix, iy) * (1 - ux) * (1 - uy) + q(ix + 1, iy) * ux * (1 - uy) + q(ix, iy + 1) * (1 - ux) * uy + q(ix + 1, iy + 1) * ux * uy;
            if (fld > 0.02 && fld < 0.98 || t0 === TL.ROAD) {
              let nr = t !== TL.ROAD && !crisp(t) ? t : (t0 !== TL.ROAD ? t0 : -1);
              if (nr === -1) { nr = TL.GRASS; for (let dy = -1; dy <= 1 && nr === TL.GRASS; dy++) for (let dx = -1; dx <= 1; dx++) { const tt = tl(Math.floor(wx / T) + dx, Math.floor(wy / T) + dy); if (tt >= 0 && tt !== TL.ROAD && !crisp(tt) && tt !== TL.DEEP) { nr = tt; break; } } }
              const wob = (nW.v(wx / 9 + 200, wy / 9 + 200) - 0.5) * 0.14, e = (fld - 0.5 - wob) / 0.09, al = e <= -1 ? 0 : e >= 1 ? 1 : (e + 1) / 2, sm = al * al * (3 - 2 * al);
              const cr = cf(TL.ROAD), cn = cf(nr), rim = 1 - 0.14 * Math.max(0, 1 - Math.abs(al - 0.5) * 3);
              c = [(cn[0] + (cr[0] - cn[0]) * sm) * rim, (cn[1] + (cr[1] - cn[1]) * sm) * rim, (cn[2] + (cr[2] - cn[2]) * sm) * rim];
            }
          }
          if (!c) c = cf(t);
          const r = Math.max(0, Math.min(255, c[0] * br)), gg = Math.max(0, Math.min(255, c[1] * br)), bl = Math.max(0, Math.min(255, c[2] * br));
          d32[j * N + i] = (255 << 24) | (bl << 16) | (gg << 8) | r;
        }
        const tmp = document.createElement('canvas'); tmp.width = tmp.height = N; tmp.getContext('2d').putImageData(img, 0, 0);
        g.imageSmoothingEnabled = false; g.drawImage(tmp, ox, oy, CW, CW); }
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const t = tiles[y * W + x], col = COL[t === TL.WALL ? TL.RUIN : t], px = x * T, py = y * T;
        for (let k = 0; k < 5; k++) { g.globalAlpha = 0.7; g.fillStyle = col[1 + (hr(x, y, k) < 0.5 ? 0 : 1)]; g.fillRect(px + Math.floor(hr(x, y, k + 20) * 15), py + Math.floor(hr(x, y, k + 40) * 15), 1 + (hr(x, y, k + 60) < 0.35 ? 1 : 0), 1); } g.globalAlpha = 1;
        g.globalAlpha = 0.55; for (let k = 0; k < 18; k++) { g.fillStyle = col[1 + (k & 1)]; g.fillRect(px + Math.floor(hr(x, y, k + 80) * 31) / 2, py + Math.floor(hr(x, y, k + 120) * 31) / 2, 0.5, 0.5); } g.globalAlpha = 1;
        if (t === TL.GRASS || t === TL.FOREST || t === TL.HILL || t === TL.MUD) for (let k = 0; k < 3; k++) { const tx = px + Math.floor(hr(x, y, k + 160) * 14) + 1, ty = py + Math.floor(hr(x, y, k + 170) * 12) + 2; g.fillStyle = col[2]; g.fillRect(tx, ty, 0.5, 2); g.fillRect(tx + 1, ty + 1, 0.5, 1.5); }
        if (t === TL.WALL) { g.fillStyle = col[2]; g.fillRect(px, py + 8, T, 1); g.fillRect(px + 8, py, 1, T); }
        else if (t === TL.BRIDGE) { g.fillStyle = col[2]; for (let k = 0; k < T; k += 4) g.fillRect(px, py + k, T, 1); g.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 1; k < T; k += 4) g.fillRect(px, py + k, T, 1); }
        else if (t === TL.RUIN) { g.fillStyle = col[2]; g.fillRect(px, py + 8, T, 1); g.fillRect(px + 8, py, 1, T); }
        else if (t === TL.DEEP || t === TL.SHALLOW || t === TL.ICE) { g.fillStyle = col[1]; g.fillRect(px + ((x * 5 + y * 3) % 10), py + ((x + y * 7) % 12), 4, 0.5); g.fillRect(px + ((x * 3 + y * 5) % 9) + 2, py + ((x * 2 + y) % 11) + 3, 3, 0.5); }
      }
      // thin walls: cast shadows, then front faces, then top faces
      { const W_ = (x, y) => tl(x, y) === TL.WALL; g.fillStyle = 'rgba(0,0,0,.3)';
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) if (W_(x, y)) { const px = x * T, py = y * T, L = W_(x - 1, y), R = W_(x + 1, y), U = W_(x, y - 1), D = W_(x, y + 1);
          g.fillRect(px + (L ? 0 : 4) + 3, py + 7, (R ? 16 : 12) - (L ? 0 : 4), 8); g.fillRect(px + 7, py + (U ? 0 : 4) + 3, 8, (D ? 16 : 12) - (U ? 0 : 4)); }
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) if (W_(x, y)) { const px = x * T, py = y * T, L = W_(x - 1, y), R = W_(x + 1, y), D = W_(x, y + 1);
          let fx0 = -1, fx1 = -1; if (L || R) { fx0 = L ? 0 : 4; fx1 = R ? 16 : 12; } else if (!D) { fx0 = 4; fx1 = 12; }
          if (fx0 >= 0) { g.fillStyle = '#4c4842'; g.fillRect(px + fx0, py + 8, fx1 - fx0, 4); g.fillStyle = '#3a3733'; g.fillRect(px + fx0, py + 11, fx1 - fx0, 1);
            g.fillStyle = '#35322e'; g.fillRect(px + fx0, py + 10, fx1 - fx0, 0.5);
            for (let k = fx0; k < fx1; k += 4) { g.fillStyle = '#35322e'; g.fillRect(px + k + (hr(x, y, 600 + k) < 0.5 ? 1 : 3), py + 8, 0.5, 2); g.fillRect(px + k + 2 * (hr(x, y, 640 + k) < 0.5 ? 1 : 0), py + 10, 0.5, 1.5); }
            if (hr(x, y, 650) < 0.45) { g.fillStyle = 'rgba(70,110,50,.55)'; const mx = px + fx0 + hr(x, y, 651) * (fx1 - fx0 - 4); g.fillRect(mx, py + 10, 3 + hr(x, y, 652) * 3, 2); g.fillRect(mx + 1, py + 9, 2, 1); }
            if (hr(x, y, 653) < 0.3) { g.fillStyle = '#22201d'; const cx0 = px + fx0 + 2 + hr(x, y, 654) * (fx1 - fx0 - 5); g.fillRect(cx0, py + 8, 0.5, 2); g.fillRect(cx0 + 0.5, py + 10, 0.5, 1.5); } }
        }
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) if (W_(x, y)) { const px = x * T, py = y * T, L = W_(x - 1, y), R = W_(x + 1, y), U = W_(x, y - 1), D = W_(x, y + 1);
          const rect = (x0, y0, w, h) => { g.fillStyle = '#8a857a'; g.fillRect(px + x0, py + y0, w, h); g.fillStyle = '#9d988c'; g.fillRect(px + x0, py + y0, w, 0.75); g.fillStyle = '#6f6b62'; g.fillRect(px + x0, py + y0 + h - 0.5, w, 0.5);
            for (let k = 0; k < 6; k++) { g.fillStyle = hr(x, y, 700 + k) < 0.5 ? '#767268' : '#a39e92'; g.fillRect(px + x0 + hr(x, y, 710 + k + y0) * (w - 1), py + y0 + 0.5 + hr(x, y, 720 + k + x0) * Math.max(0.5, h - 1.5), 1, 0.5); } };
          rect(L ? 0 : 4, 4, (R ? 16 : 12) - (L ? 0 : 4), 4);
          if (U || D) rect(4, U ? 0 : 4, 8, (D ? 16 : 8) - (U ? 0 : 4));
          if (!L && !R && !U && !D) { g.fillStyle = '#9d988c'; g.fillRect(px + 4, py + 4, 1, 1); }
          if (!D && hr(x, y, 730) < 0.35) { const rs = 1 + hr(x, y, 731) * 1.5; g.fillStyle = '#5a564e'; g.beginPath(); g.ellipse(px + 3 + hr(x, y, 732) * 10, py + 13.5, rs, rs * 0.6, 0, 0, 6.2832); g.fill(); }
        } }
      // object shadows
      const sh = (ex, ey, rx, ry) => { g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0.12, 0, Math.PI * 2); g.fill(); };
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const o = obj[y * W + x]; if (!o) continue; const px = x * T, py = y * T;
        if (o === OB.TREE) sh(px + 11, py + 15, 10, 3.6); else if (o === OB.PINE) sh(px + 10, py + 15, 7, 3); else if (o === OB.DEAD) sh(px + 10, py + 15, 5, 2);
        else if (o === OB.BOULDER) { const bs = 0.6 + hr(x, y, 400) * 0.35; sh(px + 8.5, py + 13.5, 8 * bs + 1, 2.8 * bs + 0.6); } else if (o === OB.ROCK) { /* shadows drawn per stone */ } else if (o === OB.BUSH) sh(px + 9, py + 14, 7, 2.5); else if (o === OB.SHROOM) sh(px + 8, py + 14, 5, 1.8);
        else if (o === OB.PILLAR) { g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(px + 4, py + 13); g.lineTo(px + 12, py + 13); g.lineTo(px + 26, py + 17); g.lineTo(px + 17, py + 17); g.fill(); }
      }
      // objects (rounded blobs, per-instance size / colour variety)
      const E = (cx, cy, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, Math.max(0.2, rx), Math.max(0.2, ry), 0, 0, 6.2832); g.fill(); };
      const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return '#' + ((1 << 24) | (c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).slice(1); };
      const LEAF = [['#17402a', '#1f5632', '#2e7440', '#4c9a56'], ['#1a3a22', '#245030', '#35703a', '#5a9248'], ['#16403a', '#1e5a4a', '#2c7a5e', '#4aa078'], ['#3a3a1c', '#4f5a26', '#6a7a32', '#90a448']];
      for (let y = ya; y <= yb + 1 && y < H; y++) for (let x = xa; x <= xb; x++) {
        const o = obj[y * W + x]; if (!o) continue; const px = x * T, py = y * T, v1 = hr(x, y, 300), v2 = hr(x, y, 301), v3 = hr(x, y, 302);
        if (o === OB.TREE) { const s = 0.82 + v1 * 0.4, pal = LEAF[Math.floor(v2 * (biome[y * W + x] === 1 ? 3.99 : 3))], bx = px + 8 + (v3 - 0.5) * 2, by = py + 15.5;
          g.fillStyle = '#2a1a10'; g.beginPath(); g.moveTo(bx - 2.6, by); g.lineTo(bx - 1.5, by - 7); g.lineTo(bx + 1.5, by - 7); g.lineTo(bx + 2.8, by); g.lineTo(bx + 1.2, by - 0.7); g.lineTo(bx, by + 0.2); g.lineTo(bx - 1.2, by - 0.7); g.fill();
          g.fillStyle = '#4a3220'; g.beginPath(); g.moveTo(bx - 2, by - 0.5); g.lineTo(bx - 1.2, by - 7); g.lineTo(bx + 0.2, by - 7); g.lineTo(bx + 0.4, by - 0.5); g.fill();
          const cx = bx, cy = py - 0.5 - (s - 1) * 4, R = 7.2 * s;
          E(cx + 0.8, cy + R * 0.28, R * 1.02, R * 0.74, pal[0]);
          E(cx - R * 0.55, cy + R * 0.1, R * 0.62, R * 0.55, pal[0]); E(cx + R * 0.55, cy + R * 0.12, R * 0.6, R * 0.52, pal[0]);
          E(cx, cy - R * 0.05, R * 0.95, R * 0.72, pal[1]); E(cx - R * 0.5, cy - R * 0.28, R * 0.6, R * 0.5, pal[1]); E(cx + R * 0.45, cy - R * 0.3, R * 0.55, R * 0.46, pal[1]);
          E(cx - R * 0.22, cy - R * 0.42, R * 0.62, R * 0.46, pal[2]); E(cx + R * 0.3, cy - R * 0.5, R * 0.4, R * 0.3, pal[2]);
          E(cx - R * 0.38, cy - R * 0.55, R * 0.28, R * 0.2, pal[3]);
          for (let k = 0; k < 9; k++) { const a = hr(x, y, 310 + k) * 6.28, d = Math.sqrt(hr(x, y, 330 + k)) * R * 0.85; g.fillStyle = k < 5 ? pal[3] : pal[0]; g.fillRect(cx + Math.cos(a) * d, cy - R * 0.1 + Math.sin(a) * d * 0.7, 1, 0.5); }
          if (v3 > 0.93) { for (let k = 0; k < 3; k++) E(cx - R * 0.5 + k * R * 0.5, cy + R * 0.1 + (k & 1), 0.6, 0.6, '#c84040'); } }
        else if (o === OB.PINE) { const s = 0.85 + v1 * 0.35, bx = px + 8, by = py + 15.5, snow = biome[y * W + x] === 4, c0 = v2 < 0.5 ? ['#12352c', '#1b4a3a', '#2a6450'] : ['#143a30', '#20523e', '#33705a'];
          g.fillStyle = '#2e1e12'; g.fillRect(bx - 1, by - 6, 2, 6.5);
          for (let k = 0; k < 3; k++) { const ty = by - 4 - k * 5 * s, hw = (6.2 - k * 1.5) * s, hh = 7 * s;
            g.fillStyle = c0[0]; g.beginPath(); g.moveTo(bx, ty - hh); g.lineTo(bx + hw, ty + 1); g.lineTo(bx - hw, ty + 1); g.fill();
            g.fillStyle = c0[1]; g.beginPath(); g.moveTo(bx, ty - hh); g.lineTo(bx - hw, ty + 1); g.lineTo(bx - hw * 0.1, ty + 1); g.fill();
            g.fillStyle = c0[2]; g.beginPath(); g.moveTo(bx, ty - hh + 0.5); g.lineTo(bx - hw * 0.55, ty - hh * 0.25); g.lineTo(bx - hw * 0.1, ty - hh * 0.3); g.fill();
            if (snow) { g.fillStyle = '#e4ecf4'; g.beginPath(); g.moveTo(bx, ty - hh); g.lineTo(bx + hw * 0.42, ty - hh * 0.5); g.lineTo(bx - hw * 0.42, ty - hh * 0.5); g.fill(); g.fillRect(bx - hw * 0.75, ty - 0.5, hw * 0.7, 1); g.fillRect(bx + hw * 0.1, ty, hw * 0.6, 0.75); } } }
        else if (o === OB.DEAD) { const bx = px + 8, by = py + 15, s = 0.85 + v1 * 0.4, flip = v2 < 0.5 ? -1 : 1; g.lineCap = 'round'; g.lineJoin = 'round';
          const br = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
          br(bx, by, bx + flip * 0.6, by - 13 * s, 2.4, '#2e2318'); br(bx - 0.4, by, bx + flip * 0.2, by - 13 * s, 1.1, '#5a4634');
          br(bx + flip * 0.3, by - 7 * s, bx + flip * 5, by - 12 * s, 1.3, '#3a2c20'); br(bx + flip * 4.4, by - 11.4 * s, bx + flip * 6.5, by - 11.5 * s, 0.7, '#3a2c20');
          br(bx + flip * 0.4, by - 9 * s, bx - flip * 4, by - 13.5 * s, 1.2, '#3a2c20'); br(bx - flip * 3.4, by - 12.8 * s, bx - flip * 3.5, by - 15.5 * s, 0.7, '#3a2c20');
          br(bx + flip * 0.5, by - 12 * s, bx + flip * 1.5, by - 16 * s, 0.9, '#3a2c20'); g.fillStyle = '#2e2318'; g.fillRect(bx - 3, by - 0.5, 6, 1); }
        else if (o === OB.BOULDER) { const bs = 0.6 + hr(x, y, 400) * 0.35, w = 12 * bs, h = 9 * bs, cx = px + 8, cy = py + 13.5 - h / 2, tone = hr(x, y, 401) < 0.5 ? 0 : 1, cs = tone ? ['#55534c', '#6c6a60', '#33312c', '#84827a'] : ['#5a5850', '#76746a', '#34322c', '#8a887c'];
          g.fillStyle = cs[2]; g.beginPath(); g.ellipse(cx, cy + h * 0.12, w / 2, h / 2, 0, 0, 6.2832); g.fill();
          g.fillStyle = cs[0]; g.beginPath(); g.ellipse(cx, cy - h * 0.04, w / 2 - 0.4, h / 2 - 0.5, 0, 0, 6.2832); g.fill();
          g.fillStyle = cs[1]; g.beginPath(); g.ellipse(cx - w * 0.12, cy - h * 0.2, w * 0.3, h * 0.24, -0.2, 0, 6.2832); g.fill();
          g.fillStyle = cs[3]; g.fillRect(cx - w * 0.28, cy - h * 0.3, 1.25, 0.6); }
        else if (o === OB.ROCK) { const n = 1 + Math.floor(hr(x, y, 410) * 3);
          for (let k = 0; k < n; k++) { const sz = 1.4 + Math.pow(hr(x, y, 420 + k), 1.6) * 4.2, sx = px + 3 + hr(x, y, 430 + k) * 10, sy = py + 5 + hr(x, y, 440 + k) * 8, tone = hr(x, y, 450 + k), c0 = tone < 0.33 ? '#54524a' : tone < 0.66 ? '#625f56' : '#4a4842', c1 = tone < 0.33 ? '#74726a' : tone < 0.66 ? '#86837a' : '#6a685f';
            g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(sx + 0.6, sy + sz * 0.38, sz * 0.6 + 0.4, sz * 0.26 + 0.2, 0, 0, 6.2832); g.fill();
            g.fillStyle = c0; g.beginPath(); g.ellipse(sx, sy, sz * 0.55, sz * 0.4, 0, 0, 6.2832); g.fill();
            g.fillStyle = c1; g.beginPath(); g.ellipse(sx - sz * 0.1, sy - sz * 0.13, sz * 0.33, sz * 0.2, 0, 0, 6.2832); g.fill(); } }
        else if (o === OB.BUSH) { const s = 0.8 + v1 * 0.5, pal = LEAF[Math.floor(v2 * 4)], cx = px + 8, cy = py + 11.5, R = 4.4 * s;
          E(cx, cy + R * 0.5, R * 1.35, R * 0.55, pal[0]); E(cx - R * 0.6, cy + R * 0.15, R * 0.8, R * 0.65, pal[0]); E(cx + R * 0.65, cy + R * 0.2, R * 0.75, R * 0.6, pal[0]);
          E(cx - R * 0.5, cy - R * 0.05, R * 0.65, R * 0.55, pal[1]); E(cx + R * 0.5, cy, R * 0.6, R * 0.5, pal[1]); E(cx, cy - R * 0.3, R * 0.7, R * 0.55, pal[1]);
          E(cx - R * 0.25, cy - R * 0.45, R * 0.4, R * 0.3, pal[2]); E(cx - R * 0.3, cy - R * 0.52, R * 0.18, R * 0.12, pal[3]);
          if (v3 < 0.35) { const bc = v3 < 0.17 ? '#c03a3a' : '#5a6ad0'; for (let k = 0; k < 4; k++) E(cx - R * 0.7 + hr(x, y, 340 + k) * R * 1.4, cy - R * 0.3 + hr(x, y, 350 + k) * R * 0.9, 0.55, 0.55, bc); } }
        else if (o === OB.SHROOM) { const n = 1 + Math.floor(v1 * 3), caps = [['#7a3a8a', '#a45cb8', '#d8b0e8'], ['#2a6a8a', '#4a98b8', '#a8dcf0'], ['#8a3a3a', '#b85a5a', '#f0b0a0']][Math.floor(v2 * 3)];
          for (let k = 0; k < n; k++) { const mx = px + 5 + hr(x, y, 360 + k) * 7, my = py + 11 + hr(x, y, 370 + k) * 3, s = 0.7 + hr(x, y, 380 + k) * 0.7;
            g.fillStyle = '#d8d0c0'; g.fillRect(mx - 0.6 * s, my - 1, 1.2 * s, 3 * s); g.fillStyle = '#9a9488'; g.fillRect(mx + 0.1 * s, my - 1, 0.5 * s, 3 * s);
            E(mx, my - 1.2 * s, 2.6 * s, 1.7 * s, caps[0]); E(mx - 0.3 * s, my - 1.7 * s, 1.9 * s, 1.1 * s, caps[1]); g.fillStyle = caps[2]; g.fillRect(mx - 1.2 * s, my - 2 * s, 0.7, 0.7); g.fillRect(mx + 0.4 * s, my - 1.2 * s, 0.5, 0.5); } }
        else if (o === OB.PILLAR) { const broken = v1 < 0.5, top = broken ? py + 5 + v2 * 3 : py + 2;
          g.fillStyle = '#4e4a43'; g.fillRect(px + 3, py + 12, 10, 3); g.fillStyle = '#6a665e'; g.fillRect(px + 3, py + 12, 10, 1);
          g.fillStyle = '#7a766e'; g.fillRect(px + 4.5, top, 7, 12 + py - top); g.fillStyle = '#9a968c'; g.fillRect(px + 4.5, top, 2.5, 12 + py - top); g.fillStyle = '#5a564f'; g.fillRect(px + 9.5, top, 2, 12 + py - top);
          g.fillStyle = '#6a665e'; for (let k = 0; k < 2; k++) g.fillRect(px + 7.2 + k * 1.2, top, 0.4, 12 + py - top);
          if (broken) { g.fillStyle = '#9a968c'; g.beginPath(); g.moveTo(px + 4.5, top); g.lineTo(px + 7, top - 1.5); g.lineTo(px + 9, top + 0.5); g.lineTo(px + 11.5, top - 1); g.lineTo(px + 11.5, top + 1); g.lineTo(px + 4.5, top + 1); g.fill(); E(px + 13, py + 14, 1.6, 1, '#6a665e'); E(px + 2.5, py + 14.3, 1.2, 0.8, '#58544d'); }
          else { g.fillStyle = '#8a867c'; g.fillRect(px + 3, py + 1, 10, 2.5); g.fillStyle = '#aaa69c'; g.fillRect(px + 3, py + 1, 10, 0.75); }
          if (v3 < 0.5) { g.fillStyle = 'rgba(70,110,50,.6)'; g.fillRect(px + 4.5, py + 10, 3, 2); g.fillRect(px + 5, py + 9, 1.5, 1); } }
      }
      return c;
    };
    const getChunk = (cx, cy) => {
      const k = cy * 1000 + cx; let c = cache.get(k);
      if (c) { cache.delete(k); cache.set(k, c); return c; }
      c = renderChunk(cx, cy); cache.set(k, c); if (cache.size > 64) cache.delete(cache.keys().next().value); return c;
    };
    const draw = (g, camx, camy, vw, vh) => {
      const c0 = Math.floor(camx / CW), c1 = Math.floor((camx + vw) / CW), r0 = Math.floor(camy / CW), r1 = Math.floor((camy + vh) / CW);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { if (c < 0 || r < 0 || c >= NCX || r >= NCY) continue; g.drawImage(getChunk(c, r), c * CW - camx, r * CW - camy, CW, CW); }
      for (let r = r0 - 1; r <= r1 + 1; r++) for (let c = c0 - 1; c <= c1 + 1; c++) { if (c < 0 || r < 0 || c >= NCX || r >= NCY) continue; if (!cache.has(r * 1000 + c)) { getChunk(c, r); return; } }
    };
    return {
      seed, tiles, obj, biome, props, decor, draw, mini, W, H, T, spawn: { x: cx * T, y: cy * T + 40 },
      blocked(tx, ty) { if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true; const i = ty * W + tx, t = tiles[i]; return t === TL.DEEP || t === TL.WALL || BLOCK_OBJ.has(obj[i]); },
      tile(px, py) { const tx = Math.floor(px / T), ty = Math.floor(py / T); return tx < 0 || ty < 0 || tx >= W || ty >= H ? TL.WALL : tiles[ty * W + tx]; },
      biomeAt(px, py) { const tx = OW.clamp(Math.floor(px / T), 0, W - 1), ty = OW.clamp(Math.floor(py / T), 0, H - 1); return OW.BIOMES[biome[ty * W + tx]]; },
      blockedNW(tx, ty) { if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true; const i = ty * W + tx; return tiles[i] === TL.DEEP || BLOCK_OBJ.has(obj[i]); },
      wallAt(x, y) { const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx < 0 || ty < 0 || tx >= W || ty >= H || tiles[ty * W + tx] !== TL.WALL) return false;
        const lx = x - tx * T, ly = y - ty * T, L = tl(tx - 1, ty) === TL.WALL, R = tl(tx + 1, ty) === TL.WALL, U = tl(tx, ty - 1) === TL.WALL, D = tl(tx, ty + 1) === TL.WALL;
        return (ly >= 4 && ly < 12 && lx >= (L ? 0 : 4) && lx < (R ? 16 : 12)) || (lx >= 4 && lx < 12 && ly >= (U ? 0 : 4) && ly < (D ? 16 : 12)); },
      free(x, y, r) {
        const x0 = Math.floor((x - r) / T), x1 = Math.floor((x + r) / T), y0 = Math.floor((y - r) / T), y1 = Math.floor((y + r) / T);
        if (this.blockedNW(x0, y0) || this.blockedNW(x1, y0) || this.blockedNW(x0, y1) || this.blockedNW(x1, y1)) return false;
        let hasW = false; for (let ty = y0; ty <= y1 && !hasW; ty++) for (let tx = x0; tx <= x1; tx++) if (tl(tx, ty) === TL.WALL) { hasW = true; break; }
        if (!hasW) return true;
        const n = Math.max(2, Math.ceil(r / 2) + 1), st = (2 * r) / (n - 1);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (this.wallAt(x - r + i * st, y - r + j * st)) return false;
        return true;
      },
      freeOld(x, y, r) { return !(this.blocked(Math.floor((x - r) / T), Math.floor((y - r) / T)) || this.blocked(Math.floor((x + r) / T), Math.floor((y - r) / T)) || this.blocked(Math.floor((x - r) / T), Math.floor((y + r) / T)) || this.blocked(Math.floor((x + r) / T), Math.floor((y + r) / T))); },
      nearestFree(x, y, r) {
        if (this.free(x, y, r)) return { x, y };
        for (let d = 4; d <= 160; d += 4) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d; if (this.free(nx, ny, r)) return { x: nx, y: ny }; }
        return { x, y };
      },
      randomLandPos(px, py, minD) { for (let i = 0; i < 60; i++) { const x = OW.ri(3, W - 4), y = OW.ri(3, H - 4); if (land(x, y) && Math.hypot(x * T + 8 - px, y * T + 8 - py) > minD && !props.some((q) => !q.gone && Math.hypot(q.x - (x * T + 8), q.y - (y * T + 8)) < 30)) return { x: x * T + 8, y: y * T + 8 }; } return null; },
      move(e, dx, dy, r) { if (this.free(e.x + dx, e.y, r)) e.x += dx; if (this.free(e.x, e.y + dy, r)) e.y += dy; },
      slow(px, py) { const t = this.tile(px, py); return t === TL.SHALLOW ? 0.6 : t === TL.MUD ? 0.85 : t === TL.SNOW ? 0.9 : t === TL.ROAD ? 1.1 : 1; },
    };
  };
  // generate a world; a given seed always yields the same world (Math.random is seeded during generation)
  OW.genWorld = (seedIn) => {
    const seed = seedIn != null ? seedIn : Math.floor(Math.random() * 1e9), mr = Math.random;
    Math.random = OW.mulberry((seed ^ 0x5bd1e995) >>> 0);
    try { return genWorldInner(seed); } finally { Math.random = mr; }
  };
  OW.TL = TL;
})();
