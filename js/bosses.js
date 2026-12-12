// Hollowfall - bosses: multi-ability AI, telegraphed hazards, soft + hard enrage
(function () {
  const OW = window.OW;
  const BOSSES = [
    { id: 'colossus', name: 'Ossgar, the Bone Colossus', sprite: 'colossus', dmg: 30, spd: 34, pref: 40, cd: 2.4, r: 15, berserk: 150, enrage: 'BONEFURY',
      abil: { slam: 3, spikes: 3, barrage: 2.5, summon: 1.5, ward: 1 } },
    { id: 'lich', name: 'Vael, the Lich Queen', sprite: 'lich', dmg: 28, spd: 30, pref: 150, cd: 2.2, r: 15, berserk: 150, enrage: 'DOMINION',
      abil: { soulbolts: 3, zones: 3, blink: 2, drain: 2, ghosts: 1.5, darkness: 1, ward: 1 } },
    { id: 'warden', name: 'Moloch, the Infernal Warden', sprite: 'warden', dmg: 34, spd: 42, pref: 60, cd: 2.2, r: 15, berserk: 150, enrage: 'CONFLAGRATION',
      abil: { breath: 3, charge: 3, meteors: 3, lavapools: 2, fireRing: 2, slam: 1.5 } },
    { id: 'reaper', name: 'Nyx, the Abyssal Reaper', sprite: 'reaper', dmg: 36, spd: 52, pref: 50, cd: 2.0, r: 15, berserk: 150, enrage: 'VOID COLLAPSE',
      abil: { scythe: 4, reapblink: 3, chains: 2, voidorbs: 2, darkness: 1, voidpulse: 2 } },
  ];
  OW.BOSSES = BOSSES;
  const bd = (e, m) => e.dmg * m * (e.berserk ? 2.5 : e.enraged ? 1.4 : 1);
  const later = (t, fn) => OW.G.later.push({ t, fn });
  OW.later = later;
  const hz = (o) => { const h = Object.assign({ kind: 'circle', t: 0, delay: 1, life: 0.2, tick: 0, acc: 0, hit: false, col: '#ff3030', dmg: 0 }, o); OW.G.hazards.push(h); return h; };
  OW.hz = hz;
  const P = () => OW.G.player;
  const aimAt = (e) => Math.atan2(P().y - e.y, P().x - e.x);
  const around = (r) => { const p = P(), a = Math.random() * OW.TAU, d = Math.random() * r; return { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }; };
  const add = (id, n, e) => { for (let i = 0; i < n && OW.G.enemies.length < 260; i++) { const a = Math.random() * OW.TAU; OW.spawnEnemy(id, e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40); } };

  // ---------------- abilities ----------------
  const A = {
    slam(e) {
      e.lock = 1.3; OW.msg2(e, 'Ground Slam');
      hz({ x: e.x, y: e.y, r: 75, delay: 1.0, life: 0.2, dmg: bd(e, 1.3), col: '#ff5030' });
      const waves = e.enraged ? 2 : 1;
      for (let i = 0; i < waves; i++) later(1.0 + i * 0.5, () => hz({ kind: 'ring', x: e.x, y: e.y, r: 75, maxR: 260, rs: 130, delay: 0, dmg: bd(e, 0.8), col: '#ffa050' }));
    },
    spikes(e) {
      e.lock = 1.2; OW.msg2(e, 'Bone Spikes');
      const n = e.enraged ? 9 : 6;
      for (let i = 0; i < n; i++) { const c = i === 0 ? { x: P().x, y: P().y } : around(90); hz(Object.assign({ r: 22, delay: 0.9 + i * 0.12, life: e.enraged ? 3 : 0.25, tick: e.enraged ? 0.5 : 0, dmg: bd(e, e.enraged ? 0.3 : 1.0), col: '#e8e0c0' }, c)); }
    },
    barrage(e) {
      e.lock = 1.4; OW.msg2(e, 'Skull Barrage');
      const waves = e.enraged ? 3 : 2, n = e.enraged ? 18 : 14;
      for (let w = 0; w < waves; w++) later(0.6 + w * 0.6, () => { const off = Math.random() * OW.TAU; for (let i = 0; i < n; i++) OW.eshot(e.x, e.y, off + (i / n) * OW.TAU, 95, bd(e, 0.6), '#e8e0c0', { life: 3.5 }); });
    },
    summon(e) { e.lock = 1.2; OW.msg2(e, 'Raise Dead'); OW.burst(e.x, e.y, 20, '#e8e0c0'); later(0.8, () => { add('skeleton', e.enraged ? 6 : 4, e); add('archer', e.enraged ? 3 : 2, e); }); },
    ward(e) {
      if (e.shield > 0) return A.slam(e);
      e.lock = 1.5; e.shield = e.maxHp * 0.1; e.shieldMax = e.shield; OW.msg2(e, e.id === 'lich' ? 'Soul Ward' : 'Bone Ward'); OW.msg('Break the ward!', '#88aaff');
      add(e.id === 'lich' ? 'ghost' : 'skeleton', 4, e);
    },
    soulbolts(e) {
      e.lock = 1.1; OW.msg2(e, 'Soul Bolts'); const n = e.enraged ? 9 : 5, a = aimAt(e);
      for (let i = 0; i < n; i++) later(0.5 + i * 0.12, () => OW.eshot(e.x, e.y, a + (i - (n - 1) / 2) * 0.3, 80, bd(e, 0.7), '#b060ff', { homing: 1.3, life: 5, r: 4 }));
    },
    zones(e) {
      e.lock = 1.0; OW.msg2(e, 'Death Zones');
      const n = e.enraged ? 9 : 5;
      for (let i = 0; i < n; i++) hz(Object.assign({ r: 28, delay: 0.8, life: 8, tick: 0.5, dmg: bd(e, 0.25), col: '#a040ff' }, around(120)));
    },
    blink(e) {
      e.lock = 1.4; OW.msg2(e, 'Phase Shift'); const p = P(), a = Math.random() * OW.TAU, dest = { x: p.x + Math.cos(a) * 90, y: p.y + Math.sin(a) * 90 };
      e.hidden = 0.9; OW.burst(e.x, e.y, 14, '#b060ff'); hz({ x: dest.x, y: dest.y, r: 60, delay: 0.9, life: 0.2, dmg: bd(e, 1.2), col: '#b060ff' });
      later(0.9, () => { e.x = dest.x; e.y = dest.y; OW.burst(e.x, e.y, 14, '#b060ff'); });
    },
    drain(e) {
      e.lock = 4; OW.msg2(e, 'Life Drain');
      hz({ kind: 'beam', owner: e, follow: true, x: e.x, y: e.y, ang: aimAt(e), len: 260, w: 14, delay: 0.9, life: 3, tick: 0.25, dmg: bd(e, 0.3), turn: 0.7, heal: 0.4, col: '#c040ff' });
    },
    ghosts(e) { e.lock = 1.2; OW.msg2(e, 'Summon Spirits'); later(0.7, () => add('ghost', e.enraged ? 7 : 4, e)); },
    darkness(e) { e.lock = 1.0; OW.msg2(e, 'Darkness'); OW.G.blind = 6; OW.msg('Darkness falls — your sight is limited!', '#8070c0'); },
    breath(e) {
      e.lock = 2.8; OW.msg2(e, 'Infernal Breath'); const a = aimAt(e), s = Math.random() < 0.5 ? 1 : -1;
      hz({ kind: 'cone', owner: e, follow: true, x: e.x, y: e.y, ang: a - s * 0.5, arc: 1.0, len: 170, sweep: s * 0.55, delay: 0.9, life: 1.8, tick: 0.2, dmg: bd(e, 0.3), col: '#ff6a20' });
      if (e.enraged) hz({ kind: 'cone', owner: e, follow: true, x: e.x, y: e.y, ang: a - s * 0.5 + Math.PI, arc: 1.0, len: 170, sweep: s * 0.55, delay: 0.9, life: 1.8, tick: 0.2, dmg: bd(e, 0.3), col: '#ff6a20' });
    },
    charge(e) {
      e.lock = 1.2; OW.msg2(e, 'Infernal Charge'); const a = aimAt(e), n = e.enraged ? 2 : 1;
      for (let k = 0; k < n; k++) later(k * 1.2, () => {
        const ang = aimAt(e);
        hz({ kind: 'beam', x: e.x, y: e.y, ang, len: 380, w: 30, delay: 0.9, life: 0.15, dmg: bd(e, 1.3), col: '#ff4020' });
        later(0.9, () => { e.dash = { ang, t: 0.55, lava: 0 }; });
      });
      if (n > 1) e.lock = 2.6;
    },
    meteors(e) {
      e.lock = 2.2; OW.msg2(e, 'Meteor Rain'); const n = e.enraged ? 18 : 11;
      for (let i = 0; i < n; i++) { const c = i < 3 ? { x: P().x + OW.rand(-20, 20), y: P().y + OW.rand(-20, 20) } : around(130); hz(Object.assign({ r: 34, delay: 0.9 + i * 0.2, life: 0.2, dmg: bd(e, 1.2), col: '#ff8020' }, c)); }
    },
    lavapools(e) { e.lock = 1.0; OW.msg2(e, 'Magma Pools'); for (let i = 0; i < (e.enraged ? 8 : 5); i++) hz(Object.assign({ r: 30, delay: 0.8, life: 7, tick: 0.5, dmg: bd(e, 0.25), col: '#ff5010' }, around(110))); },
    fireRing(e) {
      e.lock = 2.0; OW.msg2(e, 'Hellfire Spiral'); const waves = e.enraged ? 5 : 3;
      for (let w = 0; w < waves; w++) later(0.5 + w * 0.35, () => { for (let i = 0; i < 12; i++) OW.eshot(e.x, e.y, w * 0.26 + (i / 12) * OW.TAU, 100, bd(e, 0.55), '#ff7a30', { life: 3 }); });
    },
    scythe(e) { e.lock = 0.95; OW.msg2(e, 'Reap'); hz({ kind: 'cone', owner: e, follow: true, x: e.x, y: e.y, ang: aimAt(e), arc: 2.2, len: 100, delay: 0.55, life: 0.2, dmg: bd(e, 1.4), col: '#a060ff' }); },
    reapblink(e) {
      e.lock = 1.6; OW.msg2(e, 'Shadow Step'); const p = P(), a = p.aim + Math.PI, dest = { x: p.x + Math.cos(a) * 55, y: p.y + Math.sin(a) * 55 };
      e.hidden = 0.7; OW.burst(e.x, e.y, 14, '#6040a0');
      later(0.7, () => { e.x = dest.x; e.y = dest.y; OW.burst(e.x, e.y, 14, '#6040a0'); hz({ kind: 'cone', owner: e, follow: true, x: e.x, y: e.y, ang: aimAt(e), arc: 2.2, len: 100, delay: 0.5, life: 0.2, dmg: bd(e, 1.4), col: '#a060ff' }); });
    },
    chains(e) {
      e.lock = 1.4; OW.msg2(e, 'Soul Chains'); const p = P();
      hz({ kind: 'beam', owner: e, follow: true, x: e.x, y: e.y, ang: aimAt(e), len: Math.min(300, OW.dist(e.x, e.y, p.x, p.y) + 40), w: 8, delay: 0.8, life: 0.4, dmg: bd(e, 0.4), col: '#9060d0', pull: e });
    },
    voidorbs(e) {
      e.lock = 1.5; OW.msg2(e, 'Void Orbs'); const a = aimAt(e), n = e.enraged ? 5 : 3;
      for (let i = 0; i < n; i++) later(0.4 + i * 0.2, () => OW.eshot(e.x, e.y, a + (i - (n - 1) / 2) * 0.5, 50, bd(e, 0.8), '#7040c0', { r: 8, life: 2.2, onEnd: (s) => { OW.ring(s.x, s.y, 20, '#7040c0'); for (let k = 0; k < 10; k++) OW.eshot(s.x, s.y, (k / 10) * OW.TAU, 90, bd(e, 0.5), '#9060e0', { life: 2.5 }); } }));
    },
    voidpulse(e) { e.lock = 1.8; OW.msg2(e, 'Void Pulse'); for (let i = 0; i < 3; i++) later(0.6 + i * 0.7, () => hz({ kind: 'ring', x: e.x, y: e.y, r: 20, maxR: 300, rs: 120, delay: 0, dmg: bd(e, 0.9), col: '#8050d0' })); },
  };
  OW.msg2 = (e, text) => { e.cast = text; e.castT = 1.2; };

  // ---------------- spawn / update ----------------
  OW.spawnBoss = (idx) => {
    const G = OW.G, m = G.time / 60, d = BOSSES[idx % BOSSES.length], loop = Math.floor(idx / BOSSES.length);
    const abil = Object.assign({}, d.abil);
    if (loop > 0) { const nx = BOSSES[(idx + 1) % BOSSES.length].abil; Object.keys(nx).slice(0, 2 + loop).forEach((k) => (abil[k] = abil[k] || nx[k])); }
    const p = G.player, a = Math.random() * OW.TAU;
    const e = {
      id: d.id, def: { ai: 'boss', phase: 1 }, boss: true, bossIdx: idx, name: (loop ? 'Ascended ' : '') + d.name, sprite: d.sprite, bd: d,
      x: p.x + Math.cos(a) * 200, y: p.y + Math.sin(a) * 200, r: d.r, scale: 1, elite: false,
      maxHp: 900 * OW.sc.hp(m) * (1 + loop * 0.5) * (1 + (G.player.S.curse || 0) / 100), dmg: d.dmg * OW.sc.dmg(m) * (1 + loop * 0.3) * (1 + (G.player.S.curse || 0) / 100), spd: d.spd * 1.45,
      xp: 300 * OW.sc.xp(m), flash: 0, stun: 0, slow: null, dots: [], atkT: 1, t: 0, dead: false, fight: 0, cdT: 1.5, lock: 0, shield: 0, enraged: false, berserk: false, abil, hidden: 0, dash: null,
    };
    e.hp = e.maxHp; G.enemies.push(e); G.boss = e; G.hazards.length = 0;
    OW.msg(`⚠ ${e.name} approaches!`, '#30e0ff'); G.shake = 4; OW.sfx('boss');
  };
  function enrage(e) {
    OW.sfx('enrage'); e.enraged = true; e.spd *= 1.35; OW.msg(`${e.bd.enrage}! ${e.name} is enraged!`, '#ff4040'); OW.burst(e.x, e.y, 40, '#ff3030'); OW.ring(e.x, e.y, 80, '#ff3030'); OW.G.shake = 6;
    e.cdT = 0.5; e.lock = 0;
  }
  OW.updateBoss = (e, dt, dist) => {
    const G = OW.G, p = G.player;
    e.fight += dt; e.t += dt; e.flash = Math.max(0, e.flash - dt); e.atkT -= dt; e.castT = Math.max(0, (e.castT || 0) - dt);
    if (e.slow) { e.slow.t -= dt; if (e.slow.t <= 0) e.slow = null; }
    if (!e.enraged && e.hp < e.maxHp * 0.3) enrage(e);
    if (!e.berserk && e.fight >= e.bd.berserk) { e.berserk = true; e.spd *= 1.3; OW.msg('BERSERK! The boss is out of patience — damage greatly increased!', '#ff2020'); G.shake = 8; OW.ring(e.x, e.y, 100, '#ff2020'); }
    if (e.hidden > 0) { e.hidden -= dt; return; }
    let spd = e.spd * (e.slow ? 1 - e.slow.v * 0.5 : 1);
    if (e.dash) {
      e.dash.t -= dt; e.x += Math.cos(e.dash.ang) * 560 * dt; e.y += Math.sin(e.dash.ang) * 560 * dt; e.dash.lava -= dt;
      if (e.dash.lava <= 0) { e.dash.lava = 0.08; hz({ x: e.x, y: e.y, r: 16, delay: 0.1, life: 4, tick: 0.5, dmg: bd(e, 0.2), col: '#ff5010' }); }
      if (e.dash.t <= 0) e.dash = null; return;
    }
    if (e.lock > 0) e.lock -= dt;
    else {
      if (dist > e.bd.pref) { const a = Math.atan2(p.y - e.y, p.x - e.x); e.x += Math.cos(a) * spd * dt; e.y += Math.sin(a) * spd * dt; }
      e.cdT -= dt;
      if (e.cdT <= 0) {
        const keys = Object.keys(e.abil), w = keys.map((k) => e.abil[k] * (k === 'ward' && (e.shield > 0 || e.enraged) ? 0 : 1)); let t = w.reduce((a, b) => a + b, 0), r = Math.random() * t, pick = keys[0];
        for (let i = 0; i < keys.length; i++) if ((r -= w[i]) < 0) { pick = keys[i]; break; }
        A[pick](e);
        e.cdT = e.bd.cd * 0.7 * (e.enraged ? 0.65 : 1) * (e.berserk ? 0.75 : 1) + e.lock * 0.8;
      }
    }
    if (e.enraged && e.id === 'warden') { e.rageT = (e.rageT || 0) - dt; if (e.rageT <= 0) { e.rageT = 2.5; hz(Object.assign({ r: 26, delay: 0.8, life: 6, tick: 0.5, dmg: bd(e, 0.2), col: '#ff5010' }, around(60))); } }
    if (e.shield > 0 && e.id === 'lich' && Math.random() < dt * 0.3) OW.burst(e.x, e.y, 2, '#88aaff');
    if (dist < e.r + 8 && e.atkT <= 0) { e.atkT = 0.8; OW.damagePlayer(bd(e, 0.7), e); }
  };
  OW.onBossDeath = (e) => {
    const G = OW.G, p = G.player;
    G.boss = null; p.bossKills++; G.hazards.length = 0; G.eproj.length = 0; G.blind = 0;
    OW.msg(`${e.name} has fallen!`, '#30e0ff'); OW.sfx('bossdown'); OW.ring(e.x, e.y, 120, '#30e0ff'); G.shake = 6;
    p.hp = Math.min(p.S.maxHp, p.hp + p.S.maxHp * 0.3);
    OW.addDrop(OW.guaranteed(G.danger, p.S.luck, 2), e.x, e.y, 300);
    OW.addDrop(OW.guaranteed(G.danger, p.S.luck, 2), e.x, e.y, 300);
  };
  // ---------------- hazards ----------------
  function inside(h, p) {
    const d = OW.dist(h.x, h.y, p.x, p.y);
    if (h.kind === 'circle') return d < h.r + 4;
    if (h.kind === 'cone') return d < h.len && Math.abs(OW.angDiff(Math.atan2(p.y - h.y, p.x - h.x), h.ang)) < h.arc / 2;
    if (h.kind === 'beam') {
      const dx = Math.cos(h.ang), dy = Math.sin(h.ang), px = p.x - h.x, py = p.y - h.y, t = OW.clamp(px * dx + py * dy, 0, h.len);
      return Math.hypot(px - dx * t, py - dy * t) < h.w / 2 + 4;
    }
    return false;
  }
  OW.updateHazards = (dt) => {
    const G = OW.G, p = G.player, a = G.hazards;
    for (let i = G.later.length - 1; i >= 0; i--) { const l = G.later[i]; l.t -= dt; if (l.t <= 0) { G.later.splice(i, 1); l.fn(); } }
    for (let i = a.length - 1; i >= 0; i--) {
      const h = a[i]; h.t += dt;
      if (h.owner) { if (h.owner.dead) { a.splice(i, 1); continue; } if (h.follow) { h.x = h.owner.x; h.y = h.owner.y; } }
      if (h.kind === 'ring') {
        if (h.t < h.delay) continue;
        h.r += h.rs * dt;
        if (!h.hit && Math.abs(OW.dist(h.x, h.y, p.x, p.y) - h.r) < 7) { h.hit = true; OW.damagePlayer(h.dmg, null); }
        if (h.r >= h.maxR) a.splice(i, 1); continue;
      }
      const active = h.t >= h.delay;
      if (active) {
        if (h.sweep) h.ang += h.sweep * dt;
        if (h.turn && h.owner) h.ang += OW.clamp(OW.angDiff(Math.atan2(p.y - h.y, p.x - h.x), h.ang), -h.turn * dt, h.turn * dt);
        if (h.tick) { h.acc += dt; while (h.acc >= h.tick) { h.acc -= h.tick; if (inside(h, p)) { OW.damagePlayer(h.dmg, null); if (h.heal && h.owner) h.owner.hp = Math.min(h.owner.maxHp, h.owner.hp + h.dmg * h.heal * 4); } } }
        else if (!h.hit) {
          h.hit = true; OW.burst(h.x, h.y, 4, h.col);
          if (inside(h, p)) { if (h.dmg) OW.damagePlayer(h.dmg, null); if (h.pull) { p.pull = { x: h.pull.x, y: h.pull.y, t: 0.5 }; } }
        }
      }
      if (h.t >= h.delay + h.life) a.splice(i, 1);
    }
  };
  OW.drawHazards = (g, cx, cy) => {
    const t = performance.now() / 1000;
    for (const h of OW.G.hazards) {
      if (h.kind === 'ring') { if (h.t < h.delay) continue; g.globalAlpha = 0.85; g.strokeStyle = h.col; g.lineWidth = 3; g.beginPath(); g.arc(h.x - cx, h.y - cy, h.r, 0, OW.TAU); g.stroke(); g.globalAlpha = 0.25; g.lineWidth = 7; g.stroke(); g.globalAlpha = 1; continue; }
      const active = h.t >= h.delay, prog = active ? 1 : h.t / h.delay;
      g.save(); g.translate(h.x - cx, h.y - cy);
      const fillA = active ? 0.5 : 0.14 + 0.08 * Math.sin(t * 14);
      g.fillStyle = h.col; g.strokeStyle = h.col; g.lineWidth = 1;
      const shape = (k) => {
        g.beginPath();
        if (h.kind === 'circle') g.arc(0, 0, h.r * k, 0, OW.TAU);
        else if (h.kind === 'cone') { g.moveTo(0, 0); g.arc(0, 0, h.len * k, h.ang - h.arc / 2, h.ang + h.arc / 2); g.closePath(); }
        else if (h.kind === 'beam') { g.rotate(h.ang); g.rect(0, -h.w / 2, h.len * k, h.w); }
      };
      g.globalAlpha = fillA; shape(1); g.fill(); g.restore(); g.save(); g.translate(h.x - cx, h.y - cy);
      g.globalAlpha = 0.9; g.setLineDash(active ? [] : [3, 3]); shape(1); g.stroke(); g.restore(); g.save(); g.translate(h.x - cx, h.y - cy);
      if (!active) { g.globalAlpha = 0.35; shape(prog); g.fill(); }
      g.restore(); g.globalAlpha = 1; g.setLineDash([]);
    }
  };
})();
