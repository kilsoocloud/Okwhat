// Hollowfall - item generation, naming, icons, tooltips, forge
(function () {
  const OW = window.OW, R = OW.RARITIES;
  let uid = 1;
  const ADJ = [
    ['Worn', 'Rusty', 'Crude', 'Plain', 'Frayed'], ['Sturdy', 'Fine', 'Tempered', 'Hardened'], ['Runed', 'Gleaming', 'Warded', 'Gilded'],
    ['Dread', 'Eldritch', 'Grim', 'Accursed'], ['Ancient', 'Forsaken', 'Sovereign'],
  ];
  const UNIQ = ['Gravetouch', 'Soulreaver', 'Duskbane', 'Nightfang', 'Emberheart', 'Wraithcleaver', 'Hollowsong', 'Bloodmoon', 'Stormwake', 'Ironvow', 'Ashmantle', 'Voidcaller', 'Dawnbreaker', 'Doomwhisper'];
  const SUF = { str: 'of Might', agi: 'of Swiftness', tou: 'of Stone', luck: 'of Fortune', wis: 'of Insight', end: 'of Vigor', faith: 'of Grace', dmg: 'of Ruin', mdmg: 'of Sorcery', ddmg: 'of Judgment', crit: 'of Precision', hp: 'of the Bear', xp: 'of Wisdom', as: 'of Haste' };

  OW.ilvlMult = (L) => 1 + (L - 1) * 0.06;
  OW.rollRarity = (luck) => {
    const lm = 1 + luck * 0.02;
    for (let i = OW.R_ML; i >= 0; i--) {
      const r = R[i];
      if (Math.random() < r.chance * (r.luck ? lm : 1)) return i;
    }
    return -1;
  };
  function pickEffects(n, tagChar, ctx) {
    ctx = ctx || {};
    const pool = OW.EFFECTS.filter((e) => e.tag.includes(tagChar) && !e.old && (e.only !== 'platechest' || (ctx.slot === 'chest' && ctx.atype === 'plate')) && (e.id !== 'fortune' || Math.random() < 0.12)); // XP effect is rare
    const out = [];
    while (out.length < n && pool.length) {
      const e = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      out.push({ id: e.id, m: OW.rand(0.9, 1.3) });
    }
    return out;
  }
  const STAT_CAP = { crit: 0.6, as: 0.5, cdr: 1, lifesteal: 5 / 8, area: 2 }; // per (rarity+1); lifesteal 5% at Mythic Legendary
  function rollStats(pool, n, rar, L, sm) {
    const out = [], used = new Set(), r = R[rar], il = OW.ilvlMult(L);
    pool = pool.filter((k) => k !== 'hp' && k !== 'hpr' && k !== 'dmg' && k !== 'critd' && (k !== 'xp' || Math.random() < 0.12)); // no max health / regen stats; XP is rare
    for (let i = 0; i < n && pool.length; i++) {
      const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      const d = OW.STATS[k];
      let v = d.b * r.mult * il * sm * OW.rand(0.8, 1.25);
      const cp = STAT_CAP[k]; if (cp) v = Math.min(v, cp * (rar + 1));
      v = d.dec ? Math.round(v * 10) / 10 : d.pct ? Math.round(v * 10) / 10 : Math.max(1, Math.round(v));
      out.push({ k, v });
    }
    return out;
  }
  const SLOT_W = [['main', 26], ['off', 8], ['helm', 8], ['shoulder', 8], ['chest', 8], ['pants', 8], ['boots', 8], ['amulet', 6], ['ring', 12], ['artifact', 4]];
  function pickSlot() {
    let t = SLOT_W.reduce((a, b) => a + b[1], 0), r = Math.random() * t;
    for (const [s, w] of SLOT_W) { if ((r -= w) < 0) return s; }
    return 'ring';
  }
  OW.genItem = (rar, L, o = {}) => {
    const r = R[rar], il = OW.ilvlMult(L);
    const slot = o.slot || pickSlot();
    const it = { id: uid++, slot, rar, ilvl: L, stats: [], fx: [], armor: 0 };
    let tag = 'j', nameBase = '', kind = slot;
    const nStats = OW.ri(r.stats[0], r.stats[1]);
    if (slot === 'main' || (slot === 'off' && Math.random() < 0.4) || o.kind) {
      const keys = Object.keys(OW.WEAPONS).filter((k) => k !== 'fists' && (slot === 'main' || OW.WEAPONS[k].hands === 1));
      kind = o.kind || OW.pick(slot === 'off' ? keys : keys);
      const w = OW.WEAPONS[kind];
      Object.assign(it, { kind, wep: 1, hands: w.hands, dmg: w.dmg * r.wmult * il * OW.rand(0.92, 1.08) * (w.cls === 'melee' && rar > 0 ? 0.88 : 1) });
      it.slot = o.kind ? (slot === 'off' ? 'off' : 'main') : slot;
      tag = 'w'; nameBase = w.name;
      if (w.cls === 'ranged') { // more projectiles + piercing OR ricochet, scaling with tier
        it.shots = [1, 1, 2, 2, 3, 3, 4, 5, 6][rar];
        const n = [0, 0, 1, 1, 2, 2, 3, 4, 5][rar];
        if (n) { if (Math.random() < 0.5) it.pierceN = n; else it.ricoN = n; }
      }
      const pool = Object.keys(OW.STATS).filter((k) => !['hp', 'mana', 'fmax'].includes(k) || w.school !== 'phys' || k === 'hp');
      it.stats = rollStats(pool, nStats, rar, L, 1);
      // lean toward the weapon's scaling attributes
      for (const k of Object.keys(w.scale)) if (!it.stats.find((s) => s.k === k) && Math.random() < 0.6) {
        it.stats[0] = { k, v: Math.max(1, Math.round(OW.STATS[k].b * r.mult * il * OW.rand(0.8, 1.25))) };
      }
    } else if (slot === 'off') {
      kind = OW.pick(['shield', 'shield', 'tome', 'relic']);
      it.kind = kind; it.hands = 1; tag = 'a'; nameBase = OW.OFFHANDS[kind].name;
      if (kind === 'shield') {
        it.atype = OW.pick(['mail', 'plate', 'plate', 'leather']);
        it.armor = Math.round(OW.OFFHANDS.shield.armor * OW.ARMOR_TYPES[it.atype].armor * r.mult * il * OW.rand(0.9, 1.1));
        it.block = Math.min(0.4, 0.06 + rar * 0.02 + Math.random() * 0.05);
        it.stats = rollStats(OW.ARMOR_TYPES[it.atype].pool, Math.max(0, nStats - 1), rar, L, OW.ARMOR_TYPES[it.atype].sm);
      } else {
        const pool = kind === 'tome' ? ['wis', 'mdmg', 'mana', 'luck', 'crit', 'xp', 'end', 'cdr', 'status'] : ['faith', 'ddmg', 'fmax', 'tou', 'hpr', 'hp', 'luck'];
        it.stats = rollStats(pool, nStats + 1, rar, L, 1.2);
      }
    } else if (OW.ARMOR_BASE[slot]) {
      it.atype = o.atype || OW.pick(['cloth', 'leather', 'mail', 'plate']);
      const at = OW.ARMOR_TYPES[it.atype];
      tag = 'a'; nameBase = at.name + ' ' + OW.SLOT_NAMES[slot];
      it.armor = Math.round(OW.ARMOR_BASE[slot] * at.armor * r.mult * il * OW.rand(0.9, 1.1));
      const n = Math.max(r.stats[0] ? 1 : 0, nStats + at.extra);
      it.stats = rollStats(at.pool, n, rar, L, at.sm);
    } else { // amulet, ring, artifact
      nameBase = slot === 'artifact' ? OW.pick(['Skull', 'Phylactery', 'Idol', 'Orb', 'Censer', 'Totem']) : OW.SLOT_NAMES[slot];
      if (slot === 'artifact') it.kind = 'artifact';
      const n = nStats + (slot === 'artifact' ? 1 : 0);
      it.stats = rollStats(OW.JEWEL_POOL, n, rar, L, slot === 'artifact' ? 1.35 : 1);
    }
    it.kind = it.kind || slot;
    it.fx = pickEffects(r.fx, tag === 'w' ? 'w' : tag === 'a' ? 'a' : 'j', { slot, atype: it.atype });
    const SCH = [0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5];
    for (const e of it.fx) { if (e.id === 'might') e.m = Math.round(SCH[Math.min(7, rar)] * OW.rand(0.85, 1) * 1000) / 1000 || 0.05; else if (e.id === 'brutality') e.m = Math.round(SCH[Math.min(7, rar)] * OW.rand(0.85, 1) * 1000) / 1000 || 0.05; else if (e.id === 'thornx2' || e.id === 'plague' || e.id === 'twice') e.m = 1; }
    for (const e of it.fx) if (e.id === 'fireaura') e.m = Math.round((0.05 + 0.15 * Math.max(0, Math.min(1, (rar - 4) / 4))) * 1000) / 1000; // Blazing Aura: 5% (rarity 4) .. 20% (Absolute) of max health per second
    // curse: Mythic Epic and above carry a curse that scales with tier
    if (rar >= 6) it.curse = Math.round(OW.rand(0.85, 1.15) * [0, 0, 0, 0, 0, 0, 36, 66][rar] * 10) / 10;
    // name
    if (rar >= 5) it.name = OW.pick(UNIQ) + ' ' + nameBase;
    else {
      const adj = OW.pick(ADJ[Math.min(rar, 4)]);
      const top = it.stats.slice().sort((a, b) => b.v - a.v)[0];
      it.name = adj + ' ' + nameBase + (rar >= 2 && top && SUF[top.k] ? ' ' + SUF[top.k] : '');
    }
    return it;
  };
  OW.starterItem = (kind) => {
    const it = OW.genItem(0, 1, { kind, slot: 'main' });
    it.stats = []; it.name = 'Old ' + OW.WEAPONS[kind].name; it.dmg = OW.WEAPONS[kind].dmg;
    return it;
  };
  // Loot rolls: returns array of items
  OW.lootRolls = (n, L, luck, minRar = -1) => {
    const out = [];
    for (let i = 0; i < n; i++) { const r = OW.rollRarity(luck); if (r >= 0) out.push(OW.genItem(r, L)); }
    return out;
  };
  OW.guaranteed = (L, luck, minRar) => {
    let r = OW.rollRarity(luck * 3);
    if (r < minRar) r = minRar;
    return OW.genItem(r, L);
  };
  // Anvil: three items of the same tier -> one item a tier higher (ilvl = highest used)
  OW.anvil = (items) => {
    if (items.length !== 3 || items.some((x) => !x)) return { err: 'Select three items.' };
    const r = items[0].rar; if (items.some((x) => x.rar !== r)) return { err: 'All three items must be the same tier.' };
    if (r >= OW.R_ML) return { err: 'Mythic Legendary items can only be forged.' };
    const L = Math.max(...items.map((x) => x.ilvl));
    return { item: OW.genItem(r + 1, L, { slot: OW.pick(items).slot === 'ring' ? 'ring' : OW.pick(items).slot }) };
  };
  // Forge two Mythic Legendary items of the same slot into an Absolute
  OW.forge = (a, b) => {
    if (!a || !b || a === b) return { err: 'Select two different items.' };
    if (a.rar !== OW.R_ML || b.rar !== OW.R_ML) return { err: 'Both items must be Mythic Legendary.' };
    if (a.slot !== b.slot) return { err: 'Items must share an equipment slot.' };
    const it = JSON.parse(JSON.stringify(a));
    it.id = uid++; it.rar = OW.R_ABS; it.abs = 1;
    const merge = (x, y) => { const m = {}; for (const s of x.concat(y)) m[s.k] = (m[s.k] || 0) + s.v; return Object.entries(m).map(([k, v]) => { const d = OW.STATS[k]; v *= 1.2; if (k === 'crit') v = Math.min(v, 10); return { k, v: d.pct || d.dec ? Math.round(v * 10) / 10 : Math.max(1, Math.round(v)) }; }); };
    it.stats = merge(a.stats, b.stats);
    it.fx = a.fx.concat(b.fx).map((e) => ({ id: e.id, m: e.m }));
    it.armor = Math.round(((a.armor || 0) + (b.armor || 0)) * 1.2);
    it.curse = Math.round(((a.curse || 0) + (b.curse || 0)) * 1.2 * 10) / 10;
    if (a.wep) it.dmg = (a.dmg + b.dmg) * 1.2;
    it.block = Math.min(0.5, ((a.block || 0) + (b.block || 0)) * 1.2);
    it.name = 'Absolute ' + a.name.split(' ').slice(0, 1) + '-' + b.name.split(' ').slice(0, 1) + ' ' + (OW.WEAPONS[a.kind] ? OW.WEAPONS[a.kind].name : a.kind === 'artifact' ? 'Artifact' : a.name.split(' ').slice(1).join(' '));
    return { item: it };
  };
  // ---------- icons (8x8) ----------
  const IC = {
    helm: ['..aaaa..', '.aaaaaa.', 'aaccaaaa', 'aa....aa', 'aa.bb.aa', 'ab....ba', '........', '........'],
    shoulder: ['.aaa.aaa', 'aaaaaaaa', 'aaccaacc', 'abbbabbb', '.b.b.b.b', '........', '........', '........'],
    chest: ['aa....aa', 'aaaaaaaa', 'aaaccaaa', '.aaaaaa.', '.aabbaa.', '.aaaaaa.', '.abbbba.', '..bbbb..'],
    pants: ['.aaaaaa.', '.aaaaaa.', '.aaccaa.', '.aa..aa.', '.aa..aa.', '.ab..ba.', '.bb..bb.', '........'],
    boots: ['........', '..aa....', '..aa....', '..aac...', '..aaaaa.', '.aaaaaaa', '.bbbbbbb', '........'],
    amulet: ['.b....b.', '.b....b.', '..b..b..', '...bb...', '..aaaa..', '.aaccaa.', '..aaaa..', '........'],
    ring: ['........', '..aaaa..', '.a....a.', '.a....a.', '.a....a.', '..aaaa..', '...cc...', '........'],
    artifact: ['...aa...', '..acca..', '.accaaa.', '.aacaaa.', '..aaaa..', '...bb...', '..bbbb..', '........'],
    shield: ['.aaaaaa.', 'aaccaaaa', 'aacaaaaa', 'aaaaaaaa', '.aabbaa.', '.aabbaa.', '..abba..', '...aa...'],
    tome: ['.bbbbbb.', 'baaaaaab', 'baccaaab', 'baccaaab', 'baaaaaab', 'baaaaaab', '.bbbbbb.', '........'],
    relic: ['...cc...', '...aa...', '.aaaaaa.', '...aa...', '...aa...', '...aa...', '..bbbb..', '........'],
    dagger: ['......cc', '.....cac', '....cac.', '...cac..', '.b.ac...', '..bb....', '.nb.....', 'n.......'],
    shortsword: ['.....ccc', '....caac', '...caac.', '..caac..', '.bcac...', '.bbc....', 'nb......', 'n.......'],
    axe: ['..aaa...', '.aaaac..', '.aaaa...', '..nan...', '...n....', '...n....', '..n.....', '..n.....'],
    mace: ['...aaa..', '..aacaa.', '..aaaaa.', '...aaa..', '...n....', '..n.....', '.n......', 'n.......'],
    hammer: ['.aaaaaa.', '.aaccaa.', '.aaaaaa.', '...n....', '...n....', '...n....', '...n....', '...n....'],
    greatsword: ['......cc', '.....caa', '....caa.', '...caa..', '..caa...', 'b.ca....', '.bb.....', 'nb......'],
    greataxe: ['.aaaa...', 'aaaaac..', 'aaaaa.n.', 'aaaaa.n.', '.aaa..n.', '......n.', '.....n..', '.....n..'],
    halberd: ['....aa..', '...aaac.', '..aaaa..', '...n.a..', '...n....', '..n.....', '..n.....', '.n......'],
    bow: ['..nn....', '.n.cn...', 'n..c.n..', 'n..c..n.', 'n..c.n..', '.n.cn...', '..nn....', '........'],
    crossbow: ['.n....n.', '.nn..nn.', '..nccn..', 'nnnaaann', '...nn...', '...nn...', '...nn...', '........'],
    wand: ['......aa', '.....aca', '....n.aa', '...n....', '..n.....', '.n......', 'n.......', '........'],
    staff: ['...aa...', '..acca..', '..aaaa..', '...n....', '...n....', '...n....', '...n....', '...n....'],
    scepter: ['...cc...', '..caac..', '...aa...', '...n....', '...n....', '...n....', '...n....', '..nn....'],
  };
  const iconCache = {};
  OW.icon = (it) => {
    const at = it.atype || '', key = it.kind + at + it.rar;
    if (iconCache[key]) return iconCache[key];
    const rc = R[it.rar].color;
    let main = '#9aa0aa', dark = '#4a4e58', hi = '#e8eef8';
    if (it.atype) { main = OW.ARMOR_TYPES[it.atype].color; dark = '#2a2230'; hi = '#ffffff'; }
    else if (!it.wep && it.kind !== 'shield') { main = rc; dark = '#3a3040'; hi = '#ffffff'; }
    if (it.kind === 'tome' || it.kind === 'relic') main = it.kind === 'tome' ? '#3a5aa0' : '#c8b860';
    if (['wand', 'staff', 'scepter'].includes(it.kind)) main = rc;
    const pal = { a: main, b: dark, c: hi, n: '#6a4a2a' };
    const c = OW.mkSprite(IC[it.kind] || IC.ring, pal);
    return (iconCache[key] = c.toDataURL());
  };
  // ---------- tooltip ----------
  const L1 = (k, v) => (OW.STATS[k].pct ? '+' + v + OW.STATS[k].l.replace('%', '%') : '+' + v + ' ' + OW.STATS[k].l);
  OW.statLine = (s) => { const d = OW.STATS[s.k]; return d.pct ? `+${s.v}${d.l}` : `+${s.v} ${d.l}`; };
  OW.effectDef = (id) => OW.EFFECTS.find((e) => e.id === id);
  OW.tooltip = (it, P) => {
    const r = R[it.rar];
    let h = `<div class="tn" style="color:${r.color}">${it.name}</div>`;
    const w = it.wep ? OW.WEAPONS[it.kind] : null;
    let sub = r.name;
    if (w) sub += ` — ${w.hands === 2 ? 'Two-Handed' : 'One-Handed'} ${w.name} (${w.cls === 'ranged' ? 'Ranged' : 'Melee'}, ${w.school === 'phys' ? 'Physical' : w.school === 'magic' ? 'Magic' : 'Divine'})`;
    else if (it.atype) sub += ` — ${OW.ARMOR_TYPES[it.atype].name} ${OW.SLOT_NAMES[it.slot] || (OW.OFFHANDS[it.kind] || {}).name}`;
    else sub += ` — ${OW.SLOT_NAMES[it.slot]}${it.kind === 'tome' || it.kind === 'relic' ? ' (' + OW.OFFHANDS[it.kind].name + ')' : ''}`;
    h += `<div class="ts">${sub} · iLvl ${it.ilvl}</div>`;
    if (w) {
      h += `<div>Damage <b>${OW.fmt(it.dmg)}</b> · ${w.aps.toFixed(2)}/s base</div>`;
      h += `<div class="ts">Scales: ${Object.entries(w.scale).map(([k, v]) => `${OW.ATTR[k].name} ${Math.round(v * 100)}%`).join(', ')}${w.cost ? ' · costs ' + Math.round(w.cost * 100) + '% of max ' + (w.school === 'divine' ? 'faith' : 'mana') + ' per shot' : ''}${w.sta ? ' · ' + w.sta + ' stamina per swing' : ''}</div>`;
      if (it.shots > 1) h += `<div class="tfx">➶ Fires ${it.shots} projectiles per shot</div>`;
      if (it.pierceN) h += `<div class="tfx">➶ Pierces ${it.pierceN} extra enem${it.pierceN > 1 ? 'ies' : 'y'}</div>`;
      if (it.ricoN) h += `<div class="tfx">➶ Ricochets to ${it.ricoN} more enem${it.ricoN > 1 ? 'ies' : 'y'}</div>`;
      if (P && it.slot === 'main' || P && it.slot === 'off') { const d = OW.estDps(P, it); h += `<div>Est. DPS <b>${OW.fmt(d)}</b></div>`; }
    }
    if (it.armor) h += `<div>Armor <b>${it.armor}</b></div>`;
    if (it.block) h += `<div>Block <b>${Math.round(it.block * 100)}%</b> (halves damage)</div>`;
    for (const s of it.stats) h += `<div class="tst">${OW.statLine(s)}</div>`;
    for (const e of it.fx) { const d = OW.effectDef(e.id); h += `<div class="tfx">★ ${d.name}: ${d.d(d.b * e.m)}</div>`; }
    if (it.curse) h += `<div class="tfx" style="color:#c0306a">☠ Curse +${it.curse}%: more enemies, enemy health and damage</div>`;
    if (it.abs) h += `<div class="ts">Forged from two Mythic Legendary items</div>`;
    return h;
  };
})();
