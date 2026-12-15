// Hollowfall - high-res composed player: 3 facing directions (front / back / side), per-item variety,
// separately drawn weapons (rotate toward your aim / swing), and equipment icons built from the same art.
(function () {
  const OW = window.OW, cache = new Map();
  const W = 40, H = 32, PAD = 2; // body canvas (art grid px); EPX x1 later => 4 px per world unit would need 0.5u/px: 40x32 -> 20x16 units
  const DARK = '#14101a', OUT = '#0e0a14', GOLD = '#d8b848';
  const rc = (it) => OW.RARITIES[it.rar].color;
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // palettes per armor type: 3 dye variants, each [main, dark, light]
  const AT = {
    cloth: [['#6a4ab0', '#46307e', '#b49af0'], ['#2f8a86', '#1c5a58', '#7fd8d0'], ['#a8384a', '#70222e', '#f08a98']],
    leather: [['#8a5a2a', '#5a3a1a', '#c8904c'], ['#4a4238', '#2c261e', '#8a7e6a'], ['#9a7a3a', '#6a5020', '#e0c070']],
    mail: [['#6f7f98', '#4a566c', '#b4c4dc'], ['#8a6a48', '#5a4026', '#d0a878'], ['#3c4658', '#222a38', '#7a8aa4']],
    plate: [['#aab4be', '#707c88', '#f0f6fc'], ['#c0a050', '#80662a', '#f4e090'], ['#4a4a58', '#2a2a36', '#8a8a9c']],
  };
  const pal = (it, fb) => (it && it.atype ? AT[it.atype][(it.id || 0) % 3] : fb);
  const shp = (it) => Math.floor((it.id || 0) / 3) % 3; // shape variant
  const SKIN = { orc: ['#6a9a3a', '#4a7226', '#8abc54'], elf: ['#ecd8b8', '#c8b090', '#fff0d8'], human: ['#e8b890', '#c09068', '#fcd8b4'] };
  const HAIR = { orc: '#2a2218', elf: '#f0e8c0', human: '#6a3e1c' };
  const TUNIC = { orc: ['#7a5a3a', '#5a4028', '#a07a4c'], elf: ['#3a8a6a', '#286a50', '#6cc0a0'], human: ['#4a62b0', '#34488a', '#8aa0e0'] };
  const PANTS = { orc: ['#4a3a2a', '#2e2418'], elf: ['#3a4a3a', '#26322a'], human: ['#3a3a52', '#26263a'] };
  const BOOT = [['#3a2a1c', '#241a10', '#5a4430']];
  const GEO = { orc: { bw: 16, hw: 12 }, elf: { bw: 10, hw: 10 }, human: { bw: 12, hw: 10 } };
  const geo = (race, dir) => { const G = GEO[race]; let bw = G.bw; if (dir === 'e') bw = Math.max(8, Math.round(bw * 0.62 / 2) * 2); return { cx: 18, bw, hw: G.hw, tx: 18 - bw / 2, hx: 18 - G.hw / 2 + (dir === 'e' ? 1 : 0), ty: 12, hy: 2, side: dir === 'e', back: dir === 'n' }; };

  // ---------- slot painters (shared by the worn sprite and inventory icons) ----------
  // R = rect fn, g = geometry, it = item
  const P = {};
  P.helm = (R, g, it, skin) => {
    const t = it.atype, c = pal(it), s = shp(it), hx = g.hx, hw = g.hw, hy = g.hy, back = g.back, side = g.side, cx = g.cx;
    const fx = side ? hx + hw - 3 : hx + 2, fw = side ? 3 : hw - 4; // face opening
    const hood = (top) => { R(hx - 1, top, hw + 2, 9, c[0]); R(hx - 1, top, hw + 2, 1, c[2]); R(hx - 1, top + 8, hw + 2, 1, c[1]); if (!back) R(fx, hy + 3, fw, 6, skin[0]); };
    if (t === 'cloth') {
      if (s === 0) { hood(1); R(hx + 1, 1, hw - 2, 1, c[2]); }
      else if (s === 1) { R(hx - 4, 4, hw + 8, 2, c[1]); R(hx - 4, 4, hw + 8, 1, c[0]); R(hx, 1, hw, 3, c[0]); R(hx + 2, -1, hw - 4, 2, c[0]); R(hx + 4, -3, hw - 8, 2, c[0]); R(hx + 5, -4, hw - 8, 1, c[2]); R(hx, 3, hw, 1, c[2]); }
      else { R(hx, 1, hw, 3, c[1]); R(hx, 3, hw, 1, c[0]); R(hx - 1, 4, hw + 2, 1, GOLD); if (!back) R(cx - 1, 3, 2, 2, rcOf(it)); }
    } else if (t === 'leather') {
      if (s === 0) { R(hx - 1, 1, hw + 2, 4, c[0]); R(hx - 3, 4, hw + 6, 1, c[1]); R(hx, 1, hw, 1, c[2]); }
      else if (s === 1) { hood(1); if (!back) R(hx + 1, hy + 7, hw - 2, 3, c[1]); }
      else { R(hx - 1, 2, hw + 2, 3, c[0]); R(hx - 1, 4, hw + 2, 1, c[2]); R(hx + hw - 1, 4, 3, 3, c[1]); }
    } else if (t === 'mail') {
      if (s === 0) { hood(1); for (let i = 0; i < hw; i += 2) R(hx + i, 2, 1, 1, c[2]); }
      else if (s === 1) { R(hx - 1, 1, hw + 2, 5, c[0]); R(hx - 1, 1, hw + 2, 1, c[2]); if (!back) R(side ? hx + hw - 2 : cx - 1, 5, 2, 5, c[1]); R(hx - 1, 6, 1, 6, c[1]); R(hx + hw, 6, 1, 6, c[1]); }
      else { R(hx - 1, 1, hw + 2, 5, c[0]); R(hx - 1, 1, hw + 2, 1, c[2]); R(hx - 1, 6, 1, 5, c[1]); R(hx + hw, 6, 1, 5, c[1]); R(hx - 4, -1, 3, 2, '#e8e0c8'); R(hx - 3, -3, 2, 2, '#e8e0c8'); R(hx + hw + 1, -1, 3, 2, '#e8e0c8'); R(hx + hw + 1, -3, 2, 2, '#e8e0c8'); if (!back) R(side ? hx + hw - 2 : cx - 1, 5, 2, 4, c[1]); }
    } else { // plate
      R(hx - 1, 1, hw + 2, 10, c[0]); R(hx - 1, 1, hw + 2, 1, c[2]); R(hx - 1, 10, hw + 2, 1, c[1]); R(hx - 1, 1, 2, 10, c[2]);
      if (!back) { R(side ? hx + hw - 4 : hx + 1, 6, side ? 5 : hw - 2, 2, DARK); R(side ? hx + hw - 3 : cx - 1, 8, 2, 2, c[1]); }
      if (s === 1) { R(cx - 1, -2, 2, 4, rcOf(it)); R(cx - 2, -1, 4, 1, rcOf(it)); }
      if (s === 2) { R(hx - 4, 0, 3, 2, c[2]); R(hx - 5, -2, 2, 2, c[2]); R(hx + hw + 1, 0, 3, 2, c[2]); R(hx + hw + 3, -2, 2, 2, c[2]); }
    }
    if (it.rar >= 3 && t !== 'plate') R(cx, 1, 1, 1, rcOf(it));
  };
  const rcOf = (it) => OW.RARITIES[it.rar].anim ? '#ffffff' : rc(it);
  P.shoulder = (R, g, it) => {
    const c = pal(it), s = shp(it), l = g.tx - (g.side ? 1 : 3), r = g.tx + g.bw - (g.side ? 2 : 0), w = g.side ? 4 : 5;
    [l, r].forEach((x, i) => { if (g.side && i) return;
      R(x, 12, w, 4, c[0]); R(x, 12, w, 1, c[2]); R(x, 15, w, 1, c[1]);
      if (s === 1) { R(x + 1, 10, 2, 2, c[2]); R(x + 1, 9, 1, 1, c[2]); }
      if (s === 2) { R(x, 16, w, 2, c[1]); R(x + 1, 17, w - 2, 1, c[0]); }
      if (it.rar >= 3) R(x + 2, 13, 1, 1, rcOf(it)); });
  };
  P.chest = (R, g, it, skin, race, tun) => {
    const c = pal(it, tun), s = it && it.atype ? shp(it) : 0, t = it && it.atype, x0 = g.tx, bw = g.bw, y0 = 12, back = g.back;
    R(x0, y0, bw, 10, c[0]); R(x0 + bw - 2, y0, 2, 10, c[1]); R(x0, y0 + 8, bw, 2, c[1]);
    if (!it) { R(x0, y0 + 8, bw, 1, '#2a1c10'); return; }
    if (t === 'cloth') { R(x0 - 1, y0 + 8, bw + 2, 6, c[0]); R(x0 - 1, y0 + 12, bw + 2, 2, c[1]); R(x0 - 1, y0 + 8, bw + 2, 1, c[2]); if (s === 0 && !back) { R(g.cx - 1, y0, 2, 14, c[2]); } if (s === 1) R(x0, y0 + 6, bw, 2, GOLD); if (s === 2 && !back) { for (let i = 0; i < 4; i++) R(g.cx - 3 + i, y0 + i, 1, 1, c[2]), R(g.cx + 2 - i, y0 + i, 1, 1, c[2]); } }
    if (t === 'leather') { R(x0, y0 + 7, bw, 2, '#2a1c10'); R(g.cx - 1, y0 + 7, 2, 2, GOLD); if (s === 0) for (let i = 0; i < 7; i++) { R(x0 + 1 + i, y0 + 1 + i, 1, 1, c[1]); R(x0 + bw - 2 - i, y0 + 1 + i, 1, 1, c[1]); } if (s === 1) for (let i = 0; i < bw; i += 3) R(x0 + i, y0 + 3, 1, 1, c[2]); if (s === 2) { R(x0, y0, bw, 2, c[2]); R(x0 + 2, y0 + 2, bw - 4, 1, c[1]); } }
    if (t === 'mail') { for (let j = 1; j < 9; j += 2) for (let i = (j >> 1) & 1; i < bw; i += 2) R(x0 + i, y0 + j, 1, 1, c[2]); if (s === 1) { R(g.cx - 3, y0 + 2, 6, 8, c[1]); R(g.cx - 2, y0 + 3, 4, 1, rcOf(it)); } if (s === 2) { R(x0, y0 + 8, bw, 1, GOLD); R(x0, y0, bw, 1, GOLD); } R(x0, y0 + 9, bw, 1, '#2a1c10'); }
    if (t === 'plate') { R(x0 + 1, y0, bw - 2, 8, c[0]); R(x0 + 1, y0, bw - 2, 1, c[2]); R(x0 + 1, y0, 2, 8, c[2]); R(x0 + bw - 3, y0, 2, 8, c[1]); if (s === 0) { R(g.cx - 1, y0 + 1, 2, 7, c[1]); } if (s === 1) for (let j = 2; j < 8; j += 3) R(x0 + 1, y0 + j, bw - 2, 1, c[1]); if (s === 2) { R(g.cx - 3, y0 + 2, 6, 3, c[2]); R(g.cx - 2, y0 + 3, 4, 1, c[1]); } R(x0, y0 + 8, bw, 2, c[1]); R(x0 + 1, y0 + 8, bw - 2, 1, c[2]); }
    if (it.rar >= 2 && !back) R(g.cx, y0 + 4, 1, 3, rcOf(it));
    if (it.rar >= 4 && !back) { R(g.cx - 1, y0 + 3, 3, 1, rcOf(it)); }
  };
  P.pants = (R, g, it, o) => { // o = leg offsets [l, r]
    const c = pal(it, null) || PANTS[o.race], t = it && it.atype, s = it ? shp(it) : 0, lw = Math.max(3, g.bw / 2 - 1);
    const legs = g.side ? [[g.cx - 4 + o.sx[0], 0], [g.cx - 1 + o.sx[1], 1]] : [[g.tx, 0], [g.tx + g.bw - lw, 1]];
    legs.forEach(([x, i]) => { const dy = o.l[i], w = g.side ? 5 : lw;
      R(x, 22 + dy, w, 4, c[0]); R(x, 22 + dy, 1, 4, c[1] || c[0]); if (it) { R(x, 22 + dy, w, 1, c[2] || c[0]); if (t === 'plate') { R(x, 23 + dy, w, 1, c[2]); R(x + 1, 24 + dy, w - 2, 1, c[1]); } if (t === 'mail' && s !== 0) R(x, 24 + dy, w, 1, c[1]); if (t === 'leather' && s === 2) R(x + 1, 22 + dy, 1, 3, c[1]); } }); };
  P.boots = (R, g, it, o) => {
    const c = pal(it, BOOT[0]), s = it ? shp(it) : 0, lw = Math.max(3, g.bw / 2 - 1), t = it && it.atype;
    const legs = g.side ? [[g.cx - 4 + o.sx[0], 0], [g.cx - 1 + o.sx[1], 1]] : [[g.tx, 0], [g.tx + g.bw - lw, 1]];
    legs.forEach(([x, i]) => { const dy = o.l[i], w = g.side ? 5 : lw, fx = g.side ? 2 : 0;
      R(x, 26 + dy, w + fx, 2 - Math.min(0, dy) * 0, c[0]); R(x, 26 + dy, w + fx, 1, c[2] || c[0]); R(x, 27 + dy, w + fx, 1, c[1]);
      if (it && s === 1) R(x, 25 + dy, w, 2, c[0]); if (it && s === 2) { R(x - 1, 27 + dy, w + 2 + fx, 1, c[1]); R(x, 25 + dy, w, 1, c[2]); } if (it && it.rar >= 3) R(x + (w >> 1), 26 + dy, 1, 1, rcOf(it)); }); };
  P.amulet = (R, g, it) => { const cx = g.cx; R(cx - 3, 12, 1, 1, GOLD); R(cx + 2, 12, 1, 1, GOLD); R(cx - 2, 13, 1, 1, GOLD); R(cx + 1, 13, 1, 1, GOLD); R(cx - 1, 14, 2, 1, GOLD); R(cx - 1, 15, 2, 2, rcOf(it)); R(cx - 1, 15, 1, 1, '#fff'); };

  // ---------- body ----------
  function body(p, dir, frame) {
    const race = p.race, e = p.eq, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.translate(PAD, PAD);
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ge = geo(race, dir), sk = SKIN[race], tun = TUNIC[race], cx = ge.cx;
    const o = { race, l: frame === 1 ? [-1, 0] : frame === 2 ? [0, -1] : [0, 0], sx: frame === 1 ? [-2, 2] : frame === 2 ? [2, -2] : [0, 0] };
    // legs & feet (back leg first for side view)
    P.pants(R, ge, e.pants, o); P.boots(R, ge, e.boots, o);
    // torso
    if (ge.side) { const y = 12; R(ge.tx, y, ge.bw, 10, tun[0]); R(ge.tx, y + 8, ge.bw, 2, tun[1]); }
    P.chest(R, ge, e.chest, sk, race, e.chest ? null : tun);
    if (!e.chest) { R(ge.tx, 20, ge.bw, 1, '#2a1c10'); R(ge.tx + ge.bw - 2, 12, 2, 8, tun[1]); }
    // arms
    const sleeve = e.chest ? pal(e.chest, tun) : tun, aw = race === 'orc' ? 4 : 3;
    if (ge.side) { const ax = cx - 1; R(ax, 13, aw, 7, sleeve[0]); R(ax, 13, 1, 7, sleeve[2] || sleeve[0]); R(ax, 20, aw, 2, sk[0]); }
    else { R(ge.tx - aw, 13, aw, 7, sleeve[0]); R(ge.tx + ge.bw, 13, aw, 7, sleeve[0]); R(ge.tx - aw, 13, 1, 7, sleeve[2] || sleeve[0]); R(ge.tx + ge.bw + aw - 1, 13, 1, 7, sleeve[1]); R(ge.tx - aw, 20, aw, 2, sk[0]); R(ge.tx + ge.bw, 20, aw, 2, sk[0]); }
    if (e.shoulder) P.shoulder(R, ge, e.shoulder);
    // head
    const hx = ge.hx, hw = ge.hw;
    R(hx, 2, hw, 10, sk[0]); R(hx, 10, hw, 2, sk[1]); R(hx + hw - 2, 2, 2, 8, sk[1] === sk[0] ? sk[0] : mix(sk[0], sk[1], 0.4)); R(cx - 2, 11, 4, 2, sk[1]);
    const hair = HAIR[race];
    if (dir === 'n') { R(hx - (race === 'elf' ? 1 : 0), 1, hw + (race === 'elf' ? 2 : 0), race === 'elf' ? 12 : 8, hair); if (race === 'orc') R(hx + 3, 0, 6, 2, hair); }
    else {
      const ex = dir === 's' ? [hx + 2, hx + hw - 4] : [hx + hw - 4];
      ex.forEach((x) => { R(x, 6, 2, 2, DARK); R(x, 6, 1, 1, '#fff'); });
      if (race === 'orc') { R(hx, 4, hw, 2, sk[1]); (dir === 's' ? [hx + 1, hx + hw - 3] : [hx + hw - 3]).forEach((x) => R(x, 9, 2, 3, '#f0ead0')); R(hx + 3, 0, 6, 2, hair); }
      else if (race === 'elf') { R(hx - 1, 1, hw + 2, 3, hair); R(hx - 1, 1, 2, 11, hair); if (dir === 's') R(hx + hw - 1, 1, 2, 11, hair); R(hx - 5, 4, 4, 2, sk[0]); R(hx - 6, 3, 2, 2, sk[0]); if (dir === 's') { R(hx + hw + 1, 4, 4, 2, sk[0]); R(hx + hw + 4, 3, 2, 2, sk[0]); } else R(hx + hw - 6, 5, 2, 2, sk[1]); }
      else { R(hx - 1, 1, hw + 2, 3, hair); R(hx - 1, 3, 2, 3, hair); if (dir === 's') R(hx + hw - 1, 3, 2, 3, hair); else R(hx - 1, 3, 4, 8, hair); }
      if (dir === 's' || dir === 'e') R(dir === 's' ? cx - 1 : hx + hw - 2, 8, 1, 2, sk[1]); // nose
      R(dir === 's' ? cx - 2 : hx + hw - 4, 10, 4, 1, mix(sk[1], '#000000', 0.3)); // mouth
    }
    if (e.helm) P.helm(R, ge, e.helm, sk);
    if (e.amulet && dir !== 'n') P.amulet(R, ge, e.amulet);
    return outline(c, e);
  }
  // 1px dark outline + light rim on top edges
  function outline(c) {
    const w = c.width, h = c.height, x = c.getContext('2d'), d = x.getImageData(0, 0, w, h), a = d.data, o = x.createImageData(w, h), od = o.data;
    const A = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : a[(j * w + i) * 4 + 3]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4;
      if (a[k + 3] > 0) { od[k] = a[k]; od[k + 1] = a[k + 1]; od[k + 2] = a[k + 2]; od[k + 3] = 255; }
      else if (A(i - 1, j) || A(i + 1, j) || A(i, j - 1) || A(i, j + 1)) { od[k] = 14; od[k + 1] = 10; od[k + 2] = 20; od[k + 3] = 255; } }
    x.putImageData(o, 0, 0); return c;
  }

  // ---------- weapons (drawn pointing +x; grip at (GX,GY)) ----------
  const GX = 8, GY = 12, WWID = 56, WHT = 24;
  const WOOD = ['#7a5230', '#4a3018', '#a87848'], LEATHER = '#3a281a';
  const metal = (it) => { const t = [0, 0.12, 0.25, 0.35, 0.5, 0.58, 0.64, 0.72, 0.85][it.rar], r = rcOf(it); return [mix('#aab2bc', r, t), mix('#6a727c', r, t * 0.8), mix('#e8eef8', r, t * 0.5)]; };
  const WD = {
    dagger: (R, it, m, s) => { R(-3, -1, 6, 2, LEATHER); R(3, -3, 2, 6, DARK); R(5, -1, s ? 10 : 12, 2, m[0]); R(5, -1, s ? 10 : 12, 1, m[2]); R(s ? 15 : 17, -1, 2, 1, m[2]); if (s) R(8, 1, 6, 1, m[1]); R(-3, -1, 1, 2, rcOf(it)); },
    shortsword: (R, it, m, s) => { R(-4, -1, 7, 2, LEATHER); R(3, -4, 2, 8, s ? GOLD : DARK); R(5, s ? -2 : -1, 16, s ? 4 : 3, m[0]); R(5, s ? -2 : -1, 16, 1, m[2]); R(21, -1, 3, 2, m[2]); R(5, s ? 1 : 1, 16, 1, m[1]); R(-4, -1, 1, 2, rcOf(it)); },
    greatsword: (R, it, m, s) => { R(-6, -1, 9, 2, LEATHER); R(3, -6, 2, 12, s ? GOLD : DARK); R(5, -2, 26, 5, m[0]); R(5, -2, 26, 1, m[2]); R(5, 1, 26, 2, m[1]); R(31, -1, 4, 3, m[2]); R(11, 0, 12, 1, rcOf(it)); R(-6, -2, 2, 4, rcOf(it)); },
    axe: (R, it, m, s) => { R(-4, -1, 22, 2, WOOD[0]); R(-4, -1, 22, 1, WOOD[2]); R(14, -6, 5, 12, m[0]); R(14, -6, 5, 2, m[2]); R(19, s ? -5 : -4, 3, s ? 10 : 8, m[1]); if (s) { R(8, -5, 5, 10, m[0]); R(8, -5, 5, 2, m[2]); } R(-4, -1, 2, 2, rcOf(it)); },
    greataxe: (R, it, m, s) => { R(-6, -1, 30, 2, WOOD[0]); R(-6, -1, 30, 1, WOOD[2]); R(18, -9, 7, 18, m[0]); R(18, -9, 7, 2, m[2]); R(25, -8, 3, 16, m[1]); R(22, -2, 2, 4, DARK); if (s) { R(11, -7, 6, 14, m[0]); R(11, -7, 6, 2, m[2]); } R(-6, -1, 2, 2, rcOf(it)); },
    mace: (R, it, m, s) => { R(-4, -1, 17, 2, WOOD[0]); R(11, -4, 8, 8, m[0]); R(11, -4, 8, 2, m[2]); R(13, -2, 4, 4, rcOf(it)); if (s) { R(19, -1, 3, 2, m[2]); R(14, -6, 2, 2, m[2]); R(14, 4, 2, 2, m[2]); } else { R(10, -2, 1, 4, m[1]); R(19, -2, 1, 4, m[1]); } },
    hammer: (R, it, m, s) => { R(-6, -1, 27, 2, WOOD[0]); R(-6, -1, 27, 1, WOOD[2]); R(17, -7, 10, 14, m[0]); R(17, -7, 10, 3, m[2]); R(27, -6, 2, 12, m[1]); R(20, -2, 4, 4, rcOf(it)); if (s) { R(17, -9, 10, 2, m[1]); } },
    halberd: (R, it, m, s) => { R(-8, -1, 40, 2, WOOD[0]); R(-8, -1, 40, 1, WOOD[2]); R(26, -8, 8, 9, m[0]); R(26, -8, 8, 2, m[2]); R(34, -5, 3, 5, m[1]); R(32, -1, 8, 2, m[2]); R(40, -1, 3, 1, m[2]); if (s) { R(26, 1, 6, 6, m[0]); } R(-8, -1, 2, 2, rcOf(it)); },
    bow: (R, it, m, s) => { const a = s ? 11 : 9; for (let i = -a; i <= a; i++) { const x = Math.round(5 - (i * i) / (s ? 16 : 12) + (s ? 2 : 0)); R(x, i, 2, 1, WOOD[0]); R(x, i, 1, 1, WOOD[2]); } R(3, -a, 3, 1, m[2]); R(3, a, 3, 1, m[2]); R(-3, -a + 1, 1, 2 * a - 1, '#e8e4d8'); R(4, -1, 2, 3, LEATHER); R(5, -1, 1, 1, rcOf(it)); },
    crossbow: (R, it, m, s) => { R(-6, -2, 20, 4, WOOD[0]); R(-6, -2, 20, 1, WOOD[2]); R(8, -10, 3, 20, m[1]); R(8, -10, 1, 20, m[2]); R(9, -9, 1, 18, '#e8e4d8'); R(0, -1, 14, 1, DARK); R(-7, -2, 2, 4, rcOf(it)); if (s) R(14, -1, 4, 2, WOOD[1]); },
    wand: (R, it, m, s) => { R(-4, -1, 17, 2, s ? '#e8e4d0' : WOOD[0]); R(-4, -1, 17, 1, s ? '#fff' : WOOD[2]); const r = rcOf(it); if (s) { R(13, -4, 5, 8, r); R(14, -5, 3, 2, '#fff'); R(14, 3, 3, 2, r); } else { R(13, -3, 5, 6, r); R(14, -2, 2, 2, '#fff'); R(18, -1, 2, 2, r); R(12, -1, 1, 2, GOLD); } },
    staff: (R, it, m, s) => { R(-8, -1, 34, 2, WOOD[0]); R(-8, -1, 34, 1, WOOD[2]); const r = rcOf(it); if (s === 0) { R(24, -5, 8, 10, r); R(25, -4, 6, 8, mix(r, '#ffffff', 0.35)); R(26, -3, 2, 2, '#fff'); R(22, -1, 2, 2, GOLD); } else if (s === 1) { R(23, -7, 3, 14, GOLD); R(26, -7, 3, 3, GOLD); R(26, 4, 3, 3, GOLD); R(25, -3, 5, 6, r); R(26, -1, 2, 2, '#fff'); } else { R(26, -6, 3, 12, r); R(27, -5, 1, 10, '#fff'); R(24, -2, 2, 4, GOLD); } },
    scepter: (R, it, m, s) => { const r = rcOf(it); R(-4, -1, 18, 2, '#c8a838'); R(-4, -1, 18, 1, '#f0d870'); R(-5, -2, 2, 4, r); if (s === 0) { R(13, -5, 3, 10, '#f0d870'); R(10, -2, 9, 3, '#f0d870'); R(14, -1, 1, 1, r); } else if (s === 1) { R(14, -4, 8, 8, '#f0d870'); R(15, -3, 6, 6, r); R(17, -1, 2, 2, '#fff'); for (let i = 0; i < 8; i += 2) { R(13 + i, -6 + ((i & 2) ? 1 : 0), 1, 2, '#f0d870'); } } else { R(13, -4, 7, 8, r); R(14, -3, 5, 6, mix(r, '#fff', 0.5)); R(12, -5, 9, 1, GOLD); R(12, 4, 9, 1, GOLD); } },
    fists: () => {},
  };
  OW.weaponSprite = (it) => {
    const key = 'w' + it.kind + '|' + it.rar + '|' + ((it.id || 0) % 3 % 2) + '|' + (WD[it.kind] ? 1 : 0);
    let c = cache.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = WWID; c.height = WHT; const g = c.getContext('2d');
    const R = (a, b, l, t, col) => { g.fillStyle = col; g.fillRect(GX + a, GY + b, l, t); };
    if (WD[it.kind]) WD[it.kind](R, it, metal(it), (it.id || 0) % 3 % 2 + ((it.id || 0) % 3 === 2 && ['staff', 'scepter'].includes(it.kind) ? 1 : 0));
    outline(c); cache.set(key, c); return c;
  };
  // off-hand items worn on the body (shield / tome / relic) as small sprites
  OW.offSprite = (it) => {
    const key = 'o' + it.kind + '|' + it.rar + '|' + (it.atype || '') + '|' + ((it.id || 0) % 9);
    let c = cache.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = 16; c.height = 20; const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const s = (it.id || 0) % 3;
    if (it.kind === 'shield') { const a = pal(it, AT.mail[0]); if (s === 0) { R(2, 2, 12, 12, a[0]); R(3, 14, 10, 2, a[0]); R(5, 16, 6, 2, a[1]); R(2, 2, 12, 2, a[2]); R(2, 2, 2, 12, a[2]); R(7, 5, 2, 8, rcOf(it)); R(5, 7, 6, 2, rcOf(it)); } else if (s === 1) { R(4, 1, 8, 14, a[0]); R(2, 4, 12, 8, a[0]); R(6, 15, 4, 3, a[1]); R(4, 1, 8, 2, a[2]); R(7, 3, 2, 12, a[1]); R(7, 7, 2, 2, rcOf(it)); } else { R(3, 2, 10, 10, a[0]); R(4, 12, 8, 3, a[0]); R(6, 15, 4, 2, a[1]); R(3, 2, 10, 2, a[2]); R(6, 5, 4, 4, a[2]); R(7, 6, 2, 2, rcOf(it)); R(3, 6, 1, 4, a[1]); R(12, 6, 1, 4, a[1]); } }
    else if (it.kind === 'tome') { const cols = [['#3a5aa0', '#243a70'], ['#7a2a3a', '#4a1624'], ['#2a6a4a', '#184030']][s]; R(2, 2, 12, 16, cols[0]); R(2, 2, 2, 16, cols[1]); R(4, 3, 9, 14, '#e8e0c0'); R(3, 2, 11, 1, cols[1]); R(6, 7, 5, 5, rcOf(it)); R(7, 8, 3, 3, '#fff'); R(12, 8, 2, 4, GOLD); }
    else { if (s === 0) { R(6, 2, 4, 4, rcOf(it)); R(5, 6, 6, 3, '#c8b860'); R(7, 9, 2, 5, '#a89040'); R(5, 14, 6, 3, '#c8b860'); R(7, 3, 1, 1, '#fff'); } else if (s === 1) { R(3, 3, 10, 5, '#c8b860'); R(4, 8, 8, 3, '#a89040'); R(7, 11, 2, 4, '#a89040'); R(4, 15, 8, 2, '#c8b860'); R(5, 4, 6, 2, rcOf(it)); } else { R(4, 4, 8, 8, '#a89040'); R(5, 5, 6, 6, rcOf(it)); R(6, 6, 2, 2, '#fff'); R(7, 1, 2, 3, '#c8b860'); R(7, 12, 2, 4, '#c8b860'); R(2, 7, 2, 2, '#c8b860'); R(12, 7, 2, 2, '#c8b860'); } }
    outline(c); cache.set(key, c); return c;
  };

  // ---------- public: body sprite (cached) ----------
  const SLOTS = ['helm', 'shoulder', 'chest', 'pants', 'boots', 'amulet'];
  OW.playerBody = (p, dir, frame) => {
    const e = p.eq, key = p.race + '|' + dir + '|' + SLOTS.map((s) => (e[s] ? (e[s].atype || e[s].kind) + e[s].rar + '_' + ((e[s].id || 0) % 9) : '-')).join('.') + '|' + frame;
    let c = cache.get(key); if (c) return c;
    if (cache.size > 220) cache.clear();
    c = OW.stylize(OW.epx(OW.epx(body(p, dir === 'w' ? 'e' : dir, frame))), 4, true); cache.set(key, c); return c; // 80x64 px = 20x16 world units
  };
  // hand pivot (world units relative to sprite centre) per direction (before flip)
  OW.handPivot = (race, dir) => { const g = geo(race, dir === 'w' ? 'e' : dir), x = ((g.tx + g.bw + 1.5 + PAD) - 20) / 2, y = (19 + PAD) / 2; return dir === 'n' ? { x: -x, y } : dir === 's' ? { x, y } : { x: 1, y }; };

  // ---------- inventory icons (32x32) built from the same painters ----------
  const iconCache = {};
  OW.icon = (it) => {
    const key = it.kind + (it.atype || '') + it.rar + '_' + ((it.id || 0) % 9); if (iconCache[key]) return iconCache[key];
    const S = 40, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ge = geo('human', 's'), sk = SKIN.human;
    if (it.wep) { const wc = OW.weaponSprite(it); g.translate(20, 20); g.rotate(-Math.PI / 4); const k = it.kind === 'halberd' || it.kind === 'greataxe' || it.kind === 'greatsword' || it.kind === 'staff' ? 0.62 : 0.8; g.scale(k, k); g.drawImage(wc, -GX - 10, -GY); g.setTransform(1, 0, 0, 1, 0, 0); }
    else if (['shield', 'tome', 'relic'].includes(it.kind)) { const o = OW.offSprite(it); g.drawImage(o, 4, 0, 32, 40); }
    else {
      g.translate(PAD, PAD);
      const sl = it.slot;
      if (sl === 'helm') P.helm(R, ge, it, sk); else if (sl === 'shoulder') { P.shoulder(R, ge, it); }
      else if (sl === 'chest') { P.chest(R, ge, it, sk, 'human'); R(ge.tx - 3, 13, 3, 7, pal(it)[0]); R(ge.tx + ge.bw, 13, 3, 7, pal(it)[0]); R(ge.tx - 3, 13, 1, 7, pal(it)[2]); }
      else if (sl === 'pants') P.pants(R, ge, it, { race: 'human', l: [0, 0], sx: [0, 0] }); else if (sl === 'boots') P.boots(R, ge, it, { race: 'human', l: [0, 0], sx: [0, 0] });
      else jewel(R, it, sl);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    // crop to bbox, scale up x2 (nearest) to fill a 32x32 icon
    const d = g.getImageData(0, 0, S, S).data; let x0 = S, y0 = S, x1 = 0, y1 = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (d[(j * S + i) * 4 + 3]) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
    const out = document.createElement('canvas'); out.width = out.height = 32; const og = out.getContext('2d'); og.imageSmoothingEnabled = false;
    if (x1 >= x0) { const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(30 / w, 30 / h), kk = k >= 2 ? 2 : k >= 1 ? 1 : k; og.drawImage(c, x0, y0, w, h, Math.round(16 - w * kk / 2), Math.round(16 - h * kk / 2), Math.round(w * kk), Math.round(h * kk)); }
    return (iconCache[key] = out.toDataURL());
  };
  const imgCache = {};
  OW.iconImg = (it) => { const url = OW.icon(it); let im = imgCache[url]; if (!im) { im = new Image(); im.src = url; imgCache[url] = im; } return im; };
  function jewel(R, it, sl) {
    const s = (it.id || 0) % 3, r = rcOf(it), cx = 18;
    if (sl === 'ring') { R(cx - 6, 14, 12, 12, GOLD); R(cx - 4, 16, 8, 8, '#0000'); const g = R; R(cx - 4, 16, 8, 8, 'rgba(0,0,0,0)'); // band (hollow centre below)
      R(cx - 6, 14, 12, 12, '#00000000'); R(cx - 5, 15, 10, 10, '#0000'); }
    // simple explicit forms
    const px = (x, y, w, h, c) => R(x, y, w, h, c);
    if (sl === 'ring') { const col = s === 0 ? GOLD : s === 1 ? '#c0c8d4' : '#b87848'; px(cx - 5, 17, 10, 2, col); px(cx - 6, 19, 2, 6, col); px(cx + 4, 19, 2, 6, col); px(cx - 5, 25, 10, 2, col); px(cx - 5, 17, 10, 1, '#fff8'); if (s === 0) { px(cx - 3, 12, 6, 5, r); px(cx - 2, 13, 2, 2, '#fff'); } else if (s === 1) { px(cx - 2, 13, 4, 5, r); px(cx - 4, 15, 8, 1, col); } else { px(cx - 3, 13, 6, 4, r); px(cx - 4, 14, 1, 2, col); px(cx + 3, 14, 1, 2, col); px(cx - 2, 13, 2, 1, '#fff'); } }
    else if (sl === 'amulet') { const col = s === 2 ? '#c0c8d4' : GOLD; for (let i = 0; i < 8; i++) { px(cx - 9 + i, 6 + i, 1, 2, col); px(cx + 8 - i, 6 + i, 1, 2, col); } px(cx - 1, 14, 2, 3, col);
      if (s === 0) { px(cx - 4, 17, 8, 8, r); px(cx - 3, 18, 3, 3, '#fff'); px(cx - 5, 18, 1, 6, col); px(cx + 4, 18, 1, 6, col); } else if (s === 1) { px(cx - 3, 17, 6, 3, col); px(cx - 4, 20, 8, 4, r); px(cx - 2, 24, 4, 2, r); px(cx - 2, 21, 2, 2, '#fff'); } else { px(cx - 5, 17, 10, 6, col); px(cx - 3, 18, 6, 4, r); px(cx - 1, 19, 2, 2, '#fff'); px(cx - 2, 23, 4, 3, col); } }
    else { // artifact
      if (s === 0) { px(cx - 7, 8, 14, 12, '#d8d4c0'); px(cx - 5, 20, 10, 4, '#b8b4a0'); px(cx - 5, 12, 4, 4, DARK); px(cx + 1, 12, 4, 4, DARK); px(cx - 5, 12, 4, 1, r); px(cx + 1, 12, 4, 1, r); px(cx - 3, 24, 2, 3, '#d8d4c0'); px(cx + 1, 24, 2, 3, '#d8d4c0'); }
      else if (s === 1) { px(cx - 7, 9, 14, 14, mix(r, '#000000', 0.4)); px(cx - 5, 7, 10, 18, mix(r, '#000000', 0.4)); px(cx - 5, 10, 10, 12, r); px(cx - 3, 11, 4, 4, '#fff'); px(cx - 6, 25, 12, 3, GOLD); }
      else { px(cx - 2, 6, 4, 4, GOLD); px(cx - 6, 10, 12, 4, GOLD); px(cx - 5, 14, 10, 8, r); px(cx - 3, 15, 3, 3, '#fff'); px(cx - 4, 22, 8, 2, GOLD); px(cx - 2, 24, 4, 4, GOLD); }
    }
  }
  OW.glowCanvas = null;
})();
