// Hollowfall - 32x32 item icons: material by armor type, accent by top stat, glow/tint by special effects
(function () {
  const OW = window.OW, S = 32, cache = {};
  const ACC = { str: '#e04a3a', agi: '#50d060', tou: '#d08a40', end: '#c8a050', luck: '#f0d040', wis: '#4a90ff', faith: '#fff0a0', mdmg: '#b060ff', ddmg: '#ffd860', crit: '#ff4060', critd: '#ff4060', as: '#40e0e0', ms: '#40d0b0', cdr: '#80e8ff', status: '#90d040', lifesteal: '#d02050', area: '#ff9a40', mana: '#4a70ff', fmax: '#ffe070', xp: '#80ffa0', dmg: '#ff7040', hp: '#e04040', hpr: '#e04040' };
  const FXC = { burn: '#ff7a30', scorch: '#ff7a30', fireaura: '#ff6a20', meteor: '#ff7a30', volatile: '#ff9a40', chill: '#70c8ff', freeze: '#70c8ff', frostaura: '#70c8ff', poison: '#70e050', bolt: '#ffe860', chain: '#ffe860', laegis: '#ffe860', shock: '#ffe860', bleed: '#d02030', lifesteal: '#d02030', thirst: '#d02030', plague: '#70e050', retri: '#ff9040', regrowth: '#60e090', arcana: '#b070ff', echo: '#b070ff', might: '#ff8040', brutality: '#ff4060' };
  const MAT = {
    cloth: ['#b79af0', '#7a52b8', '#3a2060'], leather: ['#c28a4e', '#8a5a2a', '#3e2410'], mail: ['#b4c0d0', '#7a8aa0', '#2c3644'], plate: ['#eef2f8', '#a4b0c0', '#3a4452'],
    steel: ['#f0f4fa', '#9aa4b4', '#3a4250'], wood: ['#a8794a', '#6a4a2a', '#2a1a0c'], gold: ['#fff0a0', '#d8a830', '#6a4a10'], gem: ['#ffffff', '#c0c0c0', '#404040'],
  };
  const shade = (c, f) => { const n = parseInt(c.slice(1), 16), r = Math.min(255, ((n >> 16) & 255) * f) | 0, g = Math.min(255, ((n >> 8) & 255) * f) | 0, b = Math.min(255, (n & 255) * f) | 0; return `rgb(${r},${g},${b})`; };
  function paint(g, m, draw, texture) {
    const lg = g.createLinearGradient(4, 4, 28, 30); lg.addColorStop(0, m[0]); lg.addColorStop(0.5, m[1]); lg.addColorStop(1, m[2]);
    const p = new Path2D(); draw(p);
    g.fillStyle = lg; g.fill(p);
    if (texture) { g.save(); g.clip(p); texture(g, m); g.restore(); }
    g.lineWidth = 1.4; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,4,12,.9)'; g.stroke(p);
  }
  // material textures drawn across the clipped silhouette
  const TEX = {
    cloth: (g) => { g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; for (let i = -32; i < 64; i += 5) { g.beginPath(); g.moveTo(i, 32); g.quadraticCurveTo(i + 8, 16, i + 4, 0); g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.18)'; for (let i = -30; i < 64; i += 5) { g.beginPath(); g.moveTo(i + 2, 32); g.quadraticCurveTo(i + 10, 16, i + 6, 0); g.stroke(); } },
    leather: (g) => { g.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 2; y < 32; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 32; x += 4) g.fillRect(x, y, 2, 1); g.strokeStyle = 'rgba(240,210,150,.5)'; g.setLineDash([2, 2]); g.lineWidth = 1; g.strokeRect(6.5, 6.5, 19, 19); g.setLineDash([]); },
    mail: (g) => { g.strokeStyle = 'rgba(20,28,40,.45)'; g.lineWidth = 0.9; for (let y = 0; y < 34; y += 3.5) for (let x = ((y / 3.5) | 0) % 2 ? 1.75 : 0; x < 34; x += 3.5) { g.beginPath(); g.arc(x, y, 1.75, 0, Math.PI); g.stroke(); } },
    plate: (g) => { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(0, 8); g.lineTo(32, 0); g.lineTo(32, 6); g.lineTo(0, 16); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 22, 32, 10); },
  };
  const gem = (g, x, y, r, col) => { const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.5, x, y, r * 1.4); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, col); gr.addColorStop(1, shade(col, 0.35)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(8,4,12,.85)'; g.lineWidth = 1; g.stroke(); };
  const rivets = (g, pts) => { for (const [x, y] of pts) { g.fillStyle = '#fff'; g.globalAlpha = 0.8; g.fillRect(x - 0.6, y - 0.6, 1.4, 1.4); g.globalAlpha = 1; } };

  // ----- shapes (return path builders) -----
  const SH = {
    helm: (p, t) => { p.moveTo(8, 26); p.lineTo(7, 14); p.quadraticCurveTo(8, 4, 16, 4); p.quadraticCurveTo(24, 4, 25, 14); p.lineTo(24, 26); p.lineTo(19, 26); p.lineTo(19, 17); p.lineTo(13, 17); p.lineTo(13, 26); p.closePath(); if (t === 'cloth') { p.moveTo(16, 2); p.lineTo(21, 8); p.lineTo(11, 8); p.closePath(); } },
    shoulder: (p, t) => { p.moveTo(3, 24); p.quadraticCurveTo(2, 8, 16, 7); p.quadraticCurveTo(30, 8, 29, 24); p.lineTo(22, 20); p.quadraticCurveTo(16, 17, 10, 20); p.closePath(); },
    chest: (p, t) => { p.moveTo(3, 9); p.lineTo(10, 4); p.quadraticCurveTo(16, 9, 22, 4); p.lineTo(29, 9); p.lineTo(27, 16); p.lineTo(24, 14); p.lineTo(24, 28); p.lineTo(8, 28); p.lineTo(8, 14); p.lineTo(5, 16); p.closePath(); },
    pants: (p) => { p.moveTo(8, 4); p.lineTo(24, 4); p.lineTo(25, 14); p.lineTo(23, 29); p.lineTo(17, 29); p.lineTo(16, 15); p.lineTo(15, 29); p.lineTo(9, 29); p.lineTo(7, 14); p.closePath(); },
    boots: (p) => { p.moveTo(10, 4); p.lineTo(19, 4); p.lineTo(19, 20); p.quadraticCurveTo(27, 21, 28, 26); p.lineTo(28, 28); p.lineTo(7, 28); p.lineTo(8, 20); p.closePath(); },
    shield: (p, t) => { p.moveTo(5, 5); p.lineTo(27, 5); p.lineTo(27, 17); p.quadraticCurveTo(26, 26, 16, 30); p.quadraticCurveTo(6, 26, 5, 17); p.closePath(); },
  };
  const ARMOR = ['helm', 'shoulder', 'chest', 'pants', 'boots'];

  function weapon(g, it, tint) {
    const k = it.kind, st = MAT.steel, wd = MAT.wood, tn = tint ? [shade(tint, 1.5), tint, shade(tint, 0.35)] : st;
    const blade = (x1, y1, x2, y2, w) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w; paint(g, tn, (p) => { p.moveTo(x1 + nx, y1 + ny); p.lineTo(x2 + nx * 0.4, y2 + ny * 0.4); p.lineTo(x2 + dx * 0.0 + (x2 - x1) * 0.06, y2 + (y2 - y1) * 0.06); p.lineTo(x2 - nx * 0.4, y2 - ny * 0.4); p.lineTo(x1 - nx, y1 - ny); p.closePath(); }); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const haft = (x1, y1, x2, y2, w = 2.2) => { g.lineCap = 'round'; g.strokeStyle = 'rgba(8,4,12,.9)'; g.lineWidth = w + 1.6; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = wd[1]; g.lineWidth = w; g.stroke(); g.strokeStyle = wd[0]; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x1 - 0.5, y1); g.lineTo(x2 - 0.5, y2); g.stroke(); };
    const guard = (x, y, w, ang) => { g.save(); g.translate(x, y); g.rotate(ang); paint(g, MAT.gold, (p) => p.rect(-w / 2, -1.4, w, 2.8)); g.restore(); };
    const sword = (len, w, hand) => { haft(6, 26, 8.5, 23.5, 2.6); blade(9.5, 22.5, 9.5 + len, 22.5 - len, w); guard(9, 23, 9, -0.785); };
    if (k === 'dagger') { haft(7, 26, 9, 24, 2.4); blade(10, 23, 22, 11, 2.4); guard(9.5, 23.5, 7, -0.785); }
    else if (k === 'shortsword') sword(15, 2.2);
    else if (k === 'greatsword') { sword(19, 3); }
    else if (k === 'axe' || k === 'greataxe') { const big = k === 'greataxe'; haft(9, 28, 22, 6, 2.2); paint(g, tn, (p) => { p.moveTo(19, 6); p.quadraticCurveTo(big ? 30 : 28, 3, big ? 29 : 27, big ? 15 : 13); p.quadraticCurveTo(22, big ? 16 : 14, 19, 12); p.closePath(); }); }
    else if (k === 'mace' || k === 'hammer') { const h = k === 'hammer'; haft(8, 29, 21, 10, 2.4); paint(g, tn, (p) => { if (h) { p.rect(14, 3, 14, 9); } else { p.arc(22, 9, 6, 0, 6.3); } }); if (!h) { g.fillStyle = 'rgba(255,255,255,.6)'; for (const [x, y] of [[22, 3.5], [27, 9], [17, 9], [22, 14.5]]) g.fillRect(x - 1, y - 1, 2, 2); } }
    else if (k === 'halberd') { haft(6, 30, 24, 4, 2); paint(g, tn, (p) => { p.moveTo(24, 3); p.lineTo(28, 7); p.lineTo(24, 12); p.lineTo(20, 9); p.closePath(); }); paint(g, tn, (p) => { p.moveTo(23, 12); p.quadraticCurveTo(14, 13, 12, 20); p.lineTo(20, 15); p.closePath(); }); }
    else if (k === 'bow' || k === 'crossbow') {
      if (k === 'bow') { g.strokeStyle = 'rgba(8,4,12,.9)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(8, 16, 14, -1.1, 1.1); g.stroke(); g.strokeStyle = wd[1]; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = '#e8e0c8'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(8 + 14 * Math.cos(-1.1), 16 + 14 * Math.sin(-1.1)); g.lineTo(8 + 14 * Math.cos(1.1), 16 + 14 * Math.sin(1.1)); g.stroke(); blade(10, 16, 28, 16, 0.9); }
      else { haft(5, 16, 27, 16, 3); g.strokeStyle = 'rgba(8,4,12,.9)'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(12, 6); g.quadraticCurveTo(16, 16, 12, 26); g.stroke(); g.strokeStyle = wd[0]; g.lineWidth = 2; g.stroke(); blade(9, 16, 26, 16, 0.8); }
    } else if (k === 'wand') { haft(7, 27, 22, 10, 1.9); gem(g, 23.5, 8, 3.4, tint || '#b080ff'); }
    else if (k === 'staff') { haft(10, 30, 21, 8, 2.4); gem(g, 22, 7, 4.4, tint || '#60a0ff'); g.strokeStyle = MAT.gold[1]; g.lineWidth = 1.3; g.beginPath(); g.arc(22, 7, 6.4, 0.5, 2.6); g.stroke(); }
    else if (k === 'scepter') { haft(8, 29, 21, 12, 2.4); paint(g, MAT.gold, (p) => { p.arc(23, 9, 5.5, 0, 6.3); }); gem(g, 23, 9, 3, tint || '#fff0a0'); }
    else { haft(8, 28, 22, 8, 2.4); }
  }
  function jewel(g, it, acc, rc) {
    const k = it.kind;
    if (k === 'ring') { g.strokeStyle = 'rgba(8,4,12,.9)'; g.lineWidth = 6; g.beginPath(); g.ellipse(16, 19, 9, 8, 0, 0, 6.3); g.stroke(); const gr = g.createLinearGradient(6, 10, 26, 28); gr.addColorStop(0, MAT.gold[0]); gr.addColorStop(0.6, MAT.gold[1]); gr.addColorStop(1, MAT.gold[2]); g.strokeStyle = gr; g.lineWidth = 4; g.stroke(); paint(g, MAT.gold, (p) => { p.moveTo(11, 9); p.lineTo(21, 9); p.lineTo(23, 13); p.lineTo(9, 13); p.closePath(); }); gem(g, 16, 8, 4.2, acc); }
    else if (k === 'amulet') { g.strokeStyle = 'rgba(8,4,12,.9)'; g.lineWidth = 2.8; g.beginPath(); g.moveTo(5, 3); g.quadraticCurveTo(16, 24, 27, 3); g.stroke(); g.strokeStyle = MAT.gold[1]; g.lineWidth = 1.4; g.stroke(); paint(g, MAT.gold, (p) => { p.moveTo(16, 15); p.lineTo(22, 21); p.lineTo(16, 29); p.lineTo(10, 21); p.closePath(); }); gem(g, 16, 21.5, 3.6, acc); }
    else if (k === 'artifact') { const gr = g.createRadialGradient(16, 16, 2, 16, 16, 14); gr.addColorStop(0, acc); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.5; g.fillStyle = gr; g.fillRect(0, 0, 32, 32); g.globalAlpha = 1; paint(g, MAT.gold, (p) => { p.moveTo(10, 28); p.lineTo(22, 28); p.lineTo(20, 22); p.lineTo(12, 22); p.closePath(); }); paint(g, [shade(acc, 1.6), acc, shade(acc, 0.3)], (p) => { p.moveTo(16, 3); p.lineTo(24, 12); p.lineTo(20, 23); p.lineTo(12, 23); p.lineTo(8, 12); p.closePath(); }); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(16, 3); g.lineTo(14, 23); g.moveTo(8, 12); g.lineTo(24, 12); g.stroke(); }
    else if (k === 'tome') { paint(g, ['#5a7ad0', '#3a5aa0', '#141c40'], (p) => p.rect(6, 4, 20, 24)); g.fillStyle = '#e8dcc0'; g.fillRect(8, 26, 18, 2); paint(g, MAT.gold, (p) => p.rect(6, 4, 3, 24)); g.strokeStyle = MAT.gold[1]; g.lineWidth = 1.2; g.strokeRect(12, 8, 11, 11); gem(g, 17.5, 13.5, 3, acc); }
    else if (k === 'relic') { paint(g, MAT.gold, (p) => { p.moveTo(14, 4); p.lineTo(18, 4); p.lineTo(18, 12); p.lineTo(26, 12); p.lineTo(26, 16); p.lineTo(18, 16); p.lineTo(18, 28); p.lineTo(14, 28); p.lineTo(14, 16); p.lineTo(6, 16); p.lineTo(6, 12); p.lineTo(14, 12); p.closePath(); }); gem(g, 16, 14, 3, acc); }
  }
  // hand-made art variants: hue drift per item, rarity grade, element tint from special effects, stat sparkles
  const ART = {}, hash = (n) => { n = (Math.imul(n | 0, 2654435761) >>> 0); return (n % 1000) / 1000; };
  const artVariant = (it) => {
    const src = OW.ITEM_ART[it.kind]; let im = ART[src];
    if (!im) { im = ART[src] = new Image(); im.onload = () => { for (const k in vcache) delete vcache[k]; if (OW.UI) OW.UI.invDirty = true; }; im.src = src; }
    if (!im.complete || !im.naturalWidth) return null;
    const R = OW.RARITIES, rc = R[it.rar].color, top = it.stats.slice().sort((a, b) => b.v - a.v)[0], acc = (top && ACC[top.k]) || rc;
    const fxc = (it.fx.find((e) => FXC[e.id]) || {}).id, tint = fxc ? FXC[fxc] : null;
    const key = [it.kind, it.rar, it.id % 7, top && top.k, fxc].join('|');
    if (vcache[key]) return vcache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    if (it.rar >= 3 || tint) { const col = tint || rc, gr = g.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.08 + 0.035 * it.rar; g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.globalAlpha = 1; }
    const hue = Math.round((hash(it.id) - 0.5) * (it.rar >= 5 ? 24 : 70));
    g.filter = `hue-rotate(${hue}deg) saturate(${0.9 + it.rar * 0.07}) brightness(${0.94 + it.rar * 0.02})`;
    g.drawImage(im, 0, 0, 128, 128); g.filter = 'none';
    if (tint) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.22; g.fillStyle = tint; g.fillRect(0, 0, 128, 128); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    // stat sparkles: one per rolled stat
    it.stats.slice(0, 4).forEach((s, n) => { const x = [14, 114, 16, 112][n], y = [16, 20, 108, 110][n], col = ACC[s.k] || '#fff'; g.fillStyle = col; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 3, y - 3); g.lineTo(x + 9, y); g.lineTo(x + 3, y + 3); g.lineTo(x, y + 9); g.lineTo(x - 3, y + 3); g.lineTo(x - 9, y); g.lineTo(x - 3, y - 3); g.fill(); });
    return (vcache[key] = c.toDataURL());
  };
  OW.shineOf = (it) => { if (it.rar < 1) return null; const fxc = (it.fx.find((e) => FXC[e.id]) || {}).id; return { c: fxc ? FXC[fxc] : '#ffffff', d: Math.max(1.4, 4.2 - it.rar * 0.35).toFixed(2) + 's', o: Math.min(0.95, 0.35 + it.rar * 0.08).toFixed(2), dl: (hash(it.id + 5) * 3).toFixed(2) + 's' }; };
  const vcache = {};
  // hand-made art: drop a PNG in assets/items/<kind>.png and list the kind here
  OW.ITEM_ART = Object.fromEntries(['mace', 'greatsword', 'greataxe', 'scepter', 'shortsword', 'wand', 'staff', 'dagger'].map((k) => [k, 'assets/items/' + k + '.png']));
  OW.icon = (it) => {
    if (OW.ITEM_ART[it.kind] && it.wep) { let v = null; try { v = artVariant(it); } catch (e) { /* tainted canvas (file://) */ } return v || OW.ITEM_ART[it.kind]; }
    const R = OW.RARITIES, rc = R[it.rar].color, top = it.stats.slice().sort((a, b) => b.v - a.v)[0], acc = (top && ACC[top.k]) || rc;
    const fxc = (it.fx.find((e) => FXC[e.id]) || {}).id, tint = fxc ? FXC[fxc] : null;
    const key = [it.kind, it.atype, it.rar, top && top.k, it.fx.map((e) => e.id).join(','), it.wep ? 1 : 0].join('|');
    if (cache[key]) return cache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.scale(4, 4);
    const at = it.atype;
    if (it.wep) weapon(g, it, tint);
    else if (ARMOR.includes(it.kind) || it.kind === 'shield') {
      const t = at || 'plate', m = MAT[t];
      paint(g, m, (p) => SH[it.kind](p, t), TEX[t]);
      if (it.kind === 'chest') { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(16, 9); g.lineTo(16, 28); g.stroke(); }
      // trim + accent gem by top stat
      g.strokeStyle = t === 'plate' || t === 'mail' ? MAT.gold[1] : rc; g.lineWidth = 1; g.globalAlpha = 0.9;
      const gy = { helm: 11, shoulder: 14, chest: 17, pants: 9, boots: 11, shield: 14 }[it.kind]; g.globalAlpha = 1;
      gem(g, 16, gy, it.kind === 'shield' ? 3.6 : 2.6, acc);
      if (t === 'plate') rivets(g, it.kind === 'chest' ? [[11, 8], [21, 8], [11, 24], [21, 24]] : it.kind === 'shield' ? [[8, 8], [24, 8], [8, 17], [24, 17]] : [[10, 8], [22, 8]]);
      if (t === 'leather' && it.kind !== 'shield') { g.fillStyle = '#d8b070'; g.fillRect(14, 4, 4, 2); }
    } else jewel(g, it, acc, rc);
    g.setTransform(1, 0, 0, 1, 0, 0); OW.stylize(c, 4, true);
    // specular glint on the lit upper-left of the item
    g.save(); g.globalCompositeOperation = 'source-atop'; const sg = g.createLinearGradient(0, 0, 128, 128); sg.addColorStop(0, 'rgba(255,245,220,.28)'); sg.addColorStop(0.4, 'rgba(255,245,220,0)'); sg.addColorStop(1, 'rgba(10,5,30,.25)'); g.fillStyle = sg; g.fillRect(0, 0, 128, 128); g.restore();
    g.save(); g.globalCompositeOperation = 'destination-over'; g.scale(4, 4);
    // glow for items with special effects / high rarity
    if (it.fx.length || it.rar >= 4) { const col = tint || rc, gr = g.createRadialGradient(16, 16, 4, 16, 16, 16); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.18 + 0.1 * Math.min(3, it.fx.length); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); g.globalAlpha = 1; }
    g.restore();
    g.save(); g.scale(4, 4);
    // sparkles: one per special effect
    it.fx.slice(0, 4).forEach((e, i) => { const x = [4, 27, 5, 26][i], y = [5, 6, 25, 26][i]; g.fillStyle = FXC[e.id] || '#fff'; g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + 1, y - 1); g.lineTo(x + 3, y); g.lineTo(x + 1, y + 1); g.lineTo(x, y + 3); g.lineTo(x - 1, y + 1); g.lineTo(x - 3, y); g.lineTo(x - 1, y - 1); g.fill(); });
    g.restore();
    return (cache[key] = c.toDataURL());
  };
})();
