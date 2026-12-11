// Hollowfall - procedural open world: biomes, ruins, roads, bridges, props
(function () {
  const OW = window.OW;
  const T = 16, W = 192, H = 192;
  const TL = { GRASS: 0, FOREST: 1, MUD: 2, SNOW: 3, ROCK: 4, HILL: 5, SHALLOW: 6, DEEP: 7, ROAD: 8, BRIDGE: 9, RUIN: 10, WALL: 11, ICE: 12 };
  const OB = { NONE: 0, TREE: 1, DEAD: 2, PINE: 3, BOULDER: 4, BUSH: 5, SHROOM: 6, PILLAR: 7 };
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

  OW.genWorld = function () {
    const seed = Math.floor(Math.random() * 1e9), rng = OW.mulberry(seed);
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
        if (b === 1 && r < 0.22) obj[idx(x, y)] = OB.TREE;
        else if (b === 2) obj[idx(x, y)] = r < 0.07 ? OB.DEAD : r < 0.13 ? OB.SHROOM : 0;
        else if (b === 3) obj[idx(x, y)] = r < 0.05 ? OB.BOULDER : r < 0.12 ? OB.BUSH : 0;
        else if (b === 4) obj[idx(x, y)] = r < 0.12 ? OB.PINE : r < 0.15 ? OB.BOULDER : 0;
        else if (b === 0) obj[idx(x, y)] = r < 0.05 ? OB.BOULDER : r < 0.1 ? OB.BUSH : 0;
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
        } else { tiles[i] = TL.RUIN; if (!edge && rng() < 0.07) obj[i] = OB.PILLAR; }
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
    const road = (x0, y0, x1, y1) => {
      let x = x0, y = y0, n = 0;
      while ((x !== x1 || y !== y1) && n++ < 900) {
        const dx = x1 - x, dy = y1 - y;
        if (Math.random() < 0.1) { if (Math.random() < 0.5) x += OW.ri(-1, 1); else y += OW.ri(-1, 1); }
        else if (Math.abs(dx) > Math.abs(dy) ? Math.random() < 0.8 : Math.random() < 0.2) x += Math.sign(dx); else y += Math.sign(dy);
        x = OW.clamp(x, 1, W - 2); y = OW.clamp(y, 1, H - 2);
        for (const [ox, oy] of [[0, 0], [1, 0]]) {
          const i = idx(Math.min(W - 2, x + ox), y), t = tiles[i];
          if (t === TL.WALL || t === TL.RUIN) continue;
          tiles[i] = t === TL.DEEP || t === TL.SHALLOW || t === TL.ICE ? TL.BRIDGE : TL.ROAD; obj[i] = 0;
        }
      }
    };
    const order = ruins.slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    for (let i = 1; i < order.length; i++) {
      const a = order[i], b = order[Math.max(0, i - 1 - OW.ri(0, 2))];
      road(Math.floor(a.x), Math.floor(a.y), Math.floor(b.x), Math.floor(b.y));
    }
    for (const r of ruins) { // keep doorways clear
      obj[idx(Math.floor(r.x), Math.floor(r.y))] = 0;
    }
    // scattered props
    const scatter = (n, fn, minD = 8) => {
      for (let i = 0, g = 0; i < n && g < n * 30; g++) {
        const x = OW.ri(3, W - 4), y = OW.ri(3, H - 4);
        if (!land(x, y) || Math.hypot(x - cx, y - cy) < minD) continue;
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
    scatter(18, (x, y) => props.push({ t: 'altar', x, y, alt: OW.pick(ALT) }), 14);
    scatter(10, (x, y) => props.push({ t: 'secret', x, y }), 20);
    scatter(14, (x, y, b) => { if (b === 1 || b === 2) props.push({ t: 'spring', x, y }); }, 12);
    // ---- pre-render ----
    const cv = document.createElement('canvas'); cv.width = W * T; cv.height = H * T;
    const g = cv.getContext('2d');
    const mini = document.createElement('canvas'); mini.width = W; mini.height = H;
    const mg = mini.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = tiles[idx(x, y)], c = COL[t], px = x * T, py = y * T;
      g.fillStyle = c[0]; g.fillRect(px, py, T, T);
      for (let k = 0; k < 6; k++) { g.fillStyle = c[1 + (rng() < 0.5 ? 0 : 1)]; g.fillRect(px + Math.floor(rng() * 14), py + Math.floor(rng() * 14), 2, 1 + (rng() < 0.3 ? 1 : 0)); }
      if (t === TL.WALL) { g.fillStyle = c[1]; g.fillRect(px, py, T, 4); g.fillStyle = c[2]; g.fillRect(px, py + 12, T, 4); g.fillRect(px + 7, py + 4, 1, 8); }
      if (t === TL.BRIDGE) { g.fillStyle = c[2]; for (let k = 0; k < T; k += 4) g.fillRect(px, py + k, T, 1); }
      if (t === TL.RUIN) { g.fillStyle = c[2]; g.fillRect(px, py + 8, T, 1); g.fillRect(px + 8, py, 1, T); }
      if (t === TL.DEEP || t === TL.SHALLOW) { g.fillStyle = c[1]; g.fillRect(px + ((x * 5 + y * 3) % 10), py + ((x + y * 7) % 12), 4, 1); }
      mg.fillStyle = MINI[t]; mg.fillRect(x, y, 1, 1);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = obj[idx(x, y)]; if (!o) continue;
      const px = x * T, py = y * T;
      if (o === OB.TREE) { g.fillStyle = '#3a2616'; g.fillRect(px + 6, py + 8, 4, 8); g.fillStyle = '#143a1e'; g.fillRect(px + 1, py - 4, 14, 12); g.fillStyle = '#1c5028'; g.fillRect(px + 3, py - 6, 10, 6); g.fillStyle = '#0e2a16'; g.fillRect(px + 2, py + 4, 12, 3); }
      else if (o === OB.PINE) { g.fillStyle = '#3a2616'; g.fillRect(px + 7, py + 10, 2, 6); g.fillStyle = '#1c4a3a'; g.fillRect(px + 3, py + 4, 10, 6); g.fillRect(px + 5, py - 2, 6, 6); g.fillStyle = '#dfe8f0'; g.fillRect(px + 4, py + 4, 3, 1); g.fillRect(px + 6, py - 2, 3, 1); }
      else if (o === OB.DEAD) { g.fillStyle = '#4a3a2c'; g.fillRect(px + 7, py - 2, 2, 16); g.fillRect(px + 3, py + 2, 5, 1); g.fillRect(px + 9, py + 4, 4, 1); g.fillRect(px + 3, py, 1, 3); }
      else if (o === OB.BOULDER) { g.fillStyle = '#5a5850'; g.fillRect(px + 2, py + 4, 12, 10); g.fillStyle = '#76746a'; g.fillRect(px + 3, py + 4, 8, 3); g.fillStyle = '#34322c'; g.fillRect(px + 2, py + 11, 12, 3); }
      else if (o === OB.BUSH) { g.fillStyle = '#254a24'; g.fillRect(px + 3, py + 8, 10, 6); g.fillStyle = '#2f5a2c'; g.fillRect(px + 4, py + 7, 6, 3); }
      else if (o === OB.SHROOM) { g.fillStyle = '#7a3a8a'; g.fillRect(px + 5, py + 8, 6, 3); g.fillStyle = '#d8d0c0'; g.fillRect(px + 7, py + 11, 2, 3); g.fillStyle = '#c0a0d8'; g.fillRect(px + 6, py + 8, 1, 1); }
      else if (o === OB.PILLAR) { g.fillStyle = '#7a766e'; g.fillRect(px + 4, py + 2, 8, 12); g.fillStyle = '#9a968c'; g.fillRect(px + 4, py + 2, 3, 12); g.fillStyle = '#3e3b38'; g.fillRect(px + 3, py + 12, 10, 3); }
    }
    return {
      seed, tiles, obj, biome, props, canvas: cv, mini, W, H, T, spawn: { x: cx * T, y: cy * T + 40 },
      blocked(tx, ty) { if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true; const i = ty * W + tx, t = tiles[i]; return t === TL.DEEP || t === TL.WALL || BLOCK_OBJ.has(obj[i]); },
      tile(px, py) { const tx = Math.floor(px / T), ty = Math.floor(py / T); return tx < 0 || ty < 0 || tx >= W || ty >= H ? TL.WALL : tiles[ty * W + tx]; },
      biomeAt(px, py) { const tx = OW.clamp(Math.floor(px / T), 0, W - 1), ty = OW.clamp(Math.floor(py / T), 0, H - 1); return OW.BIOMES[biome[ty * W + tx]]; },
      free(x, y, r) { return !(this.blocked(Math.floor((x - r) / T), Math.floor((y - r) / T)) || this.blocked(Math.floor((x + r) / T), Math.floor((y - r) / T)) || this.blocked(Math.floor((x - r) / T), Math.floor((y + r) / T)) || this.blocked(Math.floor((x + r) / T), Math.floor((y + r) / T))); },
      move(e, dx, dy, r) { if (this.free(e.x + dx, e.y, r)) e.x += dx; if (this.free(e.x, e.y + dy, r)) e.y += dy; },
      slow(px, py) { const t = this.tile(px, py); return t === TL.SHALLOW ? 0.6 : t === TL.MUD ? 0.85 : t === TL.SNOW ? 0.9 : t === TL.ROAD ? 1.1 : 1; },
    };
  };
  OW.TL = TL;
})();
