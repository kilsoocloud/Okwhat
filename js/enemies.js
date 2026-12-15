// Hollowfall - enemies: time-based scaling, spawning, AI, loot, elites
(function () {
  const OW = window.OW;
  // Scaling is by TIME SURVIVED only (m = minutes), never by player level
  OW.sc = {
    hp: (m) => 1 + 0.45 * m + 0.05 * m * m,
    dmg: (m) => 1 + 0.12 * m + 0.008 * m * m,
    xp: (m) => 1 + 0.4 * m + 0.04 * m * m,
  };
  OW.floater = (x, y, text, col, big) => { const G = OW.G; if (G.floaters.length < 80) G.floaters.push({ x, y, text, col, t: 0.8, big }); };
  OW.ring = (x, y, r, col) => OW.G.rings.push({ x, y, r, t: 0.35, max: 0.35, col });
  OW.boom = (x, y, r, col) => { const G = OW.G; G.booms.push({ x, y, r, t: 0.4, max: 0.4, col }); OW.burst(x, y, 14, col); G.shake = Math.max(G.shake, 1.2); };
  OW.burst = (x, y, n, col) => { const a = OW.G.parts; for (let i = 0; i < n && a.length < 400; i++) { const an = Math.random() * OW.TAU, s = OW.rand(20, 70); a.push({ x, y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, t: OW.rand(0.3, 0.6), col }); } };

  // spatial grid
  const CELL = 32; let grid = new Map();
  OW.rebuildGrid = () => {
    grid = new Map();
    for (const e of OW.G.enemies) { if (e.dead) continue; const k = Math.floor(e.x / CELL) + ',' + Math.floor(e.y / CELL); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(e); }
  };
  OW.nearEnemies = (x, y, r) => {
    const out = [], c0 = Math.floor((x - r - 12) / CELL), c1 = Math.floor((x + r + 12) / CELL), r0 = Math.floor((y - r - 12) / CELL), r1 = Math.floor((y + r + 12) / CELL);
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) { const a = grid.get(cx + ',' + cy); if (a) for (const e of a) out.push(e); }
    return out;
  };

  OW.spawnEnemy = (id, x, y, o = {}) => {
    const G = OW.G, d = OW.ENEMIES[id], m = G.time / 60;
    const el = !!o.elite, cm = 1 + (G.player.S.curse || 0) / 100;
    const e = {
      id, def: d, x, y, name: d.name, sprite: id, elite: el, boss: false,
      maxHp: d.hp * OW.sc.hp(m) * (el ? 18 : 1) * cm, dmg: d.dmg * OW.sc.dmg(m) * (el ? 2.5 : 1) * cm, spd: d.spd * (el ? 1.5 : 1) * OW.rand(0.92, 1.08),
      r: d.r * (el ? 1.6 : 1), xp: d.xp * OW.sc.xp(m) * (el ? 2 : 1), flash: 0, stun: 0, slow: null, dots: [], atkT: OW.rand(0, 0.5),
      shootT: OW.rand(0.5, d.shoot ? d.shoot.cd : 1), blinkT: OW.rand(2, 5), sumT: 5, t: Math.random() * 10, dead: false, scale: el ? 2 : 1,
    };
    e.hp = e.maxHp;
    if (!d.phase && !d.fly) { const q = G.world.nearestFree(e.x, e.y, e.r * 0.7); e.x = q.x; e.y = q.y; }
    G.enemies.push(e); return e;
  };
  function pickType(m, biome) {
    const list = [], w = [];
    for (const id in OW.ENEMIES) {
      const d = OW.ENEMIES[id]; if (d.from > m) continue;
      let wt = d.w * (biome.fav.includes(id) ? 2.5 : 1);
      if (d.from > m - 3 && d.from > 0) wt *= 1.5; // fresh tiers appear more
      list.push(id); w.push(wt);
    }
    let t = w.reduce((a, b) => a + b, 0), r = Math.random() * t;
    for (let i = 0; i < list.length; i++) if ((r -= w[i]) < 0) return list[i];
    return list[0];
  }
  function spawnPos(dMin, dMax, ghost) {
    const G = OW.G, p = G.player;
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * OW.TAU, d = OW.rand(dMin, dMax), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (x < 20 || y < 20 || x > G.world.W * 16 - 20 || y > G.world.H * 16 - 20) continue;
      if (ghost || G.world.free(x, y, 7)) return { x, y };
    }
    return null;
  }
  OW.spawnPos = spawnPos;
  OW.updateSpawns = (dt) => {
    const G = OW.G, m = G.time / 60, p = G.player;
    const cm = 1 + (p.S.curse || 0) / 100, cap = Math.min(260 * cm, (25 + 12 * m) * cm), rate = (1.2 + 0.5 * m) * (G.boss ? 0.4 : 1) * cm;
    G.spawnT += dt * rate;
    while (G.spawnT >= 1) {
      G.spawnT -= 1;
      if (G.enemies.length >= cap) continue;
      const id = pickType(m, G.world.biomeAt(p.x, p.y)), d = OW.ENEMIES[id], pos = spawnPos(270, 340, d.phase || d.fly);
      if (pos) OW.spawnEnemy(id, pos.x, pos.y);
    }
    // scheduled events: elites every 5 min (non-boss), boss every 10 min
    if (G.time >= G.nextEvent) {
      const k = G.eventIdx + 1; G.eventIdx = k; G.nextEvent = (k + 1) * 300;
      if (k % 2 === 0) OW.spawnBoss(k / 2 - 1);
      else {
        const n = 8 + Math.floor(m / 5); OW.msg('ELITES APPROACH!', '#ffd820');
        for (let i = 0; i < n; i++) {
          let id; do { id = pickType(m, G.world.biomeAt(p.x, p.y)); } while (id === 'bat');
          const pos = spawnPos(220, 300, OW.ENEMIES[id].phase); if (pos) OW.spawnEnemy(id, pos.x, pos.y, { elite: true });
        }
      }
    }
  };
  // ----- death & loot -----
  OW.addDrop = (item, x, y, life) => {
    const G = OW.G, a = Math.random() * OW.TAU, d = OW.rand(4, 20);
    if (item.rar <= G.player.autoDiscard) return; // auto-discard: matching items never spawn
    G.drops.push({ item, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, t: 0, life: life || 90 });
  };
  OW.killEnemy = (e) => {
    if (e.dead) return;
    const G = OW.G, p = G.player, S = p.S; e.dead = true; G.kills++; p.kills++;
    const roll = OW.xpRoll(S.luck);
    const xp = e.xp * S.xpMult * roll;
    OW.addXp(xp); OW.sfx('kill');
    if (S.killheal) OW.heal(p, S.maxHp * S.killheal);
    { const ss = OW.pv(p, 'soul_siphon'); if (ss) { const f = 0.03 * ss.v; p.mana = Math.min(S.maxMana, p.mana + S.maxMana * f); p.faith = Math.min(S.maxFaith, p.faith + S.maxFaith * f); p.stam = Math.min(S.maxStam, p.stam + S.maxStam * f); } }
    { const co = OW.pv(p, 'contagion'), py = OW.pv(p, 'pyre'), pd = e.dots.find((x) => x.poison), bd = e.dots.find((x) => x.burnDot || x.col === '#ff8020');
      if (co && pd) { let n = 0; for (const t of OW.nearEnemies(e.x, e.y, 70)) { if (t === e || t.dead || n >= co.lv + 1) continue; t.dots.push({ t: 4, dps: pd.dps, col: '#60d040', poison: 1 }); G.beams.push({ x1: e.x, y1: e.y, x2: t.x, y2: t.y, t: 0.15, col: '#70e040' }); n++; } }
      if (py && bd && Math.random() < 0.12 * py.v) { OW.ring(e.x, e.y, 46, '#ff8030'); OW.boom(e.x, e.y, 46, '#ff8030'); for (const t of OW.nearEnemies(e.x, e.y, 46)) if (!t.dead && t !== e) OW.dealDamage(t, Math.max(bd.dps * 4, e.maxHp * 0.15), false); } }
    OW.xpFeed && OW.xpFeed(xp, roll);
    if (roll > 1) OW.burst(e.x, e.y, 14, '#ffd040');
    const rolls = e.boss ? 40 + 15 * e.bossIdx : e.elite ? 5 : 1;
    const items = OW.lootRolls(rolls, G.danger, S.luck);
    for (const it of items) OW.addDrop(it, e.x, e.y, e.boss ? 300 : 90);
    OW.burst(e.x, e.y, e.boss ? 40 : 8, e.boss ? '#30e0ff' : e.elite ? '#ffd820' : '#a02020');
    if (S.harvestV) { p.harvest = Math.min(40, p.harvest + 1); p.harvestT = 20; }
    if (S.haste) { p.haste = 4; OW.recalc(p); }
    if (S.explode && Math.random() < S.explode) {
      OW.ring(e.x, e.y, 50, '#ff8030');
      for (const t of OW.nearEnemies(e.x, e.y, 50)) if (!t.dead && t !== e) OW.dealDamage(t, Math.min(e.maxHp * 0.3, OW.wepBase(p, p.eq.main || { kind: 'fists', dmg: 3 }) * 2), false);
    }
    if (e.def.deathBlast && G.hazards.length < 160) OW.hz({ x: e.x, y: e.y, r: e.def.deathBlast, delay: 0.7, life: 0.2, dmg: e.dmg * 1.5, col: '#a0e040' });
    if (e.boss) OW.onBossDeath(e);
  };
  // ----- enemy projectiles -----
  OW.eshot = (x, y, ang, spd, dmg, col, o = {}) => OW.G.eproj.push(Object.assign({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, dmg, col, r: 3, life: 4 }, o));
  OW.updateEProj = (dt) => {
    const G = OW.G, p = G.player, a = G.eproj;
    for (let i = a.length - 1; i >= 0; i--) {
      const s = a[i];
      if (s.homing) { const want = Math.atan2(p.y - s.y, p.x - s.x), cur = Math.atan2(s.vy, s.vx), sp = Math.hypot(s.vx, s.vy), n = cur + OW.clamp(OW.angDiff(want, cur), -s.homing * dt, s.homing * dt); s.vx = Math.cos(n) * sp; s.vy = Math.sin(n) * sp; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      s.age = (s.age || 0) + dt;
      let dead = s.life <= 0;
      if (!dead && s.age > 0.1 && !G.world.free(s.x, s.y, 1)) { dead = true; OW.burst(s.x, s.y, 3, s.col); } // walls, trees and rocks stop enemy shots
      if (!dead && OW.dist(s.x, s.y, p.x, p.y) < s.r + 5) { OW.damagePlayer(s.dmg, null); dead = true; if (s.explode) OW.ring(s.x, s.y, 14, s.col); }
      if (dead) { if (s.onEnd) s.onEnd(s); a.splice(i, 1); }
    }
  };
  // ----- AI -----
  // Flow field: BFS distance-to-player over walkable tiles, so ground enemies route around trees, walls and water
  const FR = 48, flow = { dist: null, stamp: null, cur: 0, px: -1, py: -1, q: null };
  const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function updateFlow(force) {
    const G = OW.G, w = G.world, W = w.W, H = w.H, p = G.player;
    const px = Math.floor(p.x / 16), py = Math.floor(p.y / 16);
    if (!flow.dist) { flow.dist = new Int16Array(W * H); flow.stamp = new Uint32Array(W * H); flow.q = new Int32Array(W * H); }
    if (!force && px === flow.px && py === flow.py) return;
    flow.px = px; flow.py = py; const cur = ++flow.cur, q = flow.q; let h = 0, t = 0;
    const s0 = py * W + px; flow.dist[s0] = 0; flow.stamp[s0] = cur; q[t++] = s0;
    while (h < t) {
      const i = q[h++], x = i % W, y = (i / W) | 0, d = flow.dist[i];
      if (d >= FR) continue;
      for (const [dx, dy] of N8) {
        const nx = x + dx, ny = y + dy; if (w.blocked(nx, ny)) continue;
        if (dx && dy && (w.blocked(x + dx, y) || w.blocked(x, y + dy))) continue; // no corner cutting
        const j = ny * W + nx; if (flow.stamp[j] === cur) continue;
        flow.stamp[j] = cur; flow.dist[j] = d + 1; q[t++] = j;
      }
    }
  }
  // returns a world point to walk toward, or null if the flow field does not cover this tile
  function flowTarget(e) {
    const w = OW.G.world, W = w.W, x = Math.floor(e.x / 16), y = Math.floor(e.y / 16);
    if (x < 0 || y < 0 || x >= W || y >= w.H) return null;
    const i = y * W + x; if (flow.stamp[i] !== flow.cur) return null;
    let best = flow.dist[i], bx = -1, by = -1;
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy; if (w.blocked(nx, ny)) continue;
      if (dx && dy && (w.blocked(x + dx, y) || w.blocked(x, y + dy))) continue;
      const j = ny * W + nx; if (flow.stamp[j] !== flow.cur) continue;
      if (flow.dist[j] < best) { best = flow.dist[j]; bx = nx; by = ny; }
    }
    return bx < 0 ? null : { x: bx * 16 + 8, y: by * 16 + 8 };
  }
  function step(e, dt, tx, ty, spd, chase) {
    if (chase && !(e.def.phase || e.def.fly)) {
      const pl = OW.G.player, d = Math.hypot(pl.x - e.x, pl.y - e.y);
      const wp = d > 20 ? flowTarget(e) : null;
      if (wp) { tx = wp.x; ty = wp.y; }
    }
    const w = OW.G.world, ang = Math.atan2(ty - e.y, tx - e.x);
    if (e.slow && e.slow.t > 0) spd *= 1 - e.slow.v;
    const mx = Math.cos(ang) * spd * dt, my = Math.sin(ang) * spd * dt;
    if (e.def.phase || e.def.fly) { e.x += mx; e.y += my; return; }
    const ox = e.x, oy = e.y; w.move(e, mx, my, e.r * 0.7);
    if (Math.abs(e.x - ox) + Math.abs(e.y - oy) < spd * dt * 0.3) { const s = e.side || (e.side = Math.random() < 0.5 ? 1 : -1); w.move(e, -Math.sin(ang) * s * spd * dt, Math.cos(ang) * s * spd * dt, e.r * 0.7); }
  }
  OW.updateEnemies = (dt) => {
    const G = OW.G, real = G.player, p = G.decoy && G.decoy.t > 0 ? G.decoy : real, list = G.enemies; // a mirror-image clone draws enemy attention
    OW.rebuildGrid(); G.flowT = (G.flowT || 0) - dt; updateFlow(G.flowT <= 0); if (G.flowT <= 0) G.flowT = 0.5;
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (e.dead) { list.splice(i, 1); continue; }
      e.t += dt; e.flash = Math.max(0, e.flash - dt); e.atkT -= dt; if (e.weak > 0) e.weak -= dt;
      if (e.slow) { e.slow.t -= dt; if (e.slow.t <= 0) e.slow = null; }
      for (let j = e.dots.length - 1; j >= 0; j--) { const d = e.dots[j]; d.t -= dt; e.hp -= d.dps * dt; if (d.t <= 0) e.dots.splice(j, 1); }
      if (e.hp <= 0) { OW.killEnemy(e); continue; }
      const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy);
      if (e.boss) { OW.updateBoss(e, dt, dist); continue; }
      if (dist > 720) { list.splice(i, 1); continue; }
      if (!e.def.phase && !e.def.fly && !G.world.free(e.x, e.y, e.r * 0.7)) { const q = G.world.nearestFree(e.x, e.y, e.r * 0.7); e.x = q.x; e.y = q.y; }
      if (e.stun > 0) { e.stun -= dt; continue; }
      const d = e.def;
      if (e.elite) { e.lungeT = (e.lungeT === undefined ? OW.rand(1, 3) : e.lungeT) - dt; if (e.lunge > 0) e.lunge -= dt; if (e.lungeT <= 0 && dist < 220) { e.lunge = 0.6; e.lungeT = OW.rand(3, 4.5); } }
      const eSpd = e.spd * (e.lunge > 0 ? 2.4 : 1);
      // ---- special abilities ----
      if (d.charge) {
        const c = d.charge;
        if (e.cs === 'wind') { e.cw -= dt; e.cang = Math.atan2(dy, dx); if (e.cw <= 0) { e.cs = 'dash'; e.cdur = c.dur; e.hit = false; } continue; }
        if (e.cs === 'dash') {
          const sp = c.speed * (e.elite ? 1.2 : 1), ox = e.x, oy = e.y, mx = Math.cos(e.cang) * sp * dt, my = Math.sin(e.cang) * sp * dt;
          if (d.phase || d.fly) { e.x += mx; e.y += my; } else G.world.move(e, mx, my, e.r * 0.7);
          if (!e.hit && Math.hypot(p.x - e.x, p.y - e.y) < e.r + 7 && p === real) { e.hit = true; OW.damagePlayer(e.dmg * c.mul, e); G.shake = Math.max(G.shake, 2); OW.burst(p.x, p.y, 6, '#ff5030'); }
          e.cdur -= dt;
          if (e.cdur <= 0 || Math.abs(e.x - ox) + Math.abs(e.y - oy) < sp * dt * 0.2) { e.cs = 'rest'; e.crest = c.rest; }
          continue;
        }
        if (e.cs === 'rest') { e.crest -= dt; if (e.crest <= 0) e.cs = null; continue; }
        e.chT = (e.chT === undefined ? OW.rand(1, c.cd[1]) : e.chT) - dt;
        if (e.chT <= 0 && dist < c.range && dist > c.min) { e.cs = 'wind'; e.cw = c.windup; e.cang = Math.atan2(dy, dx); e.chT = OW.rand(c.cd[0], c.cd[1]) * (e.elite ? 0.7 : 1); continue; }
      }
      if (d.stomp) {
        if (e.ss > 0) { e.ss -= dt; continue; }
        e.stT = (e.stT === undefined ? OW.rand(1, d.stomp.cd) : e.stT) - dt;
        if (e.stT <= 0 && dist < d.stomp.r + 25) { e.stT = d.stomp.cd * (e.elite ? 0.7 : 1); e.ss = d.stomp.windup; OW.hz({ x: e.x, y: e.y, r: d.stomp.r, delay: d.stomp.windup, life: 0.2, dmg: e.dmg * 1.3, col: '#ff7030' }); continue; }
      }
      if (d.ritual) { e.rtT = (e.rtT === undefined ? OW.rand(1, 3) : e.rtT) - dt; if (e.rtT <= 0 && dist < 240 && G.hazards.length < 150) { e.rtT = d.ritual.cd * (e.elite ? 0.7 : 1); OW.hz({ x: p.x, y: p.y, r: d.ritual.r, delay: d.ritual.delay, life: 0.25, dmg: e.dmg * 1.2, col: '#a040ff' }); } }
      if (d.trail) { e.trT = (e.trT || 0) - dt; if (e.trT <= 0 && G.hazards.length < 150) { e.trT = 0.3; OW.hz({ x: e.x, y: e.y, r: 14, delay: 0.1, life: 2.5, tick: 0.5, dmg: e.dmg * 0.25, col: '#ff5010' }); } }
      if (d.bomb && dist < e.r + 14) { OW.killEnemy(e); continue; }
      if (d.ai === 'melee') step(e, dt, p.x, p.y, eSpd, true);
      else if (d.ai === 'swarm') { const a = Math.atan2(dy, dx) + Math.sin(e.t * 4) * 1.1; e.x += Math.cos(a) * e.spd * dt; e.y += Math.sin(a) * e.spd * dt; }
      else if (d.ai === 'ranged' || d.ai === 'summoner') {
        if (dist > d.shoot.range * (e.elite ? 0.5 : 0.75)) step(e, dt, p.x, p.y, eSpd, true);
        else if (!e.elite && dist < d.shoot.range * 0.4) step(e, dt, e.x - dx, e.y - dy, e.spd * 0.8);
        e.shootT -= dt;
        if (e.shootT <= 0 && dist < d.shoot.range + 20) {
          e.shootT = d.shoot.cd * (e.elite ? 0.6 : 1); const a = Math.atan2(dy, dx);
          if (d.shoot.ring) for (let k = 0; k < d.shoot.ring; k++) OW.eshot(e.x, e.y, a + (k / d.shoot.ring) * OW.TAU, d.shoot.spd, e.dmg * 0.6, d.shoot.col, { life: 2.5 });
          else if (d.shoot.spread) for (let k = -1; k <= 1; k++) OW.eshot(e.x, e.y, a + k * 0.25, d.shoot.spd, e.dmg * 0.8, d.shoot.col);
          else OW.eshot(e.x, e.y, a, d.shoot.spd, e.dmg, d.shoot.col);
        }
        if (d.ai === 'summoner') { e.sumT -= dt; if (e.sumT <= 0 && G.enemies.length < 240) { e.sumT = 8; for (let k = 0; k < 2; k++) OW.spawnEnemy('skeleton', e.x + OW.rand(-14, 14), e.y + OW.rand(-14, 14)); OW.burst(e.x, e.y, 8, '#a060ff'); } }
      } else if (d.ai === 'blink') {
        step(e, dt, p.x, p.y, eSpd, true); e.blinkT -= dt;
        if (e.blinkT <= 0 && dist > 80) { e.blinkT = OW.rand(3, 5) * (e.elite ? 0.5 : 1); const a = Math.random() * OW.TAU; OW.burst(e.x, e.y, 6, '#8080c0'); e.x = p.x + Math.cos(a) * 60; e.y = p.y + Math.sin(a) * 60; OW.burst(e.x, e.y, 6, '#8080c0'); }
      }
      // separation
      for (const o of OW.nearEnemies(e.x, e.y, e.r * 2)) {
        if (o === e || o.dead || o.boss) continue;
        const ox = e.x - o.x, oy = e.y - o.y, dd = Math.hypot(ox, oy), min = (e.r + o.r) * 0.9;
        if (dd > 0 && dd < min) { const f = ((min - dd) / min) * 30 * dt; const nx = e.x + (ox / dd) * f, ny = e.y + (oy / dd) * f; if (e.def.phase || e.def.fly || G.world.free(nx, ny, e.r * 0.6)) { e.x = nx; e.y = ny; } }
      }
      if (dist < e.r + 6 && e.atkT <= 0) { e.atkT = e.elite ? 0.55 : 0.9; if (p === real) OW.damagePlayer(e.dmg * (e.weak > 0 ? 1 - e.weakV : 1), e); }
    }
  };
  OW.updateFires = (dt) => {
    const G = OW.G, a = G.fires;
    for (let i = a.length - 1; i >= 0; i--) {
      const f = a[i]; f.t -= dt; f.acc += dt;
      const ty = f.type || 'fire';
      if (ty === 'bolt') {
        if (f.acc >= 0.4) { f.acc -= 0.4; const c = OW.nearEnemies(f.x, f.y, f.r).filter((t) => !t.dead && OW.dist(f.x, f.y, t.x, t.y) < f.r + t.r);
          for (let k = 0; k < 2 && c.length; k++) { const t = c.splice(Math.floor(Math.random() * c.length), 1)[0]; G.beams.push({ x1: t.x + OW.rand(-8, 8), y1: t.y - 110, x2: t.x, y2: t.y, t: 0.15, col: '#d8f0ff' }); OW.hitEnemy(t, f.dps, { school: 'magic', src: 'spell' }); if (!t.boss) t.stun = Math.max(t.stun || 0, 0.4); OW.burst(t.x, t.y, 4, '#d8f0ff'); } }
      } else if (f.acc >= 0.25) { f.acc -= 0.25; for (const t of OW.nearEnemies(f.x, f.y, f.r)) if (!t.dead && OW.dist(f.x, f.y, t.x, t.y) < f.r + t.r) {
        if (ty === 'poison') { if (!(t.zpT > G.time)) { t.zpT = G.time + 0.9; t.dots.push({ t: 3, dps: f.dps, col: '#60d040', poison: 1 }); } }
        else if (ty === 'ice') { t.slow = { t: 0.8, v: 0.45 }; OW.dealDamage(t, f.dps * 0.25, false); }
        else OW.dealDamage(t, f.dps * 0.25, false); } }
      if (f.t <= 0) a.splice(i, 1);
    }
  };
  // ----- ground items -----
  OW.updateDrops = (dt) => {
    const G = OW.G, p = G.player, a = G.drops, rad = 24 * p.S.magnet;
    for (let i = a.length - 1; i >= 0; i--) {
      const d = a[i]; d.t += dt;
      if (d.t > d.life) { a.splice(i, 1); continue; }
      const dist = OW.dist(d.x, d.y, p.x, p.y);
      if (dist < rad * 2.2 && d.t > 0.3) { d.x += ((p.x - d.x) / dist) * 90 * dt; d.y += ((p.y - d.y) / dist) * 90 * dt; }
      if (dist < 12 && d.t > 0.3) {
        const it = d.item;
        if (it.rar <= p.autoDiscard) { a.splice(i, 1); continue; }
        const f = OW.freeSlot(p);
        if (f < 0) continue;
        p.inv[f] = it; a.splice(i, 1);
        if (it.rar >= 3) { OW.msg(`${OW.RARITIES[it.rar].name} found: ${it.name}`, OW.RARITIES[it.rar].color); OW.sfx('loot', it.rar); } else OW.sfx('pickup');
        if (OW.UI) OW.UI.invDirty = true;
      }
    }
  };
})();
