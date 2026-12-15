// Hollowfall - blessings: weapon-independent abilities (max 4, level 9) and passives (unlimited, level 5), with luck-driven tiers
(function () {
  const OW = window.OW;
  OW.TIERS = [
    { name: 'Common', col: '#b8b8c0' }, { name: 'Uncommon', col: '#5ed05e' }, { name: 'Rare', col: '#4a90ff' },
    { name: 'Epic', col: '#b060ff' }, { name: 'Legendary', col: '#ff9a30' }, { name: 'Mythic', col: '#ff4a4a' },
  ];
  OW.ABIL_KEYS = ['Q', 'E', 'C', 'V'];
  OW.MAX_ABIL = 4; OW.MAX_ABIL_LV = 9; OW.MAX_PAS_LV = 5;
  // tier roll: luck makes higher tiers likelier (each tier is checked in turn)
  OW.rollTier = (luck) => {
    let t = 0; const base = [0.34, 0.22, 0.14, 0.09, 0.05];
    for (let i = 0; i < 5; i++) { if (Math.random() < Math.min(0.92, base[i] * (1 + luck / 120))) t++; else break; }
    return t;
  };
  const pct = (v) => Math.round(v * 100) + '%';
  const tmOf = (t) => 1 + 0.025 * t;                 // +2.5% per tier to a blessing's numbers
  const pmOf = (lv) => 1 + 0.22 * (lv - 1);           // ability power by level
  const area = (p) => 1 + (p.S.area || 0) / 100;
  const magicBase = (p) => 14 * (1 + 0.06 * p.S.A.wis);
  const divineBase = (p) => 18 * (1 + 0.06 * p.S.A.faith);
  const wield = (p) => p.eq.main || (p.eq.off && p.eq.off.wep ? p.eq.off : null) || { kind: 'fists', dmg: 3 };
  const wRange = (p) => { const d = OW.WEAPONS[wield(p).kind]; return d && d.cls === 'melee' ? d.range : 34; };
  const inR = (x, y, r, fn) => { for (const e of OW.nearEnemies(x, y, r + 16)) if (!e.dead && OW.dist(x, y, e.x, e.y) <= r + e.r) fn(e); };
  const status = (p) => 1 + (p.S.status || 0) / 100;
  OW.heal = (p, n) => { if (n > 0) p.hp = Math.min(p.S.maxHp, p.hp + n * (p.S.healMult || 1)); };

  // ================= ABILITIES =================
  // cost(p) in resource `res`; cd seconds (reduced by cooldown reduction); run(p, pm, lv, tier) with pm = level*tier power multiplier
  const AB = [
    { id: 'poison_splash', name: 'Poison Splash', res: 'mana', glyph: '☣', col: '#4a9a30', cdb: 7, cost: (p) => p.S.maxMana * 0.12, d: () => 'Poison every enemy in a cone in front of you',
      run(p, pm) { const R = 95 * area(p), dps = magicBase(p) * 0.6 * pm * status(p); OW.sfx('nova');
        for (let i = 0; i < 16; i++) OW.burst(p.x + Math.cos(p.aim + (Math.random() - 0.5) * 1.5) * Math.random() * R, p.y + Math.sin(p.aim + (Math.random() - 0.5) * 1.5) * Math.random() * R, 1, '#70e040');
        inR(p.x, p.y, R, (e) => { if (Math.abs(OW.angDiff(Math.atan2(e.y - p.y, e.x - p.x), p.aim)) > 0.85) return; e.dots.push({ t: 5, dps, col: '#60d040', poison: 1 }); }); } },
    { id: 'blazing_shield', name: 'Blazing Shield', res: 'mana', glyph: '☀', col: '#d06020', cdb: 16, cost: (p) => p.S.maxMana * 0.15, d: () => 'Shield yourself; enemies around you burn while it lasts',
      run(p, pm, lv, tm) { const dur = 5 + 0.3 * lv; p.shield = { v: p.S.maxHp * 0.2 * pm, max: p.S.maxHp * 0.2 * pm, t: dur }; p.blaze = { t: dur, dps: magicBase(p) * 1.1 * pm * status(p), acc: 0 }; OW.ring(p.x, p.y, 40, '#ff8030'); OW.sfx('nova'); } },
    { id: 'lightning_field', name: 'Lightning Field', res: 'mana', glyph: '⚡', col: '#4a90d0', cdb: 12, cost: (p) => p.S.maxMana * 0.18, d: () => 'A field at your cursor strikes enemies with lightning, stunning them',
      run(p, pm, lv) { const a = Math.min(220, p.aimD || 120), x = p.x + Math.cos(p.aim) * a, y = p.y + Math.sin(p.aim) * a;
        OW.G.fires.push({ x, y, r: 56 * area(p), t: 4 + 0.2 * lv, dps: magicBase(p) * 1.5 * pm, acc: 0, type: 'bolt' }); OW.ring(x, y, 56 * area(p), '#a0d0ff'); OW.sfx('nova'); } },
    { id: 'teleport', name: 'Teleport', res: 'mana', glyph: '✦', col: '#8a5ac0', cdb: 9, cost: (p) => p.S.maxMana * 0.08, d: () => 'Blink to your cursor',
      run(p) { const W = OW.G.world, a = p.aim, max = Math.min(190, p.aimD || 190); let best = 0; OW.burst(p.x, p.y, 10, '#c0a0ff');
        for (let d = 8; d <= max; d += 6) { if (W.free(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 5)) best = d; else break; }
        p.x += Math.cos(a) * best; p.y += Math.sin(a) * best; p.invuln = Math.max(p.invuln, 0.35); OW.burst(p.x, p.y, 10, '#c0a0ff'); OW.ring(p.x, p.y, 24, '#c0a0ff'); OW.sfx('nova'); p.noClone = true; } },
    { id: 'holy_wrath', name: 'Holy Wrath', res: 'faith', glyph: '✹', col: '#d8b040', cdb: 20, cost: (p) => p.S.maxFaith * 0.25, d: () => 'A wall of holy fire follows you and burns enemies it touches',
      run(p, pm, lv) { p.wrath = { t: 5 + 0.3 * lv, dmg: divineBase(p) * 0.8 * pm, acc: 0 }; OW.sfx('nova'); OW.ring(p.x, p.y, 36, '#fff0a0'); } },
    { id: 'weapon_imbue', name: 'Arcane Imbue', res: 'mana', glyph: '⚔', col: '#4a7ad0', cdb: 18, cost: (p) => p.S.maxMana * 0.12, d: () => 'Your weapon hits chain lightning to nearby enemies',
      run(p, pm, lv) { p.imbue = { t: 6 + p.S.A.wis / 20, n: 2 + Math.floor(p.S.A.wis / 40) + Math.floor(lv / 3), pm }; OW.ring(p.x, p.y, 30, '#80c0ff'); OW.sfx('arcane'); } },
    { id: 'whirlwind', name: 'Whirlwind', res: 'stam', glyph: '↻', key: 'whirl', col: '#6a7a90', cdb: 2.5, cost: () => 28, d: () => 'Spin and hit everything around you',
      run(p, pm) { const w = wield(p), r = (wRange(p) * 1.15 + 8) * area(p); p.swing = { t: 0.25, ang: p.aim, arc: OW.TAU, range: r, kind: w.kind }; OW.sfx('swing'); OW.ring(p.x, p.y, r, '#ffffff'); OW.G.shake = Math.max(OW.G.shake, 2);
        inR(p.x, p.y, r, (e) => OW.hitEnemy(e, OW.wepBase(p, w) * 1.3 * pm, { school: 'phys' })); } },
    { id: 'heavy_strike', name: 'Heavy Strike', res: 'stam', glyph: '✖', key: 'heavy', col: '#a05030', cdb: 5, cost: () => 40, d: () => 'A crushing blow that stuns',
      run(p, pm) { const w = wield(p), r = wRange(p) * 1.25 * area(p), arc = 2.2; p.swing = { t: 0.3, ang: p.aim, arc, range: r, kind: w.kind }; OW.sfx('boom'); OW.G.shake = Math.max(OW.G.shake, 4);
        inR(p.x, p.y, r, (e) => { if (OW.dist(p.x, p.y, e.x, e.y) > 12 && Math.abs(OW.angDiff(Math.atan2(e.y - p.y, e.x - p.x), p.aim)) > arc / 2) return; OW.hitEnemy(e, OW.wepBase(p, w) * 3.2 * pm, { school: 'phys', stun: 0.6 }); if (!e.boss) e.stun = Math.max(e.stun || 0, 0.6); }); } },
    { id: 'volley', name: 'Volley', res: 'stam', glyph: '➶', key: 'multi', col: '#4a7a3a', cdb: 3, cost: () => 24, d: (lv) => `Fire ${5 + lv} arrows in a fan`,
      run(p, pm, lv) { const w = wield(p), n = 5 + lv, dmg = OW.wepBase(p, w) * 0.8 * pm; OW.sfx('shoot');
        for (let i = 0; i < n; i++) OW.pshot(p.x, p.y - 2, p.aim + (i - (n - 1) / 2) * Math.min(0.2, 1.4 / n), 280, dmg, 'phys', '#d8c8a0', { vis: 'arrow', life: 0.9, pierce: 0 }); } },
    { id: 'arcane_bolt', name: 'Arcane Bolt', res: 'mana', glyph: '✺', key: 'arc', col: '#7a3aa8', cdb: 1.2, cost: (p) => p.S.maxMana * 0.1, d: (lv) => `Explosive bolts (${1 + Math.floor(lv / 3)} per cast)`,
      run(p, pm, lv) { const dmg = magicBase(p) * pm, er = Math.min(120, (34 + p.S.A.wis * 0.25) * area(p)), proj = 1 + Math.floor(lv / 3); OW.sfx('arcane');
        for (let i = 0; i < proj; i++) OW.pshot(p.x, p.y - 2, p.aim + (i - (proj - 1) / 2) * 0.22, 230, dmg, 'magic', '#7ab8ff', { life: 0.9, r: 4, src: 'spell', trail: 1, explodeEnd: true, explode: { r: er, mult: 0.75, slow: 0.3 } }); } },
    { id: 'frost_nova', name: 'Frost Nova', res: 'mana', glyph: '❄', key: 'frost', col: '#3a80c0', cdb: 6, cost: (p) => p.S.maxMana * 0.18, d: () => 'Freeze and damage enemies around you',
      run(p, pm) { const R = 70 * area(p); OW.sfx('nova'); OW.ring(p.x, p.y, R, '#9fe0ff'); for (let i = 0; i < 14; i++) OW.burst(p.x + Math.cos(i) * R * 0.6, p.y + Math.sin(i) * R * 0.6, 1, '#bfeaff');
        inR(p.x, p.y, R, (e) => { OW.hitEnemy(e, magicBase(p) * 1.5 * pm, { school: 'magic', src: 'spell' }); if (!e.dead) { e.slow = { t: 3, v: 0.6 }; if (!e.boss) e.stun = Math.max(e.stun || 0, 0.5); } }); } },
    { id: 'smite', name: 'Smite', res: 'faith', glyph: '✚', key: 'smite', col: '#c0a030', cdb: 2.5, cost: (p) => p.S.maxFaith * 0.1, d: () => 'Call down holy light at your cursor',
      run(p, pm) { const a = Math.min(240, p.aimD || 150), tx = p.x + Math.cos(p.aim) * a, ty = p.y + Math.sin(p.aim) * a, R = 32 * area(p); OW.sfx('nova'); OW.ring(tx, ty, R, '#fff0a0'); OW.boom(tx, ty, R, '#fff0a0');
        inR(tx, ty, R, (e) => OW.hitEnemy(e, divineBase(p) * 1.7 * pm, { school: 'divine', src: 'spell' })); } },
    { id: 'holy_nova', name: 'Holy Nova', res: 'faith', glyph: '✧', key: 'nova', col: '#d8b848', cdb: 6, cost: (p) => p.S.maxFaith * 0.25, d: () => 'Pulse of holy light that damages and heals you',
      run(p, pm, lv) { const R = 85 * area(p), dmg = divineBase(p) * pm; OW.sfx('nova'); OW.ring(p.x, p.y, R, '#fff0a0');
        inR(p.x, p.y, R, (e) => OW.hitEnemy(e, dmg, { school: 'divine', src: 'spell' })); OW.heal(p, p.S.maxHp * (0.04 + 0.01 * lv)); } },
    { id: 'battle_cry', name: 'Battle Cry', res: 'stam', glyph: '⚑', col: '#b04030', cdb: 20, cost: () => 20, d: () => 'Gain attack speed and damage for 8 seconds',
      run(p, pm, lv, tm) { p.buffs = p.buffs.filter((b) => b.id !== 'cry'); p.buffs.push({ id: 'cry', name: 'Battle Cry', t: 8, col: '#ff7050', buff: { as: 0.3 * tm * (1 + 0.1 * (lv - 1)), dmg: 0.15 * pm } }); OW.recalc(p); OW.ring(p.x, p.y, 50, '#ff7050'); OW.sfx('boom'); } },
    { id: 'meteor_call', name: 'Meteor', res: 'mana', glyph: '☄', col: '#d04010', cdb: 14, cost: (p) => p.S.maxMana * 0.22, d: () => 'Call a meteor down on your cursor after a short delay',
      run(p, pm) { const a = Math.min(260, p.aimD || 160), x = p.x + Math.cos(p.aim) * a, y = p.y + Math.sin(p.aim) * a, R = 60 * area(p), dmg = magicBase(p) * 4 * pm; OW.ring(x, y, R, '#ff5020'); OW.sfx('nova');
        OW.later(0.9, () => { OW.boom(x, y, R, '#ff7030'); OW.sfx('boom'); OW.G.shake = Math.max(OW.G.shake, 4); inR(x, y, R, (e) => { OW.hitEnemy(e, dmg, { school: 'magic', src: 'spell' }); if (!e.dead) e.dots.push({ t: 3, dps: dmg * 0.15 * status(p), col: '#ff8020' }); }); }); } },
  ];
  OW.BLESS_ABIL = AB;
  const abOf = (id) => AB.find((a) => a.id === id);

  // ================= PASSIVES =================
  const PA = [
    { id: 'venom', name: 'Venomous Strikes', glyph: '☠', col: '#4a9a30', d: (lv, tm) => `Attacks have a ${pct(0.12 * lv * tm)} chance to poison enemies` },
    { id: 'contagion', name: 'Contagion', glyph: '☣', col: '#6ab030', d: (lv) => `Poisoned enemies that die spread their poison to ${lv + 1} nearby enemies`, need: (p) => hasPoison(p) },
    { id: 'keen_eye', name: 'Keen Eye', glyph: '◉', col: '#d0b040', d: (lv, tm) => `+${(2 * lv * tm).toFixed(1)}% crit chance per 100 Agility` },
    { id: 'storm_swing', name: 'Stormcaller', glyph: '⚡', col: '#60a0e0', d: (lv, tm) => `Melee hits have a ${pct(0.14 * lv * tm)} chance to call lightning (scales with divine damage)` },
    { id: 'aegis_cast', name: 'Warding Casts', glyph: '⛨', col: '#8090d0', d: (lv, tm) => `Casting an ability has a ${pct(Math.min(1, 0.33 * tm))} chance to grant a shield of ${pct(0.2 * (1 + 0.15 * (lv - 1)))} max health for 5s` },
    { id: 'mending', name: 'Mending Light', glyph: '♥', col: '#d05060', d: (lv, tm) => `All healing increased by ${pct(0.25 * lv * tm)}` },
    { id: 'trail', name: 'Elemental Trail', glyph: '≈', col: '#c08040', d: (lv) => `Moving leaves a trail of poison, fire or ice (random on pick). Power +${lv * 20}%` },
    { id: 'clone', name: 'Mirror Image', glyph: '⧉', col: '#a090e0', elf: 1, d: (lv, tm) => `Below 50% health, spawn a clone that casts your last ability and draws all enemy attention for ${(2.5 + 0.25 * (lv - 1)).toFixed(1)}s (45s cooldown)` },
    { id: 'thornmail', name: 'Thornmail', glyph: '✠', col: '#9aa0b0', d: (lv, tm) => `Reflect ${pct(0.5 * lv * tm)} of your armor as damage to melee attackers` },
    { id: 'scorch', name: 'Searing Strikes', glyph: '♨', col: '#e07020', d: (lv, tm) => `Attacks have a ${pct(0.12 * lv * tm)} chance to burn enemies` },
    { id: 'pyre', name: 'Pyre', glyph: '✹', col: '#f08030', d: (lv, tm) => `Burning enemies have a ${pct(0.12 * lv * tm)} chance to explode on death`, need: (p) => hasBurn(p) },
    { id: 'stone_mind', name: 'Stone Mind', glyph: '▣', col: '#808890', d: () => 'All Wisdom becomes Armor (1:1). Wisdom is set to 0', excl: 'mind_over' },
    { id: 'mind_over', name: 'Armored Mind', glyph: '◈', col: '#6080c0', d: () => 'All Armor becomes Wisdom (1 armor = 0.5 wisdom). Armor is set to 0', excl: 'stone_mind' },
    { id: 'glass_cannon', name: 'Glass Cannon', glyph: '✷', col: '#e0e8f0', d: () => 'Max health -50%, damage +50%, and projectiles explode (25%+ of damage by proximity to the blast centre)' },
    { id: 'fixed_crit', name: 'Gambler', glyph: '⚄', col: '#d0a030', d: () => 'Crit chance is fixed at 33%; crits deal 333% more damage' },
    { id: 'soul_siphon', name: 'Soul Siphon', glyph: '❂', col: '#70d0c0', d: (lv, tm) => `Kills restore ${pct(0.03 * lv * tm)} of max mana, faith and stamina` },
    { id: 'momentum', name: 'Momentum', glyph: '➤', col: '#c0c040', d: (lv, tm) => `After running for 2s, deal +${pct(0.08 * lv * tm)} damage` },
    { id: 'overcharge', name: 'Overcharge', glyph: '⟁', col: '#d060d0', d: (lv, tm) => `Abilities deal +${pct(0.15 * lv * tm)} damage but cost +${pct(0.08 * lv)} more` },
    { id: 'arcane_echo', name: 'Echoing Casts', glyph: '⟲', col: '#9070e0', d: (lv, tm) => `Abilities have a ${pct(0.12 * lv * tm)} chance to cast a second time` },
    { id: 'quickened', name: 'Quickened', glyph: '⏱', col: '#40b0d0', d: (lv, tm) => `+${pct(0.06 * lv * tm)} cooldown reduction` },
  ];
  OW.BLESS_PAS = PA;
  const paOf = (id) => PA.find((a) => a.id === id);
  function hasPoison(p) { return OW.hasPas(p, 'venom') || OW.hasAbil(p, 'poison_splash') || (p.S && p.S.poison > 0) || (OW.hasPas(p, 'trail') && p.trailType === 'poison'); }
  function hasBurn(p) { return OW.hasPas(p, 'scorch') || OW.hasAbil(p, 'blazing_shield') || (p.S && (p.S.burn > 0 || p.S.scorch > 0)) || (OW.hasPas(p, 'trail') && p.trailType === 'fire'); }
  OW.hasAbil = (p, id) => p.bl.abil.find((a) => a.id === id) || null;
  OW.hasPas = (p, id) => p.bl.pas.find((a) => a.id === id) || null;
  // numeric power of a passive: level x tier multiplier (0 when absent)
  OW.pv = (p, id) => { const e = OW.hasPas(p, id); return e ? { lv: e.lv, tm: tmOf(e.tier), v: e.lv * tmOf(e.tier) } : null; };
  OW.blessInfo = (kind, id) => (kind === 'abil' ? abOf(id) : paOf(id));
  OW.blessDesc = (kind, id, lv, tier) => { const b = OW.blessInfo(kind, id); if (!b) return ''; return kind === 'abil' ? `${b.d(lv)}. Power ×${pmOf(lv).toFixed(2)}${tier ? ` (tier +${(tier * 2.5).toFixed(1)}%)` : ''}` : b.d(lv, tmOf(tier)); };

  // ================= casting =================
  OW.abilityCost = (p, a, lv) => a.cost(p) * (1 + 0.08 * ((OW.hasPas(p, 'overcharge') || { lv: 0 }).lv));
  OW.castBless = (slot) => {
    const p = OW.G.player, e = p.bl.abil[slot]; if (!e) return;
    const a = abOf(e.id); if (!a) return;
    if (p.cd[a.id] > 0) return;
    const c = Math.round(OW.abilityCost(p, a)), pool = a.res;
    if (p[pool] < c) { OW.hint('Not enough ' + (pool === 'stam' ? 'stamina' : pool)); return; }
    p.faceT = 0.7; p[pool] -= c; if (pool === 'stam') p.stamDelay = Math.max(p.stamDelay, 0.5);
    p.cd[a.id] = a.cdb * (1 - Math.min(0.7, p.S.cdr || 0));
    const tm = tmOf(e.tier), oc = OW.pv(p, 'overcharge'), pm = pmOf(e.lv) * tm * (oc ? 1 + 0.15 * oc.v : 1);
    p.lastCast = { id: a.id, slot };
    a.run(p, pm, e.lv, tm);
    const ae = OW.pv(p, 'arcane_echo'); if (ae && Math.random() < 0.12 * ae.v) OW.later(0.35, () => { if (OW.G.state === 'play' && OW.G.player === p) a.run(p, pm, e.lv, tm); });
    const wc = OW.pv(p, 'aegis_cast'); if (wc && Math.random() < Math.min(1, 0.33 * wc.tm)) { const v = p.S.maxHp * 0.2 * (1 + 0.15 * (wc.lv - 1)); if (!p.shield || p.shield.v < v) p.shield = { v, max: v, t: 5 }; OW.ring(p.x, p.y, 26, '#8090d0'); }
  };
  // run a stored ability for the mirror-image clone (cast from the clone's position)
  function cloneCast(p, c) {
    const e = p.bl.abil.find((a) => a.id === c.spell); if (!e) return; const a = abOf(e.id), tm = tmOf(e.tier);
    const sv = { x: p.x, y: p.y, aim: p.aim, aimD: p.aimD }; p.x = c.x; p.y = c.y; p.aim = c.ang; p.aimD = 120;
    try { a.run(p, pmOf(e.lv) * tm, e.lv, tm); } finally { p.x = sv.x; p.y = sv.y; p.aim = sv.aim; p.aimD = sv.aimD; }
  }
  // ================= per-frame effects =================
  OW.updateBless = (dt) => {
    const G = OW.G, p = G.player, S = p.S;
    if (p.shield) { p.shield.t -= dt; if (p.shield.t <= 0 || p.shield.v <= 0) p.shield = null; }
    if (p.blaze) { p.blaze.t -= dt; p.blaze.acc += dt; if (p.blaze.acc >= 0.5) { p.blaze.acc -= 0.5; inR(p.x, p.y, 58 * area(p), (e) => { OW.dealDamage(e, p.blaze.dps * 0.5, false); e.dots.push({ t: 1, dps: 0, col: '#ff8020' }); }); } if (p.blaze.t <= 0) p.blaze = null; }
    if (p.imbue) { p.imbue.t -= dt; if (p.imbue.t <= 0) p.imbue = null; }
    if (p.wrath) {
      const w = p.wrath; w.t -= dt; w.acc += dt; const cx = p.x + Math.cos(p.aim) * 28, cy = p.y + Math.sin(p.aim) * 28, px = -Math.sin(p.aim), py = Math.cos(p.aim);
      if (G.parts.length < 380) for (let i = 0; i < 3; i++) { const o = OW.rand(-30, 30) * area(p); G.parts.push({ x: cx + px * o, y: cy + py * o, vx: OW.rand(-6, 6), vy: OW.rand(-30, -10), t: 0.4, col: Math.random() < 0.5 ? '#ffe080' : '#ff9040' }); }
      if (w.acc >= 0.3) { w.acc -= 0.3; inR(cx, cy, 34 * area(p), (e) => { const o = Math.abs((e.x - cx) * Math.cos(p.aim) + (e.y - cy) * Math.sin(p.aim)); if (o > 16) return; OW.hitEnemy(e, w.dmg * 0.3, { school: 'divine', src: 'spell' }); }); }
      if (w.t <= 0) p.wrath = null;
    }
    // elemental trail
    const tr = OW.pv(p, 'trail');
    if (tr && p.moving) { p.trailT = (p.trailT || 0) - dt; if (p.trailT <= 0 && G.fires.length < 140) { p.trailT = 0.22; if (!p.trailType) p.trailType = OW.pick(['poison', 'fire', 'ice']);
      G.fires.push({ x: p.x, y: p.y + 4, r: 11, t: 2 + 0.3 * tr.lv, dps: (magicBase(p) * 0.5 + S.maxHp * 0.01) * (0.6 + 0.2 * tr.lv) * tr.tm * status(p), acc: 0, type: p.trailType }); } }
    // momentum
    if (p.moving) p.momT = (p.momT || 0) + dt; else p.momT = 0;
    // mirror image clone
    const cl = OW.pv(p, 'clone');
    p.cloneCd = Math.max(0, (p.cloneCd || 0) - dt);
    if (cl && p.race === 'elf' && !G.decoy && p.cloneCd <= 0 && p.hp < S.maxHp * 0.5 && p.lastCast && !p.noClone) {
      G.decoy = { x: p.x + 14, y: p.y, t: 2.5 + 0.25 * (cl.lv - 1), castT: 0.2, ang: p.aim, spell: p.lastCast.id }; p.cloneCd = 45 * (1 - Math.min(0.7, S.cdr || 0)); OW.ring(p.x, p.y, 30, '#a090e0'); OW.burst(p.x, p.y, 14, '#c0b0ff');
    }
    p.noClone = false;
    if (G.decoy) {
      const c = G.decoy; c.t -= dt; c.castT -= dt;
      if (c.castT <= 0) { c.castT = 0.7; let best = null, bd = 260; for (const e of OW.nearEnemies(c.x, c.y, 260)) { if (e.dead) continue; const dd = OW.dist(c.x, c.y, e.x, e.y); if (dd < bd) { bd = dd; best = e; } } if (best) { c.ang = Math.atan2(best.y - c.y, best.x - c.x); cloneCast(p, c); } }
      if (c.t <= 0) { OW.burst(c.x, c.y, 12, '#c0b0ff'); G.decoy = null; }
    }
  };
  // damage absorbed by the shield; returns remaining damage
  OW.absorb = (p, d) => { if (!p.shield || p.shield.v <= 0) return d; const a = Math.min(p.shield.v, d); p.shield.v -= a; return d - a; };

  // ================= offering / picking =================
  OW.blessOffers = (p, kind, n = 4) => {
    const list = kind === 'abil' ? AB : PA, owned = kind === 'abil' ? p.bl.abil : p.bl.pas, max = kind === 'abil' ? OW.MAX_ABIL_LV : OW.MAX_PAS_LV;
    const full = kind === 'abil' && owned.length >= OW.MAX_ABIL;
    let pool = list.filter((b) => {
      const o = owned.find((x) => x.id === b.id);
      if (o) return o.lv < max;
      if (full) return false;
      if (b.elf && p.race !== 'elf') return false;
      if (b.need && !b.need(p)) return false;
      if (b.excl && OW.hasPas(p, b.excl)) return false;
      return true;
    });
    const out = [];
    while (out.length < n && pool.length) { const b = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], o = owned.find((x) => x.id === b.id); out.push({ kind, id: b.id, tier: OW.rollTier(p.S.luck), lv: o ? o.lv + 1 : 1, isNew: !o }); }
    return out;
  };
  OW.takeBless = (p, offer) => {
    const owned = offer.kind === 'abil' ? p.bl.abil : p.bl.pas; let e = owned.find((x) => x.id === offer.id);
    if (e) { e.lv = offer.lv; e.tier = Math.max(e.tier, offer.tier); } else { e = { id: offer.id, lv: 1, tier: offer.tier }; owned.push(e); if (offer.kind === 'abil') p.cd[offer.id] = 0; }
    if (offer.id === 'trail' && !p.trailType) p.trailType = OW.pick(['poison', 'fire', 'ice']);
    OW.recalc(p);
  };
})();
