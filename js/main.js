// Hollowfall - main loop, input, rendering, world interaction
(function () {
  const OW = window.OW, UI = OW.UI, VW = 480, VH = 270;
  const $ = (s) => document.querySelector(s);
  const cv = $('#game'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const light = document.createElement('canvas'); light.width = VW; light.height = VH; const lg = light.getContext('2d');
  const inp = { w: 0, a: 0, s: 0, d: 0, shift: 0, space: false, attack: false, arcane: false, nova: false, race: false, mx: 0, my: 0, sx: 240, sy: 135, q: 0, rmb: 0 };
  OW.G = null; OW.inp = inp;

  OW.startGame = (race, save) => {
    OW.audioInit();
    const G = (OW.G = { state: 'play', time: 0, danger: 1, world: OW.genWorld(save ? save.seed : undefined), player: null, enemies: [], pproj: [], eproj: [], hazards: [], drops: [], floaters: [], rings: [], parts: [], beams: [], booms: [], fires: [], later: [], boss: null, kills: 0, nextEvent: 300, eventIdx: 0, spawnT: 0, shake: 0, blind: 0, recalcT: 0, exploreT: 0, cam: { x: 0, y: 0 }, prompt: null });
    const p = (G.player = OW.newPlayer(race)); p.x = G.world.spawn.x; p.y = G.world.spawn.y;
    if (save) { // restore a saved run
      const sp = save.player; Object.assign(p, sp, { cd: Object.assign(p.cd, sp.cd), S: null }); OW.recalc(p); p.invuln = 2; p.roll = 0; p.swing = null; p.pull = null;
      Object.assign(G, save.g); G.world.props.forEach((pr, i) => { const s = save.props[i]; if (s && typeof s === 'object') Object.assign(pr, { used: !!s.u, gone: !!s.g, x: s.x, y: s.y, tier: s.tier, openT: s.o, rt: s.rt, uses: s.n || 0 }); else if (s) pr.used = true; });
    }
    UI.initMap(); UI.hideScreen();
    if (save && save.map) { const im = new Image(); im.onload = () => { UI.miniCtx.clearRect(0, 0, UI.mini.width, UI.mini.height); UI.miniCtx.drawImage(im, 0, 0); }; im.src = save.map; } $('#hud').className = ''; $('#inv').className = 'hidden'; $('#mapwrap').className = 'hidden';
    if (save) { UI.invDirty = true; OW.msg('Game loaded', '#aaffaa'); return; }
    UI.invDirty = true; OW.msg(`You are ${race === 'human' ? 'a' : 'an'} ${OW.RACES[race].name}. Survive.`, '#ddd'); OW.msg('Explore the ruins nearby — shrines and chests await. Tab = inventory', '#aaa');
  };
  OW.gameOver = () => { const G = OW.G; if (G.state === 'dead') return; G.state = 'dead'; OW.sfx('death'); $('#hud').className = 'hidden'; UI.showDeath(G); };

  // ---------- input ----------
  const KEYS = { w: 'w', a: 'a', s: 's', d: 'd', arrowup: 'w', arrowleft: 'a', arrowdown: 's', arrowright: 'd' };
  addEventListener('keydown', (e) => {
    const G = OW.G, k = e.key.toLowerCase();
    if (k === 'tab') { e.preventDefault(); if (!G || e.repeat) return; if (G.state === 'play') { G.state = 'inv'; UI.openInv('inv'); } else if (G.state === 'inv') { G.state = 'play'; UI.closeInv(); } return; }
    if (!G) return;
    if (k === 'p') { e.preventDefault(); if (e.repeat) return; if (G.state === 'play') { G.state = 'inv'; UI.openInv('attr'); } else if (G.state === 'inv') { if (UI.invTab === 'attr') { G.state = 'play'; UI.closeInv(); } else { UI.invTab = 'attr'; UI.renderInv(); } } return; }
    if (k === 'escape') { if (G.state === 'play') { G.state = 'paused'; UI.showPause(); } else if (G.state === 'paused') { G.state = 'play'; UI.hideScreen(); } else if (G.state === 'inv') { G.state = 'play'; UI.closeInv(); } else if (G.state === 'map') { G.state = 'play'; $('#mapwrap').className = 'hidden'; } return; }
    if (k === 'm' && !e.repeat) { if (G.state === 'play') { G.state = 'map'; $('#mapwrap').className = ''; UI.drawMini(true); } else if (G.state === 'map') { G.state = 'play'; $('#mapwrap').className = 'hidden'; } return; }
    if (G.state !== 'play') return;
    if (KEYS[k]) { inp[KEYS[k]] = 1; e.preventDefault(); }
    else if (k === 'n') OW.toggleMute();
    else if (k === 'shift') inp.shift = 1;
    else if (k === ' ') { inp.space = true; e.preventDefault(); }
    else if (k === 'q') inp.q = 1;
    else if (k === 'e' && !e.repeat) inp.nova = true;
    else if (k === 'r' && !e.repeat) inp.race = true;
    else if (k === 'c' && !e.repeat) inp.off = true;
    else if (k === 'v' && !e.repeat) inp.v = true;
    else if (k === 'f' && !e.repeat) interact();
  });
  addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (KEYS[k]) inp[KEYS[k]] = 0; else if (k === 'shift') inp.shift = 0; else if (k === 'q') inp.q = 0; });
  addEventListener('blur', () => { inp.w = inp.a = inp.s = inp.d = inp.shift = inp.q = inp.rmb = 0; inp.attack = false; });
  cv.addEventListener('mousedown', (e) => { if (e.button === 0) inp.attack = true; if (e.button === 2) inp.rmb = 1; });
  addEventListener('mouseup', (e) => { if (e.button === 0) inp.attack = false; if (e.button === 2) inp.rmb = 0; });
  addEventListener('contextmenu', (e) => { if (e.target === cv) e.preventDefault(); });
  addEventListener('mousemove', (e) => { const r = cv.getBoundingClientRect(); inp.sx = ((e.clientX - r.left) / r.width) * VW; inp.sy = ((e.clientY - r.top) / r.height) * VH; });
  function layout() {
    const s = Math.min(innerWidth / 16, innerHeight / 9), w = Math.floor(s * 16), h = Math.floor(s * 9), st = $('#stage');
    st.style.width = w + 'px'; st.style.height = h + 'px'; st.style.fontSize = Math.max(11, h / 25) + 'px';
  }
  addEventListener('resize', layout); layout();

  // ---------- interaction ----------
  function nearProp() {
    const G = OW.G, p = G.player; let best = null, bd = 26;
    for (const pr of G.world.props) { if (pr.used || pr.gone) continue; const d = OW.dist(pr.x, pr.y, p.x, p.y); if (d < bd) { bd = d; best = pr; } }
    return best;
  }
  const PROMPT = { chest: 'Open Chest', shrine: 'Pray at Shrine', anvil: 'Use Anvil', altar: 'Touch the Altar', secret: 'Investigate', spring: 'Drink from Spring' };
  OW.interact = interact;
  function interact() {
    const G = OW.G, p = G.player, pr = nearProp(); if (!pr) return;
    if (pr.t === 'anvil') { G.state = 'inv'; OW.UI.anvil = pr; OW.UI.openInv('anvil'); OW.sfx('shrine'); return; }
    pr.used = true; const L = G.danger, S = p.S; OW.sfx(pr.t === 'chest' ? 'chest' : 'shrine');
    if (pr.t === 'chest') {
      const rolls = [10, 25, 60][pr.tier]; const items = OW.lootRolls(rolls, L, S.luck);
      items.push(OW.guaranteed(L, S.luck, pr.tier === 0 ? 0 : pr.tier === 1 ? 1 : 2)); if (pr.tier === 2) items.push(OW.guaranteed(L, S.luck, 2));
      items.forEach((it) => OW.addDrop(it, pr.x, pr.y, 120)); OW.burst(pr.x, pr.y, 12, '#ffd040'); OW.msg(`Chest opened (${items.length} items)`, '#ffd040');
    } else if (pr.t === 'shrine') {
      const sh = pr.sh, ex = p.buffs.find((b) => b.id === sh.id); if (ex) ex.t = sh.dur; else p.buffs.push({ id: sh.id, name: sh.name, t: sh.dur, col: sh.col, buff: sh.buff });
      OW.recalc(p); OW.msg(`${sh.name}: ${sh.desc} (${sh.dur}s)`, sh.col); OW.ring(pr.x, pr.y, 30, sh.col);
    } else if (pr.t === 'altar') { const r = pr.alt.f(p); OW.recalc(p); OW.msg(`Permanent blessing: ${r}`, '#d080ff'); OW.ring(pr.x, pr.y, 40, '#d080ff'); }
    else if (pr.t === 'secret') {
      const a = OW.pick(OW.ATTRS), b = OW.pick(OW.ATTRS); p.perm.attrs[a] = (p.perm.attrs[a] || 0) + 8; p.perm.attrs[b] = (p.perm.attrs[b] || 0) + 8; OW.recalc(p);
      [OW.guaranteed(L, S.luck, 2), OW.guaranteed(L, S.luck, 2), OW.guaranteed(L, S.luck, 3)].concat(OW.lootRolls(25, L, S.luck)).forEach((it) => OW.addDrop(it, pr.x, pr.y, 150));
      OW.msg(`Secret found! +8 ${OW.ATTR[a].name}, +8 ${OW.ATTR[b].name}`, '#80ffd0'); OW.ring(pr.x, pr.y, 60, '#80ffd0');
    } else if (pr.t === 'spring') { p.hp = S.maxHp; p.mana = S.maxMana; p.faith = S.maxFaith; p.stam = S.maxStam; OW.msg('The spring restores you.', '#60c0ff'); OW.ring(pr.x, pr.y, 30, '#60c0ff'); }
    UI.invDirty = true;
  }

  // ---------- update ----------
  function update(dt) {
    const G = OW.G, p = G.player;
    G.time += dt; G.danger = 1 + Math.floor(G.time / 20);
    inp.arcane = !!(inp.q || inp.rmb);
    G.cam.x = OW.clamp(Math.round(p.x - VW / 2), 0, G.world.W * 16 - VW); G.cam.y = OW.clamp(Math.round(p.y - VH / 2), 0, G.world.H * 16 - VH);
    inp.mx = inp.sx + G.cam.x; inp.my = inp.sy + G.cam.y;
    if (inp.touch) { // touch: aim stick sets direction; otherwise face where you walk
      if (!inp.aimOn && inp.jl) inp.ta = Math.atan2(inp.jy, inp.jx);
      inp.mx = p.x + Math.cos(inp.ta || 0) * 130; inp.my = p.y + Math.sin(inp.ta || 0) * 130;
    }
    OW.updatePlayer(dt, inp);
    if (G.state !== 'play') return;
    if ((p.pendAbil || 0) + (p.pendPas || 0) > 0) { G.state = 'upgrade'; inp.attack = false; UI.showBlessing(); return; }
    OW.updateSpawns(dt); OW.updateEnemies(dt); OW.updatePProj(dt); OW.updateEProj(dt); OW.updateHazards(dt); OW.updateDrops(dt); OW.updateFires(dt);
    // opened chests vanish after a few seconds and respawn somewhere else later
    for (const pr of G.world.props) {
      if (pr.t === 'anvil') { if (pr.uses >= 2 && !pr.gone) { pr.gone = true; pr.rt = G.time + OW.rand(30, 60); } else if (pr.gone && G.time >= pr.rt) { const q = G.world.randomLandPos(p.x, p.y, 200); if (q) { pr.x = q.x; pr.y = q.y; pr.uses = 0; pr.gone = false; } else pr.rt += 10; } continue; }
      if (pr.t !== 'chest' || !pr.used) continue;
      if (!pr.gone) { pr.openT = (pr.openT || 0) + dt; if (pr.openT >= 4) { pr.gone = true; pr.rt = G.time + OW.rand(45, 120); } }
      else if (G.time >= pr.rt) {
        const q = G.world.randomLandPos(p.x, p.y, 160);
        if (q) { pr.x = q.x; pr.y = q.y; pr.tier = Math.random() < 0.15 ? 1 : 0; pr.used = false; pr.gone = false; pr.openT = 0; } else pr.rt += 10;
      }
    }
    for (const a of [G.floaters, G.rings, G.beams, G.booms]) for (let i = a.length - 1; i >= 0; i--) { a[i].t -= dt; if (a[i].t <= 0) a.splice(i, 1); }
    for (const f of G.floaters) f.y += (f.vy === undefined ? -18 : f.vy) * dt;
    for (let i = G.parts.length - 1; i >= 0; i--) { const q = G.parts[i]; q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.94; q.vy *= 0.94; if (q.t <= 0) G.parts.splice(i, 1); }
    G.shake *= Math.pow(0.02, dt); if (G.blind > 0) G.blind -= dt;
    G.exploreT -= dt; if (G.exploreT <= 0) { G.exploreT = 0.3; UI.reveal(); }
    const pr = nearProp(); G.prompt = pr; const pe = $('#prompt'); const t = pr ? `[F] ${PROMPT[pr.t]}` : ''; if (pe.textContent !== t) pe.textContent = t;
    UI.updateHud(); UI.drawMini(false);
  }

  // ---------- render ----------
  const R2 = (v) => Math.round(v * 4) / 4;
  // ---- graphics quality: render scale (pixels per world unit). 'auto' drops resolution when frames get slow and recovers when they're fast ----
  const gfx = OW.gfx = { mode: 'auto', max: 4, scale: 4, ema: 16, lowT: 0, highT: 0 };
  try { const sv = localStorage.getItem('hollowfall_gfx'); if (sv) gfx.mode = sv; } catch (e) {}
  OW.setGfx = (mode) => { gfx.mode = mode; try { localStorage.setItem('hollowfall_gfx', mode); } catch (e) {} if (mode !== 'auto') gfx.scale = gfx.max = +mode; else { gfx.max = 4; } gfx.lowT = gfx.highT = 0; };
  if (gfx.mode !== 'auto') gfx.scale = gfx.max = +gfx.mode;
  function adaptGfx(ms) {
    if (gfx.mode !== 'auto' || ms > 250) return; gfx.ema += (ms - gfx.ema) * 0.08;
    if (gfx.ema > 24 && gfx.scale > 2) { gfx.lowT += ms; if (gfx.lowT > 1500) { gfx.scale--; gfx.lowT = 0; gfx.ema = 16; } } else gfx.lowT = 0;
    if (gfx.ema < 13 && gfx.scale < gfx.max) { gfx.highT += ms; if (gfx.highT > 15000) { gfx.scale++; gfx.highT = 0; gfx.ema = 16; } } else gfx.highT = 0;
  }
  // soft two-layer drop shadow (light from upper-left). Not used for enemy projectiles.
  function shadow(x, y, rx, ry, a) {
    g.fillStyle = `rgba(0,0,0,${a * 0.5})`; g.beginPath(); g.ellipse(x + rx * 0.2, y, rx * 1.2, ry * 1.3, 0, 0, OW.TAU); g.fill();
    g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x + rx * 0.2, y, rx * 0.85, ry * 0.85, 0, 0, OW.TAU); g.fill();
  }
  function drawProp(pr, x, y, p) {
    const t = performance.now() / 1000;
    if (pr.t !== 'secret' && pr.t !== 'spring') shadow(x, y + (pr.t === 'chest' ? 5 : 6), 8, 3, 0.4);
    if (pr.t === 'anvil') {
      g.fillStyle = '#15121a'; g.fillRect(x - 7, y - 1, 14, 7); g.fillStyle = '#3a3a46'; g.fillRect(x - 6, y - 3, 12, 3); g.fillStyle = '#5a5a6a'; g.fillRect(x - 8, y - 6, 16, 3); g.fillRect(x - 10, y - 5, 3, 2); g.fillStyle = '#8a8a9a'; g.fillRect(x - 8, y - 6, 16, 1); g.fillStyle = '#ff9a40'; g.globalAlpha = 0.35 + 0.3 * Math.sin(t * 3); g.fillRect(x - 3, y - 7, 6, 1); g.globalAlpha = 1;
    } else if (pr.t === 'chest') {
      const c = ['#7a5230', '#8a909c', '#d8b030'][pr.tier], d = pr.used ? Math.max(0.05, Math.min(0.5, (4 - (pr.openT || 0)) * 0.5)) : 1; g.globalAlpha = d;
      g.fillStyle = '#1a1210'; g.fillRect(x - 6, y - 5, 12, 10); g.fillStyle = c; g.fillRect(x - 5, y - 4, 10, 8); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 5, y, 10, 1); g.fillStyle = '#e8d070'; g.fillRect(x - 1, y - 1, 2, 3);
      if (pr.used) { g.fillStyle = '#000'; g.fillRect(x - 5, y - 4, 10, 2); } g.globalAlpha = 1;
    } else if (pr.t === 'shrine') {
      g.fillStyle = '#4a4650'; g.fillRect(x - 4, y - 2, 8, 8); g.fillRect(x - 2, y - 8, 4, 8); g.fillStyle = pr.sh.col; g.globalAlpha = pr.used ? 0.2 : 0.7 + 0.3 * Math.sin(t * 4); g.fillRect(x - 2, y - 12, 4, 4); g.globalAlpha = 1;
    } else if (pr.t === 'altar') {
      g.fillStyle = '#2a2236'; g.fillRect(x - 6, y - 4, 12, 10); g.fillStyle = '#403458'; g.fillRect(x - 5, y - 6, 10, 3); g.fillStyle = '#d080ff'; g.globalAlpha = pr.used ? 0.2 : 0.6 + 0.4 * Math.sin(t * 3); g.fillRect(x - 1, y - 3, 2, 6); g.fillRect(x - 3, y - 1, 6, 2); g.globalAlpha = 1;
    } else if (pr.t === 'secret') {
      const d = OW.dist(pr.x, pr.y, p.x, p.y); if (d > 90 && !pr.used) return;
      g.fillStyle = '#80ffd0'; g.globalAlpha = pr.used ? 0.15 : 0.35 + 0.5 * Math.sin(t * 5 + x); g.fillRect(x - 1, y - 6 + ((t * 8) % 6), 2, 2); g.fillRect(x - 5, y, 10, 1); g.globalAlpha = 1;
      g.fillStyle = '#5a5850'; g.fillRect(x - 4, y - 1, 8, 5);
    } else if (pr.t === 'spring') {
      g.fillStyle = '#1c3a5a'; g.fillRect(x - 7, y - 3, 14, 8); g.fillStyle = pr.used ? '#2a4a60' : '#60c0ff'; g.globalAlpha = 0.6 + 0.3 * Math.sin(t * 3); g.fillRect(x - 5, y - 2, 10, 5); g.globalAlpha = 1;
    }
  }
  // decorations: graves, corpses, lanterns, torches, banners, camps, bones, webs, signposts
  function drawDecor(d, x, y, t) {
    const R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); }, v = d.v, fl = 0.75 + 0.25 * Math.sin(t * 9 + d.ph) + 0.1 * Math.sin(t * 23 + d.ph * 3);
    if (d.t === 'grave') {
      shadow(x, y + 3, 6, 2, 0.35); R(-6, 1, 12, 3, '#2a2418'); R(-5, 0, 10, 2, '#3a3224'); if (v === 0) { R(-1, -9, 2, 11, '#6a645a'); R(-4, -6, 8, 2, '#6a645a'); R(-1, -9, 1, 11, '#8a8478'); }
      else if (v === 1) { R(-4, -8, 8, 10, '#6e6a62'); R(-3, -9, 6, 1, '#6e6a62'); R(-4, -8, 2, 10, '#8a867c'); R(-2, -5, 4, 1, '#3a3834'); R(-1, -3, 2, 1, '#3a3834'); }
      else if (v === 2) { R(-4, -6, 8, 8, '#5e5a52'); R(-4, -6, 3, 3, '#0000'); R(0, -8, 4, 3, '#5e5a52'); R(-3, -4, 3, 1, '#3a3834'); R(2, 1, 3, 1, '#2a4a24'); }
      else { R(-2, -10, 4, 12, '#6a665e'); R(-1, -12, 2, 2, '#6a665e'); R(-2, -10, 1, 12, '#8a867c'); R(-3, 1, 6, 1, '#4a463e'); }
      if (v === 1) { R(-6, 2, 1, 2, '#3a5a2a'); R(5, 2, 1, 2, '#3a5a2a'); }
    } else if (d.t === 'corpse') {
      shadow(x, y + 2, 7, 2, 0.3); g.fillStyle = 'rgba(90,10,14,.55)'; g.beginPath(); g.ellipse(x + 1, y + 1, 9, 3.4, 0, 0, OW.TAU); g.fill();
      if (v === 0) { R(-8, -2, 10, 4, '#4a5a7a'); R(-8, -2, 10, 1, '#6a7a9a'); R(2, -2, 4, 4, '#d8b898'); R(2, -3, 4, 1, '#5a3a22'); R(-12, 0, 5, 1, '#c8d0d8'); R(-13, -1, 2, 3, '#7a5230'); R(-6, 2, 3, 1, '#2a1c14'); }
      else if (v === 1) { R(-6, -2, 12, 1, '#d8d4c0'); R(-5, 0, 10, 1, '#d8d4c0'); R(-4, 2, 8, 1, '#d8d4c0'); R(-1, -3, 1, 6, '#bcb8a4'); R(7, -3, 5, 5, '#e8e4d0'); R(8, -2, 1, 1, '#14101a'); R(10, -2, 1, 1, '#14101a'); R(-9, -1, 3, 1, '#d8d4c0'); }
      else if (v === 2) { R(-7, -2, 9, 5, '#3a2a3a'); R(-7, -2, 9, 1, '#5a4a5a'); R(2, -1, 5, 3, '#6a4a3a'); R(5, -2, 1, 1, '#d8d4c0'); R(6, 0, 1, 1, '#d8d4c0'); R(-3, -6, 1, 8, '#7a5230'); R(-4, -9, 3, 3, '#c8d0d8'); }
      else { R(-6, -2, 11, 4, '#5a3a2a'); R(-6, -2, 11, 1, '#7a5a42'); R(5, -1, 4, 3, '#4a5a3a'); R(-8, 0, 2, 1, '#d8d4c0'); R(8, -3, 1, 4, '#7a5230'); R(8, -4, 3, 1, '#c8d0d8'); }
    } else if (d.t === 'bones') {
      R(-4, 0, 6, 1, '#d8d4c0'); R(-1, -2, 1, 5, '#bcb8a4'); R(3, 1, 3, 1, '#e8e4d0'); if (v === 1) { R(-6, 2, 3, 3, '#e8e4d0'); R(-5, 3, 1, 1, '#14101a'); }
    } else if (d.t === 'skullpile') {
      shadow(x, y + 4, 7, 2, 0.3); for (const [a, b] of [[-5, 1], [0, 2], [5, 1], [-2, -3], [3, -3], [0, -7]]) { R(a - 2, b - 2, 4, 4, '#e0dccb'); R(a - 1, b - 1, 1, 1, '#14101a'); R(a + 1, b - 1, 1, 1, '#14101a'); R(a - 1, b + 1, 2, 1, '#9a967f'); }
    } else if (d.t === 'lantern') {
      shadow(x, y + 2, 4, 1.5, 0.35); R(-1, -12, 2, 14, '#4a3420'); R(-1, -12, 1, 14, '#6a4c30'); R(-5, -13, 5, 1, '#4a3420'); R(-5, -13, 1, 3, '#4a3420');
      g.save(); g.translate(0, 0); g.globalAlpha = 0.28 * fl; g.fillStyle = '#ffb040'; g.beginPath(); g.arc(x - 3, y - 8, 11, 0, OW.TAU); g.fill(); g.globalAlpha = 1; g.restore();
      R(-5, -11, 5, 6, '#2a2418'); R(-4, -10, 3, 4, `rgb(255,${Math.round(170 + 60 * fl)},70)`); R(-3, -9, 1, 2, '#fff4c0'); R(-6, -12, 7, 1, '#2a2418');
    } else if (d.t === 'torch') {
      R(-1, -8, 2, 10, '#5a3a22'); g.globalAlpha = 0.3 * fl; g.fillStyle = '#ff7a20'; g.beginPath(); g.arc(x, y - 11, 10, 0, OW.TAU); g.fill(); g.globalAlpha = 1;
      R(-2, -12, 4, 4, '#ff7a20'); R(-1, -14 - Math.round(fl), 2, 4, '#ffd060'); R(0, -11, 1, 2, '#fff4c0');
    } else if (d.t === 'banner') {
      R(-1, -14, 2, 16, '#4a3420'); R(-6, -14, 12, 1, '#4a3420'); R(-5, -13, 10, 11, '#7a1c2a'); R(-5, -13, 10, 1, '#a02c3c'); R(-1, -9, 2, 4, '#d8b848'); R(-4, -2, 3, 2, '#7a1c2a'); R(1, -2, 3, 2, '#7a1c2a');
    } else if (d.t === 'camp') {
      shadow(x, y + 3, 8, 3, 0.3); for (let i = 0; i < 8; i++) { const a = i / 8 * OW.TAU; R(Math.round(Math.cos(a) * 7) - 1, Math.round(Math.sin(a) * 4) - 1, 3, 2, '#5a5850'); }
      R(-4, -1, 8, 3, '#1a1612'); R(-3, -2, 1, 4, '#3a2a1a'); R(2, -2, 1, 4, '#3a2a1a'); if (v === 0) { g.globalAlpha = 0.25 * fl; g.fillStyle = '#ff7a20'; g.beginPath(); g.arc(x, y, 12, 0, OW.TAU); g.fill(); g.globalAlpha = 1; R(-2, -4, 4, 4, '#ff7a20'); R(-1, -7 - Math.round(fl * 1.5), 2, 5, '#ffd060'); } else { R(-2, 0, 4, 1, '#6a3a1a'); R(1, -4, 1, 4, '#8a8a8a'); }
    } else if (d.t === 'web') {
      g.strokeStyle = 'rgba(230,230,240,.35)'; g.lineWidth = 0.5; g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(x, y); g.lineTo(x + Math.cos(i * 0.8) * 9, y + Math.sin(i * 0.8) * 9); } g.arc(x, y, 4, 0, 1.6); g.arc(x, y, 7, 0, 1.6); g.stroke();
    } else if (d.t === 'sign') {
      shadow(x, y + 2, 4, 1.5, 0.3); R(-1, -9, 2, 11, '#4a3420'); R(-6, -11, 11, 4, '#7a5a38'); R(-6, -11, 11, 1, '#9a7a50'); R(-4, -9, 6, 1, '#3a2814');
    }
  }
  function render() {
    const G = OW.G, p = G.player, w = G.world, t = performance.now() / 1000;
    const sh = G.shake > 0.2 ? [OW.rand(-G.shake, G.shake), OW.rand(-G.shake, G.shake)] : [0, 0];
    const cx = Math.round((G.cam.x + sh[0]) * 4) / 4, cy = Math.round((G.cam.y + sh[1]) * 4) / 4;
    if (cv.width !== VW * gfx.scale) { cv.width = VW * gfx.scale; cv.height = VH * gfx.scale; }
    g.setTransform(gfx.scale, 0, 0, gfx.scale, 0, 0); g.imageSmoothingEnabled = false;
    g.fillStyle = '#05040a'; g.fillRect(0, 0, VW, VH);
    w.draw(g, cx, cy, VW, VH);
    const vis = (x, y, m = 40) => x > cx - m && x < cx + VW + m && y > cy - m && y < cy + VH + m;
    for (const pr of w.props) if (!pr.gone && vis(pr.x, pr.y)) drawProp(pr, Math.round(pr.x - cx), Math.round(pr.y - cy), p);
    for (const d of w.decor) if (vis(d.x, d.y, 24)) drawDecor(d, Math.round(d.x - cx), Math.round(d.y - cy), t);
    OW.drawHazards(g, cx, cy);
    const FC = { fire: ['#ff5a10', '#ffc040'], poison: ['#3a9a20', '#a0f050'], ice: ['#5a9ad0', '#d8f4ff'], bolt: ['#3a6ac0', '#d0e8ff'] };
    for (const f of G.fires) { const fl = 0.5 + 0.3 * Math.sin(t * 14 + f.x), c = FC[f.type || 'fire']; g.globalAlpha = Math.min(1, f.t) * fl * (f.type === 'bolt' ? 0.6 : 1); g.fillStyle = c[0]; g.beginPath(); g.arc(f.x - cx, f.y - cy, f.r, 0, OW.TAU); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.arc(f.x - cx, f.y - cy, f.r * 0.5, 0, OW.TAU); g.fill(); if (f.type === 'bolt') { g.globalAlpha = Math.min(1, f.t); g.strokeStyle = '#d0e8ff'; g.lineWidth = 0.8; g.beginPath(); g.arc(f.x - cx, f.y - cy, f.r, 0, OW.TAU); g.stroke(); } g.globalAlpha = 1; }
    for (const d of G.drops) {
      if (!vis(d.x, d.y)) continue; const r = OW.RARITIES[d.item.rar], x = Math.round(d.x - cx), y = Math.round(d.y - cy + Math.sin(t * 4 + d.x) * 1.5);
      const col = r.anim ? `hsl(${(t * 200) % 360},100%,70%)` : r.color;
      if (d.item.rar >= 3) { g.fillStyle = col; g.globalAlpha = 0.18 + 0.1 * Math.sin(t * 3 + d.x); g.fillRect(x - 1.5, y - 22, 3, 22); g.globalAlpha = 1; }
      if (d.item.rar >= 4) { const pr = 7 + 2 * Math.sin(t * 4 + d.x); g.globalAlpha = 0.22; g.fillStyle = col; g.beginPath(); g.arc(x, y, pr, 0, OW.TAU); g.fill(); g.globalAlpha = 1; if (G.parts.length < 380 && Math.random() < 0.04 * (d.item.rar - 3)) G.parts.push({ x: d.x + OW.rand(-5, 5), y: d.y - OW.rand(0, 8), vx: 0, vy: -OW.rand(8, 18), t: 0.8, col }); }
      shadow(x, Math.round(d.y - cy) + 4, 4.5, 1.7, 0.38);
      const im = OW.iconImg(d.item), blink = d.t > d.life - 8 && Math.floor(t * 4) % 2;
      if (!blink) { if (im.complete && im.naturalWidth) { g.drawImage(im, x - 5, y - 8, 10, 10); } else { g.fillStyle = '#000'; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = col; g.fillRect(x - 2, y - 2, 5, 5); } }
    }
    // entities, y-sorted
    const ents = [];
    for (const e of G.enemies) if (!e.dead && vis(e.x, e.y, 60)) ents.push(e);
    ents.push(p); if (G.decoy) ents.push(G.decoy); ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const x = R2(e.x - cx), y = R2(e.y - cy);
      if (e === p) { drawPlayer(x, y); continue; }
      if (e === G.decoy) { g.globalAlpha = 0.55; g.save(); g.translate(0, 0); drawPlayer(x, y, true); g.restore(); g.globalAlpha = 1; continue; }
      if (e.hidden > 0) continue;
      if (e.cs === 'wind') { g.strokeStyle = 'rgba(255,70,50,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(e.cang) * 110, y + Math.sin(e.cang) * 110); g.stroke(); g.fillStyle = '#ff4030'; g.fillRect(x - 1, y - e.r - 16, 2, 6); g.fillRect(x - 1, y - e.r - 8, 2, 2); }
      const v = e.boss ? 'b' : e.elite ? 'e' : e.flash > 0 ? 'h' : '', s = OW.spr(e.sprite, v);
      shadow(x, y + e.r * 0.8 + (e.def.fly ? 5 : 0), e.r * (e.boss ? 1.15 : 0.95), e.r * 0.38, e.def.fly ? 0.22 : 0.38);
      if (e.boss && e.enraged) { g.fillStyle = 'rgba(255,30,30,' + (0.12 + 0.08 * Math.sin(t * 8)) + ')'; g.beginPath(); g.arc(x, y, e.r * 2.2, 0, OW.TAU); g.fill(); }
      else if (e.elite) { g.fillStyle = 'rgba(255,216,32,' + (0.08 + 0.05 * Math.sin(t * 5)) + ')'; g.beginPath(); g.arc(x, y, e.r * 1.6, 0, OW.TAU); g.fill(); }
      if (e.def.phase && !e.boss) g.globalAlpha = 0.7; if (e.stun > 0) g.globalAlpha = 0.6;
      const bob = e.def.fly ? Math.sin(e.t * 8) * 2 : 0, face = e.x > G.player.x ? -1 : 1, d0 = e.def;
      // ---- procedural animation: walk cycle, idle breathing, attack lunge / recoil, wind-ups ----
      if (e.ax === undefined) { e.ax = e.x; e.ay = e.y; e.wp = Math.random() * 6; e.mvA = 0; }
      const mv = Math.min(3, Math.hypot(e.x - e.ax, e.y - e.ay)); e.ax = e.x; e.ay = e.y; e.wp += mv * 0.42; e.mvA = e.mvA * 0.85 + mv * 0.15;
      const amp = Math.min(1, e.mvA * 2.5), pdx = G.player.x - e.x, pdy = G.player.y - e.y, pd = Math.hypot(pdx, pdy) || 1, ux = pdx / pd, uy = pdy / pd;
      let hop = d0.fly ? 0 : Math.abs(Math.sin(e.wp)) * 2.2 * amp, rot = d0.fly ? 0 : Math.sin(e.wp) * 0.09 * amp, sx = 1, sy = 1 + Math.sin(e.t * 3) * 0.02, ox = 0, oy = 0;
      if (d0.fly) { const fl = Math.sin(e.t * 16); sx = 1 + fl * 0.1; sy = 1 - fl * 0.07; } else { const q = Math.sin(e.wp * 2) * 0.05 * amp; sy += q; sx -= q; }
      let slash = -1, muzzle = -1;
      const cdA = e.elite ? 0.55 : 0.9, ageA = cdA - e.atkT;
      if (!d0.shoot && e.atkT !== undefined && ageA >= 0 && ageA < 0.3) { const k = ageA / 0.3, l = Math.sin(k * Math.PI); ox += ux * l * 5; oy += uy * l * 4; sy *= 1 - 0.14 * l; sx *= 1 + 0.12 * l; rot += face * l * 0.18; slash = k; }
      if (d0.shoot) { const ageS = d0.shoot.cd * (e.elite ? 0.6 : 1) - e.shootT; if (e.shootT !== undefined && ageS >= 0 && ageS < 0.28) { const k = ageS / 0.28, l = Math.sin(k * Math.PI); ox -= ux * l * 2.4; oy -= uy * l * 1.8; sx *= 1 - 0.08 * l; sy *= 1 + 0.1 * l; muzzle = k; } }
      if (e.cs === 'wind') { sy *= 0.84; sx *= 1.12; ox += (Math.random() - 0.5) * 1.2; hop = 0; }
      else if (e.cs === 'dash') { sx *= 1.18; sy *= 0.92; rot = face * 0.28; hop = 0; }
      if (e.ss > 0) { sy *= 1 + 0.16 * Math.min(1, (1 - e.ss) * 2); hop += 3 * Math.min(1, (1 - e.ss) * 2); }
      if (e.stun > 0) { rot += Math.sin(e.t * 30) * 0.08; }
      const SC = e.boss ? 1.1 : 1.25, sheetId = OW.SHEETS[e.sprite] ? e.sprite : null;
      if (sheetId) { // hand-made 8-direction sprite
        const dirI = OW.dirIndex(Math.atan2(uy, ux)), anim = slash >= 0 ? 'attack' : amp > 0.15 ? 'walk' : 'idle', im = OW.sheetImg(sheetId, dirI, anim, e.t);
        if (im) { const vv = OW.sheetVariant(im, v), W = (e.r * 3.2 + 4) * (e.boss ? 1.25 : 1) * (e.elite ? 1.1 : 1), pad = vv.width > im.naturalWidth ? (vv.width - im.naturalWidth) / 2 * (W / im.naturalWidth) : 0;
          g.save(); g.translate(x + ox, R2(y + e.r * 0.9 - hop + bob + oy)); g.rotate(rot * 0.5); g.scale(sx, sy); g.drawImage(vv, -W / 2 - pad, -W + 2 - pad, W + pad * 2, W + pad * 2); g.restore(); g.globalAlpha = 1; }
      } else {
      const sw = s.width / 4 * SC, sh2 = s.height / 4 * SC;
      g.save(); g.translate(x + ox, R2(y + sh2 / 2 - hop + bob + oy)); g.rotate(rot); g.scale(face * sx, sy); g.drawImage(s, -sw / 2, -sh2, sw, sh2); g.restore(); g.globalAlpha = 1; }
      if (slash >= 0 && slash > 0.1) { const a = Math.atan2(uy, ux); g.strokeStyle = 'rgba(255,240,220,' + (0.75 * (1 - slash)) + ')'; g.lineWidth = 1.6; g.beginPath(); g.arc(x + ux * (e.r + 2), y + uy * (e.r + 2) - 2, 7, a - 1.0 + slash * 0.8, a + 0.2 + slash * 0.8); g.stroke(); }
      if (muzzle >= 0) { g.fillStyle = 'rgba(255,230,160,' + (0.6 * (1 - muzzle)) + ')'; g.beginPath(); g.arc(x + ux * (e.r + 2), y + uy * (e.r + 2) - 2, 3.5 * (1 - muzzle * 0.5), 0, OW.TAU); g.fill(); }
      if (e.boss && e.shield > 0) { g.strokeStyle = '#88aaff'; g.globalAlpha = 0.6 + 0.3 * Math.sin(t * 6); g.lineWidth = 2; g.beginPath(); g.arc(x, y, e.r * 1.5, 0, OW.TAU); g.stroke(); g.globalAlpha = 1; }
      if (!e.boss && (e.elite || e.hp < e.maxHp)) { const bw = Math.max(12, e.r * 2); g.fillStyle = '#000'; g.fillRect(x - bw / 2 - 1, y - e.r - 9, bw + 2, 4); g.fillStyle = e.elite ? '#ffd820' : '#c02828'; g.fillRect(x - bw / 2, y - e.r - 8, bw * (e.hp / e.maxHp), 2); }
    }
    for (const s of G.eproj) { const x = s.x - cx, y = s.y - cy; g.fillStyle = s.col; g.globalAlpha = 0.35; g.beginPath(); g.arc(x, y, s.r + 2, 0, OW.TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = s.col; g.fillRect(x - s.r / 2, y - s.r / 2, s.r, s.r); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); }
    for (const s of G.pproj) {
      const x = s.x - cx, y = s.y - cy, a = Math.atan2(s.vy, s.vx), ca = Math.cos(a), sa = Math.sin(a); shadow(x, y + 7, 3, 1.3, 0.3);
      if (s.vis === 'arrow') { g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - ca * 8, y - sa * 8); g.lineTo(x, y); g.stroke(); g.fillStyle = '#e8e8f0'; g.fillRect(x - 1, y - 1, 2, 2); g.fillStyle = '#d04030'; g.fillRect(x - ca * 8 - 1, y - sa * 8 - 1, 2, 2); }
      else if (s.vis === 'bolt') { g.strokeStyle = '#6a4a2a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - ca * 11, y - sa * 11); g.lineTo(x, y); g.stroke(); g.fillStyle = '#c8d0d8'; g.beginPath(); g.moveTo(x + ca * 4, y + sa * 4); g.lineTo(x - sa * 2, y + ca * 2); g.lineTo(x + sa * 2, y - ca * 2); g.fill(); }
      else if (s.vis === 'orb') { const pr = 4.5 + Math.sin(performance.now() / 90); g.fillStyle = s.col; g.globalAlpha = 0.3; g.beginPath(); g.arc(x, y, pr + 3, 0, OW.TAU); g.fill(); g.globalAlpha = 0.9; g.beginPath(); g.arc(x, y, pr, 0, OW.TAU); g.fill(); g.fillStyle = '#fff'; g.globalAlpha = 1; g.beginPath(); g.arc(x - 1, y - 1, pr * 0.4, 0, OW.TAU); g.fill(); }
      else if (s.vis === 'holy') { g.fillStyle = s.col; g.globalAlpha = 0.35; g.beginPath(); g.arc(x, y, 5, 0, OW.TAU); g.fill(); g.globalAlpha = 1; g.fillRect(x - 1, y - 4, 2, 8); g.fillRect(x - 3, y - 1.5, 6, 2); g.fillStyle = '#fff'; g.fillRect(x - 0.5, y - 0.5, 1, 1); }
      else if (s.vis === 'spark') { g.strokeStyle = s.col; g.lineWidth = 1.6; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x - ca * 6, y - sa * 6); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(x - 1.5, y - 1.5, 3, 3); }
      else { g.fillStyle = s.col; g.globalAlpha = 0.4; g.fillRect(x - 3, y - 3, 6, 6); g.globalAlpha = 1; g.fillRect(x - 1.5, y - 1.5, 3, 3); }
    }
    for (const b of G.beams) { g.strokeStyle = b.col; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x1 - cx, b.y1 - cy); g.lineTo(b.x2 - cx, b.y2 - cy); g.stroke(); }
    for (const r of G.rings) { g.strokeStyle = r.col; g.globalAlpha = r.t / r.max; g.lineWidth = 2; g.beginPath(); g.arc(r.x - cx, r.y - cy, r.r * (1 - r.t / r.max * 0.6), 0, OW.TAU); g.stroke(); g.globalAlpha = 1; }
    for (const q of G.parts) { g.fillStyle = q.col; g.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), 2, 2); }
    for (const b of G.booms) {
      const k = 1 - b.t / b.max, r = b.r * (0.35 + 0.65 * Math.sqrt(k)), x = b.x - cx, y = b.y - cy;
      g.globalAlpha = (1 - k) * 0.55; g.fillStyle = b.col; g.beginPath(); g.arc(x, y, r, 0, OW.TAU); g.fill();
      g.globalAlpha = (1 - k) * 0.9; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.45 * (1 - k), 0, OW.TAU); g.fill();
      g.globalAlpha = 1 - k; g.strokeStyle = b.col; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, OW.TAU); g.stroke(); g.globalAlpha = 1;
    }
    lighting(cx, cy);
    g.textAlign = 'center'; g.lineJoin = 'round';
    for (const f of G.floaters) { g.font = (f.big ? 'bold 10px' : 'bold 8px') + ' monospace'; g.globalAlpha = Math.min(1, f.t * 3); g.lineWidth = 2; g.strokeStyle = '#000'; g.strokeText(f.text, f.x - cx, f.y - cy); g.fillStyle = f.col; g.fillText(f.text, f.x - cx, f.y - cy); } g.globalAlpha = 1;
    const hr = p.hp / p.S.maxHp; if (hr < 0.35) { const gr = g.createRadialGradient(VW / 2, VH / 2, 90, VW / 2, VH / 2, 280); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, `rgba(150,0,0,${(0.35 - hr) * 1.4})`); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
  }
  function drawWeapon(it, px, py, ang, glow, t) {
    const wc = OW.weaponSprite(it); g.save(); g.translate(px, py); g.rotate(ang); if (Math.cos(ang) < 0) g.scale(1, -1); g.scale(0.5, 0.5);
    if (glow) { g.shadowColor = glow; g.shadowBlur = 10 + 5 * Math.sin(t * 5); }
    g.drawImage(wc, -8, -12); g.restore();
  }
  function drawPlayer(x, y, ghost) {
    const G = OW.G, p = G.player, t = performance.now() / 1000, e = p.eq;
    // facing: aim direction while attacking / idle, walking direction otherwise
    const fa = p.faceT > 0 || !p.moving ? p.aim : Math.atan2(p.mvy || 0, p.mvx || 0), fc = Math.cos(fa), fs = Math.sin(fa);
    const dir = Math.abs(fs) > Math.abs(fc) ? (fs > 0 ? 's' : 'n') : fc >= 0 ? 'e' : 'w'; p.face = fc >= 0 ? 1 : -1;
    const frame = p.moving ? 1 + (Math.floor(t * 8) % 2) : 0, body = OW.playerBody(p, dir, frame);
    shadow(x, y + 6, 7, 2.8, 0.42);
    if (p.invuln > 0 && p.roll <= 0 && Math.floor(t * 20) % 2) g.globalAlpha = 0.5;
    if (p.rab.t > 0) { g.fillStyle = p.race === 'orc' ? 'rgba(255,60,30,.25)' : 'rgba(255,230,120,.25)'; g.beginPath(); g.arc(x, y, 11 + Math.sin(t * 10), 0, OW.TAU); g.fill(); }
    const bob = p.moving ? -Math.abs(Math.sin(t * 12)) * 0.75 : 0, top = y + 9 - 15 + bob;
    // sparkles around high tier gear
    const hi = Math.max(-1, ...['helm', 'shoulder', 'chest', 'pants', 'boots', 'amulet', 'main', 'off', 'artifact'].map((k) => (e[k] ? e[k].rar : -1)), ...e.rings.map((r) => (r ? r.rar : -1)));
    if (hi >= 4 && G.parts.length < 380 && Math.random() < 0.05 + 0.03 * (hi - 4)) { const it = [e.helm, e.chest, e.main, e.amulet, e.boots].filter((q) => q && q.rar >= 4); const src = it.length ? it[Math.floor(Math.random() * it.length)] : null; G.parts.push({ x: p.x + OW.rand(-7, 7), y: p.y + OW.rand(-12, 5), vx: OW.rand(-4, 4), vy: OW.rand(-14, -6), t: 0.7, col: src ? (OW.RARITIES[src.rar].anim ? `hsl(${(t * 200) % 360},100%,70%)` : OW.RARITIES[src.rar].color) : '#fff' }); }
    if (p.roll > 0) {
      const k = 1 - p.roll / 0.3, d = p.rollDx < 0 ? -1 : 1, w2 = 20, h2 = 16, cyy = y + 2;
      for (let i = 3; i >= 1; i--) { const kk = Math.max(0, k - i * 0.09); g.save(); g.globalAlpha = 0.16; g.translate(x - p.rollDx * i * 9, cyy - p.rollDy * i * 9); g.rotate(kk * OW.TAU * d); g.scale(0.85, 0.85); g.imageSmoothingEnabled = true; g.drawImage(body, -w2 / 2, -h2 / 2 - 1, w2, h2); g.imageSmoothingEnabled = false; g.restore(); }
      g.save(); g.globalAlpha = 0.95; g.translate(x, cyy - Math.sin(k * Math.PI) * 3); g.rotate(k * OW.TAU * d); g.scale(0.85 + 0.1 * Math.sin(k * Math.PI), 0.85); g.imageSmoothingEnabled = true; g.drawImage(body, -w2 / 2, -h2 / 2 - 1, w2, h2); g.imageSmoothingEnabled = false; g.restore();
      if (Math.random() < 0.7) OW.burst(p.x - p.rollDx * 4, p.y + 5, 1, '#8a7a60');
    } else {
      // body animation (code-driven): walk lean + squash, breathing, attack lunge, hit recoil
      const wk = p.moving ? t * 12 : 0, swA = p.swing && p.swing.t0 ? 1 - p.swing.t / p.swing.t0 : -1, lunge = swA >= 0 ? Math.sin(swA * Math.PI) : 0, hit = p.hitFlash > 0 ? Math.min(1, p.hitFlash * 6) : 0;
      const bx = Math.cos(p.aim) * (lunge * 2.2 - hit * 1.4), by = Math.sin(p.aim) * (lunge * 1.6 - hit * 1.0), br = p.moving ? 0 : Math.sin(t * 2.2) * 0.012, fl = dir === 'w' ? -1 : 1;
      g.save(); g.translate(x + bx, R2(top + by + 16)); g.rotate((p.moving ? Math.sin(wk) * 0.05 : 0) + fl * (lunge * 0.09 - hit * 0.06)); g.scale(fl * (1 + lunge * 0.06 - (p.moving ? Math.abs(Math.sin(wk)) * 0.025 : 0)), 1 - lunge * 0.07 + br + (p.moving ? Math.abs(Math.sin(wk)) * 0.025 : 0)); g.translate(0, -16);
      const pv = OW.handPivot(p.race, dir), flip = dir === 'w', loc = (a) => (flip ? Math.PI - a : a), main = e.main, off = e.off;
      const idle = main && OW.WEAPONS[main.kind].cls === 'melee' ? p.aim - 0.55 : p.aim;
      const sw = p.swing, melee = (it) => it && it.wep && OW.WEAPONS[it.kind].cls === 'melee';
      let ma = idle, oa = p.aim + 0.5; if (sw) { sw.t0 = sw.t0 || sw.t; const pr = 1 - sw.t / sw.t0; ma = sw.ang - sw.arc / 2 + pr * sw.arc; oa = sw.ang + sw.arc / 2 - pr * sw.arc; }
      const gl = (it) => (it && it.rar >= 4 ? (OW.RARITIES[it.rar].anim ? `hsl(${(t * 200) % 360},100%,70%)` : OW.RARITIES[it.rar].color) : null);
      const offX = dir === 'e' || dir === 'w' ? -2.5 : -pv.x;
      // off-hand (behind the body when facing sideways)
      const drawOff = () => { if (!off) return; if (off.wep) drawWeapon(off, offX, pv.y, loc(melee(off) && sw ? oa : p.aim + 0.4), gl(off), t); else { const o = OW.offSprite(off); g.save(); if (gl(off)) { g.shadowColor = gl(off); g.shadowBlur = 8; } g.drawImage(o, offX - 4 - (dir === 'e' || dir === 'w' ? 2 : 0), pv.y - 2, 8, 10); g.restore(); } };
      if (dir === 'e' || dir === 'w' || dir === 'n') drawOff();
      if (dir === 'n' && main) drawWeapon(main, pv.x, pv.y, loc(ma), gl(main), t);
      g.imageSmoothingEnabled = true; g.drawImage(body, -10, 0, 20, 16); g.imageSmoothingEnabled = false;
      if (dir === 's') drawOff();
      if (dir !== 'n' && main) drawWeapon(main, pv.x, pv.y, loc(ma), gl(main), t);
      g.restore();
      if (e.artifact) { const ar = OW.RARITIES[e.artifact.rar], col = ar.anim ? `hsl(${(t * 200) % 360},100%,70%)` : ar.color, ox = x - 11 + Math.cos(t * 2) * 3, oy = y - 12 + Math.sin(t * 2.6) * 3; g.fillStyle = col; g.globalAlpha = 0.3; g.beginPath(); g.arc(ox, oy, 4.5, 0, OW.TAU); g.fill(); g.globalAlpha = 1; g.fillRect(ox - 1.5, oy - 1.5, 3, 3); g.fillStyle = '#fff'; g.fillRect(ox - 1.5, oy - 1.5, 1, 1); }
    }
    if (p.hitFlash > 0) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - 5, y - 8, 10, 15); } g.globalAlpha = 1;
    if (p.swing) { const sw = p.swing; g.strokeStyle = '#fff'; g.globalAlpha = sw.t / 0.16 * 0.8; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, sw.range * 0.85, sw.ang - sw.arc / 2, sw.ang + sw.arc / 2); g.stroke(); g.lineWidth = 0.8; g.strokeStyle = '#9ac'; g.beginPath(); g.arc(x, y, sw.range * 0.65, sw.ang - sw.arc / 2, sw.ang + sw.arc / 2); g.stroke(); g.globalAlpha = 1; }
    if (p.S.frostAura || p.S.fireAura) { g.strokeStyle = p.S.fireAura ? 'rgba(255,120,40,.4)' : 'rgba(120,200,255,.4)'; g.lineWidth = 0.6; g.setLineDash([3, 3]); g.beginPath(); g.arc(x, y, 70, 0, OW.TAU); g.stroke(); g.setLineDash([]); }
    g.fillStyle = '#fff'; g.globalAlpha = 0.5; g.fillRect(x + Math.cos(p.aim) * 16 - 1, y + Math.sin(p.aim) * 16 - 1, 2, 2); g.globalAlpha = 1;
    if (!ghost && p.shield) { const k = Math.min(1, p.shield.v / Math.max(1, p.shield.max)); g.strokeStyle = p.blaze ? 'rgba(255,150,60,' + (0.35 + 0.4 * k) + ')' : 'rgba(150,170,255,' + (0.35 + 0.4 * k) + ')'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y - 1, 11 + Math.sin(t * 6) * 0.6, 0, OW.TAU); g.stroke(); g.fillStyle = p.blaze ? 'rgba(255,120,40,.12)' : 'rgba(130,150,255,.12)'; g.fill(); }
  }
  function lighting(cx, cy) {
    const G = OW.G, p = G.player, blind = G.blind > 0;
    lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, VW, VH); lg.fillStyle = blind ? 'rgba(2,1,6,.94)' : 'rgba(9,2,14,.93)'; lg.fillRect(0, 0, VW, VH);
    lg.globalCompositeOperation = 'destination-out';
    const L = (x, y, r, a) => { const gr = lg.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.5, `rgba(0,0,0,${a * 0.75})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = gr; lg.fillRect(x - r, y - r, r * 2, r * 2); };
    if (blind) L(p.x - cx, p.y - cy, 50, 1); else { L(p.x - cx, p.y - cy, 105, 1); L(p.x - cx, p.y - cy, 52, 0.5); }
    if (!blind) {
      for (const pr of G.world.props) if (!pr.used && (pr.t === 'shrine' || pr.t === 'altar') && OW.dist(pr.x, pr.y, p.x, p.y) < 320) L(pr.x - cx, pr.y - cy, 38, 0.7);
      if (G.boss) L(G.boss.x - cx, G.boss.y - cy, 90, 0.7);
      for (const e of G.enemies) if (e.elite && Math.abs(e.x - p.x) < 260 && Math.abs(e.y - p.y) < 160) L(e.x - cx, e.y - cy, 26, 0.5);
      for (const d of G.world.decor) if ((d.t === 'lantern' || d.t === 'torch' || (d.t === 'camp' && d.v === 0)) && Math.abs(d.x - p.x) < 280 && Math.abs(d.y - p.y) < 170) L(d.x - cx, d.y - cy - 8, d.t === 'camp' ? 44 : 38, 0.65);
      for (const s of G.pproj) L(s.x - cx, s.y - cy, 22, 0.6);
      for (const b of G.booms) L(b.x - cx, b.y - cy, b.r * 1.6, 0.7);
    }
    g.imageSmoothingEnabled = true; g.drawImage(light, 0, 0, VW, VH); g.imageSmoothingEnabled = false;
    if (!blind) { const px = p.x - cx, py = p.y - cy, fl = 1 + Math.sin(performance.now() / 260) * 0.04, gr = g.createRadialGradient(px, py, 0, px, py, 95 * fl); gr.addColorStop(0, 'rgba(255,196,120,.16)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(px - 130, py - 130, 260, 260); g.globalCompositeOperation = 'source-over'; }
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    adaptGfx(now - last); const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const G = OW.G;
    if (G && (G.state === 'play' || G.state === 'inv' || G.state === 'paused' || G.state === 'map' || G.state === 'dead' || G.state === 'upgrade')) {
      if (G.state === 'play') update(dt);
      if (G.state !== 'dead' || true) render();
    }
    requestAnimationFrame(frame);
  }
  UI.init(); UI.bindInv(); UI.showIntro(); requestAnimationFrame(frame);
  // debug helpers (open the console): OW.dbg.give(rarity, kind), OW.dbg.time(seconds), OW.dbg.level(n), OW.dbg.boss(i)
  OW.dbg = {
    give(r = 4, kind) { const p = OW.G.player, f = OW.freeSlot(p); const it = OW.genItem(r, OW.G.danger, kind ? { kind } : {}); if (f >= 0) p.inv[f] = it; return it; },
    time(s) { OW.G.time = s; OW.G.nextEvent = (Math.floor(s / 300) + 1) * 300; OW.G.eventIdx = Math.floor(s / 300); },
    level(n = 1) { for (let i = 0; i < n; i++) OW.addXp(OW.G.player.xpNext); },
    boss(i = 0) { OW.spawnBoss(i); },
    god() { OW.G.player.god = true; },
    upgrade() { OW.G.player.pendAbil++; },
  };
})();
