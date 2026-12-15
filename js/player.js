// Hollowfall - player: stats, combat, spells, race abilities, leveling
(function () {
  const OW = window.OW, A = OW.ATTRS;
  const FISTS = { kind: 'fists', wep: 1, hands: 1, dmg: 3, slot: 'main', stats: [], fx: [] };
  OW.WEAPONS.fists = { name: 'Fists', hands: 1, cls: 'melee', school: 'phys', dmg: 3, aps: 1.8, range: 20, arc: 1.4, sta: 2, scale: { str: 1 } };
  OW.INV_SIZE = 40;

  OW.newPlayer = (race) => {
    const R = OW.RACES[race], p = {
      race, x: 0, y: 0, vx: 0, vy: 0, aim: 0, face: 1, level: 1, xp: 0, points: 0,
      alloc: {}, perm: { attrs: {}, hpPct: 0, xpPct: 0, dmgPct: 0 }, buffs: [],
      eq: { helm: null, shoulder: null, chest: null, pants: null, boots: null, amulet: null, main: null, off: null, artifact: null, rings: [null, null, null, null] },
      inv: new Array(OW.INV_SIZE).fill(null), cd: { atk: 0, arc: 0, nova: 0, whirl: 0, heavy: 0, multi: 0, pierce: 0, frost: 0, smite: 0, obash: 0, oflurry: 0, oward: 0, oaegis: 0, ochain: 0, obless: 0 }, rab: { t: 0, cd: 0 }, hb: null,
      invuln: 0, roll: 0, rollDx: 0, rollDy: 0, stamDelay: 0, hitFlash: 0, swing: null, harvest: 0, harvestT: 0, haste: 0, windReady: 0,
      kills: 0, bossKills: 0, autoDiscard: -1, S: null, bl: { abil: [], pas: [] }, pendAbil: 1, pendPas: 0,
    };
    A.forEach((k) => (p.alloc[k] = 0));
    p.eq.main = OW.starterItem(R.start);
    OW.recalc(p);
    p.hp = p.S.maxHp; p.mana = p.S.maxMana; p.faith = p.S.maxFaith; p.stam = p.S.maxStam;
    p.xpNext = OW.xpNeed(1);
    return p;
  };
  OW.xpNeed = (l) => Math.round((12 + 8 * Math.pow(l, 1.45)) * (l > 1000 ? Math.pow(1 + (l - 1000) / 500, 1.5) : 1)); // steeper curve past level 1000
  OW.eachEq = (p, fn) => {
    for (const k of ['helm', 'shoulder', 'chest', 'pants', 'boots', 'amulet', 'main', 'off', 'artifact']) if (p.eq[k]) fn(p.eq[k]);
    p.eq.rings.forEach((r) => r && fn(r));
  };
  OW.recalc = (p) => {
    const R = OW.RACES[p.race], gear = {}, fx = {}, G = OW.G;
    let armor = 0, block = 0, msPen = 0;
    OW.eachEq(p, (it) => {
      for (const s of it.stats) gear[s.k] = (gear[s.k] || 0) + s.v;
      gear.curse = (gear.curse || 0) + (it.curse || 0);
      armor += it.armor || 0; block = Math.max(block, it.block || 0);
      if (it.atype === 'plate') msPen += OW.ARMOR_TYPES.plate.msPen;
      for (const e of it.fx) { const d = OW.effectDef(e.id); fx[d.k] = (fx[d.k] || 0) + (d.k === 'fireAura' ? Math.min(0.2, d.b * e.m) : d.b * e.m); }
    });
    const bf = {};
    for (const b of p.buffs) for (const k in b.buff) bf[k] = (bf[k] || 0) + b.buff[k];
    if (p.rab.t > 0 && p.race === 'orc') { bf.as = (bf.as || 0) + 0.3; bf.ms = (bf.ms || 0) + 0.5; }
    const Av = {};
    for (const k of A) {
      let v = R.base[k] + p.alloc[k] + (p.perm.attrs[k] || 0) + (gear[k] || 0) + (bf[k] || 0);
      v *= 1 + (fx.allPct || 0);
      if (p.hb) { if (p.hb.stats.includes(k)) v *= 1.5; if (k === 'luck') v *= 2; }
      Av[k] = v;
    }
    const lvl = G ? G.danger : 1;
    const PV = (id) => OW.pv(p, id);
    if (PV('stone_mind')) { gear.__w = Av.wis; Av.wis = 0; }
    const mindArmor = PV('stone_mind') ? gear.__w : 0;
    const elfPct = p.race === 'elf' ? 15 + Av.end : 0;
    const S = { A: Av, fx, gear, bf };
    S.curse = gear.curse || 0;
    S.maxHp = (60 + Av.tou * 8 + (gear.hp || 0)) * R.hpMul * (1 + (fx.hpPct || 0) + p.perm.hpPct);
    S.maxMana = 30 + Av.wis * 4 + (gear.mana || 0);
    S.manaRegen = (1.5 + Av.wis * 0.12) * (1 + elfPct / 100);
    S.maxFaith = 20 + Av.faith * 3 + (gear.fmax || 0);
    S.faithRegen = 0.6 + Av.faith * 0.08;
    S.maxStam = p.race === 'orc' ? 150 : 100; S.stamRegen = 14 + Av.end * 0.6;
    S.armor = (armor + Av.tou * 1.5 + mindArmor) * (1 + (fx.armorPct || 0));
    if (PV('mind_over')) { Av.wis += S.armor * 0.5; S.armor = 0; S.maxMana = 30 + Av.wis * 4 + (gear.mana || 0); S.manaRegen = (1.5 + Av.wis * 0.12) * (1 + elfPct / 100); }
    { const raw = S.armor / (S.armor + 60 + lvl * 10) + (fx.dr || 0) + (bf.dr || 0); S.drRaw = raw; S.dr = raw <= 0.6 ? raw : 0.6 + 0.3 * (1 - Math.exp(-(raw - 0.6) / 0.3)); } // soft cap: diminishing returns above 60%, approaches 90%
    let msm = 1 + Av.end * 0.004 + (gear.ms || 0) / 100 + (fx.ms || 0) + (bf.ms || 0) - msPen;
    if (msm > 1.4) msm = 1.4 + (msm - 1.4) * 0.35; // soft cap: diminishing returns above +40%
    S.move = 62 * R.speed * Math.min(2, msm);
    S.aps = 1 + Av.agi * 0.012 + (gear.as || 0) / 100 + (bf.as || 0) + (p.haste > 0 ? fx.haste || 0 : 0);
    // Orc passive: per 1% of health missing below 70% -> +0.2% lifesteal, +2% attack speed, +5% stamina regen (caps 5% / 50% / 200%)
    S.orcLs = 0;
    if (p.race === 'orc') { const miss = Math.max(0, 70 - (p.hp / Math.max(1, S.maxHp)) * 100); S.orcLs = Math.min(5, 0.2 * miss) / 100; S.aps += Math.min(50, 2 * miss) / 100; S.stamRegen *= 1 + Math.min(200, 5 * miss) / 100; S.orcMiss = miss; }
    S.dmgPct = (gear.dmg || 0) / 100 + (fx.might || 0) + (bf.dmg || 0) + p.perm.dmgPct;
    S.magicPct = (gear.mdmg || 0) / 100 + (fx.arcana || 0) + (bf.arcana || 0) + (p.race === 'elf' ? Math.max(0, elfPct - 50) * 0.005 : 0);
    S.divinePct = (gear.ddmg || 0) / 100 + (fx.arcana || 0) + (bf.arcana || 0);
    S.elfPct = elfPct;
    S.crit = 0.05 + (gear.crit || 0) / 100 + (fx.crit || 0) + (PV('keen_eye') ? (0.02 * PV('keen_eye').v * Av.agi) / 100 : 0);
    S.critMult = 1.5 + (gear.critd || 0) / 100 + (fx.critd || 0);
    if (PV('fixed_crit')) { S.crit = 0.33; S.critMult = 4.33; }
    S.cdr = Math.min(0.7, (gear.cdr || 0) / 100 + (PV('quickened') ? 0.06 * PV('quickened').v : 0)); S.status = gear.status || 0; S.area = gear.area || 0; S.lifesteal = (gear.lifesteal || 0) / 100;
    S.healMult = 1 + (PV('mending') ? 0.25 * PV('mending').v : 0);
    if (PV('glass_cannon')) { S.maxHp *= 0.5; S.dmgPct += 0.5; }
    S.xpMult = 1 + (gear.xp || 0) / 100 + (fx.xp || 0) + p.perm.xpPct;
    S.hpRegen = (gear.hpr || 0) + (fx.regen || 0) * S.maxHp + (bf.regen || 0) * S.maxHp;
    S.block = block; S.dodge = fx.dodge || 0; S.thorns = fx.thorns || 0; S.dbl = fx.dbl || 0; S.chain = fx.chain || 0;
    S.exec = fx.exec || 0; S.ls = fx.ls || 0; S.bane = fx.bane || 0; S.spec = fx.spec || 0; S.echo = fx.echo || 0; S.shock = fx.shock || 0;
    S.poison = fx.poison || 0; S.bolt = fx.bolt || 0; S.scorch = fx.scorch || 0; S.freeze = fx.freeze || 0; S.rico = fx.rico || 0; S.meteor = fx.meteor || 0; S.grav = fx.grav || 0; S.weak = fx.weak || 0; S.nth = fx.nth || 0; S.rage = fx.rage || 0; S.killheal = fx.killheal || 0; S.retri = fx.retri || 0; S.laegis = fx.laegis || 0; S.frostAura = fx.frostAura || 0; S.fireAura = fx.fireAura || 0;
    S.gc = !!PV('glass_cannon'); S.thornx2 = fx.thornx2 || 0; S.plague = fx.plague || 0; S.twice = fx.twice || 0;
    S.bleed = fx.bleed || 0; S.burn = fx.burn || 0; S.chill = fx.chill || 0; S.wind = fx.wind || 0;
    S.magnet = 1 + (fx.magnet || 0); S.explode = fx.explode || 0; S.harvestV = fx.harvest || 0; S.luck = Av.luck; S.curseItems = S.curse; { const L = S.luck; S.curseLuck = Math.max(0, Math.min(L, 1000) - 500) * 0.25 + Math.max(0, Math.min(L, 2000) - 1000) * 0.5 + Math.max(0, L - 2000) * 1; S.curse = S.curseItems + S.curseLuck; }
    const old = p.S; p.S = S;
    if (old) { p.hp = Math.min(p.hp, S.maxHp); } return S;
  };
  // ----- luck / xp -----
  // chance of 5x XP from a kill: 0.25% per Luck point up to 25%, then 0.125% per point
  OW.xpChance5 = (luck) => Math.min(1, luck <= 100 ? luck * 0.0025 : 0.25 + (luck - 100) * 0.00125);
  OW.xpRoll = (luck) => {
    return Math.random() < OW.xpChance5(luck) ? 5 : 1;
  };
  OW.addXp = (n) => {
    const p = OW.G.player; p.xp += n;
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext; p.level++; p.points += p.level % 10 === 0 ? 4 : 2; p.xpNext = OW.xpNeed(p.level);
      OW.recalc(p); OW.heal(p, p.S.maxHp * 0.25);
      OW.sfx('level'); if (p.level % 20 === 0) p.pendAbil = (p.pendAbil || 0) + 1; if (p.level === 5 || p.level % 50 === 0) p.pendPas = (p.pendPas || 0) + 1;
      OW.G.floaters.push({ x: p.x, y: p.y + 16, text: 'Level up!', col: '#ffe070', t: 1.8, big: true, vy: 3 }); OW.ring(p.x, p.y, 30, '#ffe070');
    }
  };
  // ----- damage -----
  OW.wepBase = (p, w) => {
    const d = OW.WEAPONS[w.kind] || OW.WEAPONS.fists; let m = 1;
    for (const k in d.scale) m += 0.035 * d.scale[k] * p.S.A[k];
    return w.dmg * m;
  };
  OW.schoolMult = (p, s) => 1 + p.S.dmgPct + (s === 'magic' ? p.S.magicPct : s === 'divine' ? p.S.divinePct : 0);
  OW.estDps = (p, it) => {
    const d = OW.WEAPONS[it.kind]; if (!d) return 0;
    const aps = d.aps * (d.school === 'phys' ? p.S.aps : 1);
    return OW.wepBase(p, it) * OW.schoolMult(p, d.school) * (1 + p.S.crit * (p.S.critMult - 1)) * aps;
  };
  OW.hitEnemy = (e, base, o = {}) => {
    const G = OW.G, p = G.player, S = p.S;
    if (e.dead) return;
    let d = base * OW.schoolMult(p, o.school || 'phys') * OW.rand(0.92, 1.08);
    d *= 1 + S.harvestV * p.harvest;
    { const mo = OW.pv(p, 'momentum'); if (mo && p.momT > 2) d *= 1 + 0.08 * mo.v; }
    if (S.twice && o.src === 'weapon' && !o.noProc) { if (p.lastHit && p.lastHit.e === e) d += p.lastHit.d * S.twice; }
    if (e.elite || e.boss) d *= 1 + S.bane;
    if (e.hp < e.maxHp * 0.3) d *= 1 + S.exec;
    if (S.rage && p.hp < S.maxHp * 0.5) d *= 1 + S.rage;
    let forceCrit = false;
    if (S.nth && o.src === 'weapon' && !o.noProc) { p.hitCount = (p.hitCount || 0) + 1; if (p.hitCount % 8 === 0) { d *= 4; forceCrit = true; } }
    let crit = false;
    if (forceCrit || (!o.noCrit && Math.random() < S.crit)) { crit = true; d *= S.critMult; }
    OW.dealDamage(e, d, crit);
    if (o.src === 'weapon' && !o.noProc) { p.lastHit = { e, d: d / (crit ? S.critMult : 1) }; }
    if ((o.src === 'weapon' || o.src === 'spell') && !o.noProc) {
      const st = 1 + (S.status || 0) / 100, pe = OW.pv(p, 'venom'), sc = OW.pv(p, 'scorch'), sw = OW.pv(p, 'storm_swing');
      if (pe && Math.random() < 0.12 * pe.v) e.dots.push({ t: 4, dps: (d * 0.5 * st) / 4 * 2, col: '#60d040', poison: 1 });
      if (sc && Math.random() < 0.12 * sc.v) e.dots.push({ t: 3, dps: (d * 0.6 * st) / 3 * 2, col: '#ff8020', burnDot: 1 });
      if (sw && o.src === 'weapon' && OW.WEAPONS[(p.eq.main || { kind: 'fists' }).kind].cls === 'melee' && Math.random() < 0.14 * sw.v) OW.strike(e, d * 1.2 * (1 + S.divinePct));
      if (p.imbue && o.src === 'weapon') { let n = 0, last = e; for (const t of OW.nearEnemies(e.x, e.y, 90)) { if (t === e || t.dead || n >= p.imbue.n) continue; OW.dealDamage(t, d * 0.5 * p.imbue.pm * (1 + S.magicPct), false); G.beams.push({ x1: last.x, y1: last.y, x2: t.x, y2: t.y, t: 0.15, col: '#80c0ff' }); last = t; n++; } }
    }
    if (o.src === 'weapon' && !o.noProc) {
      if (S.ls) OW.heal(p, d * S.ls);
      if (S.dbl && Math.random() < S.dbl) OW.hitEnemy(e, base, { school: o.school, src: 'weapon', noProc: true });
      if (S.bleed) e.dots.push({ t: 3, dps: (d * S.bleed * (1 + (S.status || 0) / 100)) / 3, col: '#c02020' });
      if (S.burn) e.dots.push({ t: 3, dps: (d * S.burn * (1 + (S.status || 0) / 100)) / 3, col: '#ff8020', burnDot: 1 });
      if (S.chill) e.slow = { t: 2, v: Math.min(0.7, S.chill) };
      if (o.stun && !e.boss && Math.random() < o.stun) e.stun = 0.7;
      if (S.poison && e.dots.filter((x) => x.poison).length < 8) e.dots.push({ t: 4, dps: (d * S.poison * (1 + (S.status || 0) / 100)) / 4, col: '#60d040', poison: 1 });
      if (S.weak) { e.weak = 4; e.weakV = Math.min(0.7, S.weak); }
      if (S.bolt && Math.random() < S.bolt) OW.strike(e, d * 2.5);
      if (S.scorch && Math.random() < S.scorch) G.fires.push({ x: e.x, y: e.y, r: 24, t: 3, dps: d * 1.2, acc: 0 });
      if (S.freeze && Math.random() < S.freeze) {
        OW.ring(e.x, e.y, 46, '#a0e0ff'); OW.burst(e.x, e.y, 10, '#c0f0ff');
        for (const t of OW.nearEnemies(e.x, e.y, 46)) if (!t.dead) { if (t.boss) t.slow = { t: 1.5, v: 0.5 }; else t.stun = 1.5; }
      }
      if (S.rico && Math.random() < S.rico) {
        const tg = OW.nearEnemies(e.x, e.y, 130).filter((t) => t !== e && !t.dead);
        if (tg.length) { const t = OW.pick(tg); OW.pshot(e.x, e.y, Math.atan2(t.y - e.y, t.x - e.x), 260, base * 0.7, o.school || 'phys', '#ffe080', { life: 0.7, src: 'proc' }); }
      }
      if (S.meteor && Math.random() < S.meteor) {
        const mx = e.x, my = e.y; OW.ring(mx, my, 46, '#ff8030');
        OW.later(0.6, () => { OW.boom(mx, my, 46, '#ff8030'); OW.sfx('boom'); for (const t of OW.nearEnemies(mx, my, 46)) OW.hitEnemy(t, base * 3.5, { school: o.school || 'phys', noProc: true }); });
      }
      if (S.grav && Math.random() < S.grav) {
        OW.ring(e.x, e.y, 90, '#a070ff');
        for (const t of OW.nearEnemies(e.x, e.y, 90)) if (t !== e && !t.dead && !t.boss) { const a = Math.atan2(e.y - t.y, e.x - t.x); t.x += Math.cos(a) * 28; t.y += Math.sin(a) * 28; }
      }
      if (S.chain && Math.random() < S.chain) {
        let n = 0, last = e;
        for (const t of OW.nearEnemies(e.x, e.y, 80)) { if (t === e || t.dead || n >= 3) continue; OW.dealDamage(t, d * 0.6, false); G.beams.push({ x1: last.x, y1: last.y, x2: t.x, y2: t.y, t: 0.15, col: '#a0e0ff' }); last = t; n++; }
      }
      if (S.shock && Math.random() < S.shock) {
        OW.ring(e.x, e.y, 40, '#ffe080');
        for (const t of OW.nearEnemies(e.x, e.y, 44)) if (t !== e) OW.dealDamage(t, d * 2, false);
      }
      if (S.spec && Math.random() < S.spec) for (let i = -1; i <= 1; i++) OW.pshot(e.x, e.y, p.aim + i * 0.5, 200, base * 0.5, 'phys', '#a0f0ff', { life: 0.6, src: 'proc' });
    }
  };
  OW.strike = (e, d) => {
    const G = OW.G; G.beams.push({ x1: e.x + OW.rand(-10, 10), y1: e.y - 130, x2: e.x, y2: e.y, t: 0.2, col: '#d8f0ff' });
    OW.ring(e.x, e.y, 22, '#a0d0ff'); OW.burst(e.x, e.y, 8, '#d8f0ff'); OW.sfx('crit');
    if (!e.boss) e.stun = Math.max(e.stun || 0, 0.5);
    OW.dealDamage(e, d, false);
  };
  OW.dealDamage = (e, d, crit) => {
    if (e.dead || (e.boss && e.hidden > 0)) return;
    if (e.boss && e.shield > 0) { e.shield -= d; OW.floater(e.x, e.y - 14, 'WARDED', '#88aaff'); if (e.shield <= 0) { e.shield = 0; OW.msg('Ward broken!', '#88ccff'); } return; }
    e.hp -= d; e.flash = 0.08; e.aggro = 1;
    { const P = OW.G.player, ls = (P.S.lifesteal || 0) + (P.S.orcLs || 0); if (ls > 0 && !e.noLs) OW.heal(P, d * ls); }
    OW.floater(e.x + OW.rand(-5, 5), e.y - e.r - 6, OW.fmt(d), crit ? '#ffd040' : '#ffffff', crit); OW.sfx(crit ? 'crit' : 'hit');
    if (e.hp <= 0) OW.killEnemy(e);
  };
  OW.damagePlayer = (a, src) => {
    const G = OW.G, p = G.player, S = p.S;
    if (p.invuln > 0 || p.god || G.state !== 'play') return;
    if (Math.random() < S.dodge) { OW.floater(p.x, p.y - 12, 'EVADE', '#80ffd0'); return; }
    let d = a * (1 - S.dr);
    if (S.block && Math.random() < S.block) { d *= 0.5; OW.floater(p.x, p.y - 18, 'BLOCK', '#a0b0ff'); }
    if (p.shield) { d = OW.absorb(p, d); if (d <= 0) { p.invuln = 0.1; return; } }
    p.hpDelay = 0.5; p.hp -= d; p.hitFlash = 0.15; p.invuln = 0.12; OW.sfx('hurt'); G.shake = Math.max(G.shake, Math.min(4, 1 + d / S.maxHp * 10));
    OW.floater(p.x, p.y - 10, '-' + OW.fmt(d), '#ff5050');
    if (S.thorns && src && src.hp > 0 && !src.dead) OW.dealDamage(src, d * S.thorns, false);
    { const tn = OW.pv(p, 'thornmail'); if (tn && src && src.def && !src.def.shoot && src.hp > 0 && !src.dead) { const rd = S.armor * 0.5 * tn.v * (S.thornx2 ? 2 : 1); OW.dealDamage(src, rd, false); if (S.plague) src.dots.push({ t: 4, dps: rd * 0.4, col: '#60d040', poison: 1 }); } }
    const pb = Math.max(d * 2, OW.wepBase(p, p.eq.main || p.eq.off || { kind: 'fists', dmg: 3 }) * 1.5);
    if (S.retri && Math.random() < S.retri) { OW.ring(p.x, p.y, 60, '#ffa060'); OW.burst(p.x, p.y, 10, '#ffa060'); for (const t of OW.nearEnemies(p.x, p.y, 60)) OW.dealDamage(t, pb * 2, false); }
    if (S.laegis && Math.random() < S.laegis) { let n = 0; for (const t of OW.nearEnemies(p.x, p.y, 110)) { if (n >= 3) break; if (!t.dead) { OW.strike(t, pb * 1.5); n++; } } }
    if (p.hp <= 0) {
      if (S.wind && G.time >= p.windReady) { p.hp = S.maxHp * 0.35; p.windReady = G.time + 300; p.invuln = 1.5; OW.msg('Second Wind!', '#80ffd0'); OW.ring(p.x, p.y, 60, '#80ffd0'); }
      else OW.gameOver();
    }
  };
  // ----- projectiles -----
  OW.pshot = (x, y, ang, spd, dmg, school, col, o = {}) => {
    if (OW.G.player.S.gc && !o.explode && o.src !== 'proc') o = Object.assign({ explode: { r: 26, mult: 1, falloff: 1 } }, o);
    OW.G.pproj.push(Object.assign({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, dmg, school, col, life: 1, pierce: 0, r: 3, hit: new Set(), src: 'weapon' }, o));
  };
  function explode(s, skip) {
    const ex = s.explode; if (!ex) return;
    OW.boom(s.x, s.y, ex.r, s.col); OW.sfx('boom');
    for (const t of OW.nearEnemies(s.x, s.y, ex.r)) {
      if (t === skip || t.dead || OW.dist(s.x, s.y, t.x, t.y) > ex.r + t.r) continue;
      OW.hitEnemy(t, s.dmg * ex.mult * (ex.falloff ? Math.max(0.25, 1 - OW.dist(s.x, s.y, t.x, t.y) / (ex.r + t.r)) : 1), { school: s.school, noProc: true });
      if (ex.slow && !t.dead) t.slow = { t: 1.5, v: ex.slow };
    }
  }
  OW.updatePProj = (dt) => {
    const G = OW.G, a = G.pproj;
    for (let i = a.length - 1; i >= 0; i--) {
      const s = a[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.trail && G.parts.length < 380 && Math.random() < 0.7) G.parts.push({ x: s.x, y: s.y, vx: OW.rand(-8, 8), vy: OW.rand(-8, 8), t: 0.3, col: Math.random() < 0.5 ? s.col : '#ffffff' });
      let dead = s.life <= 0 || !G.world.free(s.x, s.y, 1), hitE = null;
      if (!dead) for (const e of OW.nearEnemies(s.x, s.y, s.r + 10)) {
        if (e.dead || s.hit.has(e) || OW.dist(s.x, s.y, e.x, e.y) > e.r + s.r) continue;
        s.hit.add(e); hitE = e;
        OW.hitEnemy(e, s.dmg, { school: s.school, src: s.src === 'proc' ? 'proc' : 'weapon', noProc: s.src === 'proc' });
        if (s.explode) explode(s, e);
        if (s.rico > 0) { // ricochet: redirect to the nearest enemy not yet hit
          let best = null, bd = 130; for (const t of OW.nearEnemies(s.x, s.y, 130)) { if (t.dead || s.hit.has(t)) continue; const dd = OW.dist(s.x, s.y, t.x, t.y); if (dd < bd) { bd = dd; best = t; } }
          if (best) { const sp = Math.hypot(s.vx, s.vy), a2 = Math.atan2(best.y - s.y, best.x - s.x); s.vx = Math.cos(a2) * sp; s.vy = Math.sin(a2) * sp; s.rico--; s.life = Math.max(s.life, 0.6); OW.burst(s.x, s.y, 3, s.col); break; }
        }
        if (s.pierce-- <= 0) { dead = true; break; }
      }
      if (dead) { if (!hitE && s.explode && (s.explodeEnd || !G.world.free(s.x, s.y, 1))) explode(s, null); a.splice(i, 1); }
    }
  };
  // ----- attacks -----
  function fireWeapon(p, w, mult, ang) {
    const d = OW.WEAPONS[w.kind] || OW.WEAPONS.fists, S = p.S;
    let dmg = OW.wepBase(p, w) * mult;
    if (d.cls === 'melee') {
      const arcW = Math.min(OW.TAU, d.arc * (1 + 0.07 * (w.rar || 0)));
      if (mult >= 1 || !p.swing) OW.sfx('swing');
      if (mult >= 1 || !p.swing) p.swing = { t: 0.16, ang, arc: arcW, range: d.range, kind: w.kind };
      for (const e of OW.nearEnemies(p.x, p.y, d.range * 1.6 + 14)) {
        if (e.dead) continue;
        const dd = OW.dist(p.x, p.y, e.x, e.y);
        if (dd > d.range * (1 + (S.area || 0) / 200) + e.r) continue;
        if (dd > 12 && Math.abs(OW.angDiff(Math.atan2(e.y - p.y, e.x - p.x), ang)) > arcW / 2) continue;
        OW.hitEnemy(e, dmg, { school: 'phys', src: 'weapon', stun: d.stun });
      }
      return;
    }
    if (mult >= 1) OW.sfx('shoot');
    const res = d.school === 'divine' ? 'faith' : 'mana';
    if (d.cost) { const c = d.cost * (res === 'faith' ? S.maxFaith : S.maxMana); if (p[res] >= c) p[res] -= c; else dmg *= 0.25; }
    const col = d.school === 'magic' ? '#6aa8ff' : d.school === 'divine' ? '#fff0a0' : '#d8c8a0';
    const echo = d.school !== 'phys' && Math.random() < S.echo ? 2 : 1, n = w.shots || 1, pd = dmg * Math.pow(n, -0.6); // total damage grows ~ n^0.4
    for (let k = 0; k < echo; k++) for (let i = 0; i < n; i++) OW.pshot(p.x, p.y - 2, ang + (i - (n - 1) / 2) * 0.13 + (k ? 0.12 : 0), d.speed, pd, d.school, col, { rico: w.ricoN || 0, vis: d.vis, trail: d.school !== 'phys' ? 1 : 0, life: d.range / d.speed, pierce: (d.pierce || 0) + (w.pierceN || 0), explode: d.aoe ? { r: d.aoe, mult: 0.6 } : null, r: d.aoe ? 4 : 3, src: 'weapon', stun: d.stun });
  }
  OW.tryAttack = () => {
    const p = OW.G.player; if (p.cd.atk > 0 || p.roll > 0) return;
    const main = p.eq.main, off = p.eq.off && p.eq.off.wep ? p.eq.off : null;
    const w = main || (off ? null : FISTS);
    let aps = 1, cost = 0;
    const stc = (d) => (d.cls === 'melee' ? d.sta || 3 : d.sta || 0);
    if (w) cost += stc(OW.WEAPONS[w.kind]);
    if (off && (!main || main.hands === 1)) cost += stc(OW.WEAPONS[off.kind]) * (w ? 0.5 : 1);
    if (cost > 0) { if (p.stam < cost) { OW.hint('Out of stamina'); p.cd.atk = 0.15; return; } p.stam -= cost; } // basic attacks no longer pause stamina regen
    if (w) { const d = OW.WEAPONS[w.kind]; aps = d.aps * (d.school === 'phys' ? p.S.aps : 1); fireWeapon(p, w, 1, p.aim); }
    if (off && (!main || main.hands === 1)) { const d = OW.WEAPONS[off.kind]; if (!w) aps = d.aps * (d.school === 'phys' ? p.S.aps : 1); fireWeapon(p, off, w ? 0.5 : 1, p.aim + (w ? 0.08 : 0)); }
    p.cd.atk = 1 / aps; p.faceT = 0.7;
  };
  OW.activateRace = () => {
    const G = OW.G, p = G.player, R = OW.RACES[p.race];
    if (!R.ability) return;
    if (p.rab.cd > 0) { OW.hint(`${R.ability.name} on cooldown (${Math.ceil(p.rab.cd)}s)`); return; }
    p.rab.t = R.ability.dur; p.rab.cd = R.ability.cd;
    if (p.race === 'human') {
      OW.recalc(p);
      const top = A.filter((k) => k !== 'luck').sort((a, b) => p.S.A[b] - p.S.A[a]).slice(0, 2);
      p.hb = { stats: top };
    }
    OW.recalc(p); OW.msg(R.ability.name.toUpperCase() + '!', '#ff8040'); OW.ring(p.x, p.y, 50, '#ff8040');
  };
  // ----- per-frame -----
  OW.updatePlayer = (dt, inp) => {
    const G = OW.G, p = G.player, S = p.S, w = G.world;
    if (!w.free(p.x, p.y, 5)) { const q = w.nearestFree(p.x, p.y, 5); p.x = q.x; p.y = q.y; }
    for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
    p.invuln = Math.max(0, p.invuln - dt); p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.rab.cd > 0) p.rab.cd -= dt;
    if (p.rab.t > 0) { p.rab.t -= dt; if (p.rab.t <= 0) { p.hb = null; OW.recalc(p); } }
    for (let i = p.buffs.length - 1; i >= 0; i--) { p.buffs[i].t -= dt; if (p.buffs[i].t <= 0) { p.buffs.splice(i, 1); OW.recalc(p); } }
    if (p.haste > 0) { p.haste -= dt; if (p.haste <= 0) OW.recalc(p); }
    if (p.harvest > 0) { p.harvestT -= dt; if (p.harvestT <= 0) p.harvest = 0; }
    G.recalcT -= dt; if (G.recalcT <= 0) { G.recalcT = 0.5; OW.recalc(p); }
    // passive auras
    p.auraT = (p.auraT || 0) - dt;
    if (p.auraT <= 0) {
      p.auraT = 0.5;
      if (S.frostAura || S.fireAura) for (const t of OW.nearEnemies(p.x, p.y, 70)) {
        if (t.dead) continue;
        if (S.frostAura) t.slow = { t: 0.8, v: Math.min(0.6, S.frostAura) };
        if (S.fireAura) OW.dealDamage(t, S.maxHp * Math.min(0.2, S.fireAura) * 0.5, false);
      }
    }
    // regen
    p.hpDelay = (p.hpDelay || 0) - dt; if (p.hpDelay <= 0) OW.heal(p, (S.hpRegen + S.maxHp * 0.002) * dt); // taking damage pauses health regen for 0.5s
    p.mana = Math.min(S.maxMana, p.mana + S.manaRegen * dt);
    p.faith = Math.min(S.maxFaith, p.faith + S.faithRegen * dt);
    // movement
    let mx = (inp.d ? 1 : 0) - (inp.a ? 1 : 0), my = (inp.s ? 1 : 0) - (inp.w ? 1 : 0);
    if (inp.jl) { mx = inp.jx; my = inp.jy; } // touch joystick
    const ml = Math.hypot(mx, my); if (ml) { mx /= ml; my /= ml; }
    if (inp.space && p.roll <= 0 && p.stam >= 25 && (ml || true)) {
      p.stam -= 25; p.roll = 0.3; p.invuln = Math.max(p.invuln, 0.3); p.stamDelay = 0.6;
      p.rollDx = ml ? mx : Math.cos(p.aim); p.rollDy = ml ? my : Math.sin(p.aim);
    }
    inp.space = false;
    if (p.pull && p.pull.t > 0) { p.pull.t -= dt; const pa = Math.atan2(p.pull.y - p.y, p.pull.x - p.x); w.move(p, Math.cos(pa) * 260 * dt, Math.sin(pa) * 260 * dt, 5); }
    let sp = S.move * w.slow(p.x, p.y);
    if (p.roll > 0) { p.roll -= dt; w.move(p, p.rollDx * 190 * dt, p.rollDy * 190 * dt, 5); }
    else {
      const sprint = inp.shift && ml && p.stam > 0;
      if (sprint) { sp *= 1.5; p.stam = Math.max(0, p.stam - 18 * dt); p.stamDelay = 0.6; }
      w.move(p, mx * sp * dt, my * sp * dt, 5);
    }
    p.stamDelay -= dt; if (p.stamDelay <= 0) p.stam = Math.min(S.maxStam, p.stam + S.stamRegen * dt);
    if (ml) { p.moving = true; p.mvx = mx; p.mvy = my; } else p.moving = false;
    p.faceT = Math.max(0, (p.faceT || 0) - dt);
    p.aimD = Math.hypot(inp.mx - p.x, inp.my - p.y); p.aim = Math.atan2(inp.my - p.y, inp.mx - p.x); p.face = Math.cos(p.aim) >= 0 ? 1 : -1;
    if (p.swing) { p.swing.t -= dt; if (p.swing.t <= 0) p.swing = null; }
    if (inp.attack) OW.tryAttack();
    if (inp.arcane) OW.castBless(0);
    if (inp.nova) { OW.castBless(1); inp.nova = false; }
    if (inp.off) { OW.castBless(2); inp.off = false; }
    if (inp.v) { OW.castBless(3); inp.v = false; }
    OW.updateBless(dt);
    if (p.race === 'orc') { const k = Math.floor(Math.max(0, 70 - (p.hp / S.maxHp) * 100)); if (k !== p.orcK) { p.orcK = k; OW.recalc(p); } }
    if (inp.race) { OW.activateRace(); inp.race = false; }
  };
  // ----- equipment -----
  OW.freeSlot = (p) => p.inv.indexOf(null);
  OW.equip = (p, i) => {
    const it = p.inv[i]; if (!it) return;
    const eq = p.eq; let put = (cb) => { p.inv[i] = null; cb(); };
    const swapTo = (cur, setter) => { p.inv[i] = cur || null; setter(it); };
    if (it.slot === 'ring') {
      let r = eq.rings.indexOf(null); if (r < 0) r = 0;
      swapTo(eq.rings[r], (x) => (eq.rings[r] = x));
    } else if (it.slot === 'main') {
      if (it.hands === 1 && eq.main && eq.main.hands === 1 && !eq.off) { p.inv[i] = null; eq.off = it; }
      else {
        if (it.hands === 2 && eq.off) { const f = OW.freeSlot(p); if (f < 0 && !(p.inv[i] === it && !eq.main)) { OW.hint('Inventory full — cannot unequip off-hand'); return; } if (f >= 0) { p.inv[f] = eq.off; eq.off = null; } }
        swapTo(eq.main, (x) => (eq.main = x));
      }
    } else if (it.slot === 'off') {
      if (eq.main && eq.main.hands === 2) { OW.hint('Two-handed weapon equipped'); return; }
      swapTo(eq.off, (x) => (eq.off = x));
    } else swapTo(eq[it.slot], (x) => (eq[it.slot] = x));
    OW.recalc(p);
  };
  OW.unequip = (p, slot, ri) => {
    const f = OW.freeSlot(p); if (f < 0) { OW.hint('Inventory full'); return; }
    if (slot === 'rings') { p.inv[f] = p.eq.rings[ri]; p.eq.rings[ri] = null; } else { p.inv[f] = p.eq[slot]; p.eq[slot] = null; }
    OW.recalc(p);
  };
})();
