// Hollowfall - game data: attributes, races, rarities, weapons, armor, effects, enemies
(function () {
  const OW = window.OW;
  const p = (v) => Math.round(v * 100) + '%';

  OW.ATTRS = ['str', 'agi', 'tou', 'luck', 'wis', 'end', 'faith'];
  OW.ATTR = {
    str: { name: 'Strength', color: '#e0603a', desc: 'Damage with melee weapons (and anything that scales with Strength).' },
    agi: { name: 'Agility', color: '#6ad06a', desc: 'Attack speed with melee weapons, bows and crossbows.' },
    tou: { name: 'Toughness', color: '#b0a080', desc: 'Armor and max health.' },
    luck: { name: 'Luck', color: '#f0d040', desc: 'Chance for 5x experience from a kill (0.25% per point, 0.125% per point after 25%). Also boosts Epic+ drop rates.' },
    wis: { name: 'Wisdom', color: '#5aa0ff', desc: 'Magic damage and mana regeneration. Magic uses mana.' },
    end: { name: 'Endurance', color: '#e8a050', desc: 'Run speed and stamina regeneration.' },
    faith: { name: 'Faith', color: '#f0e8b0', desc: 'Divine damage and faith regeneration. Divine spells use faith.' },
  };

  OW.RACES = {
    orc: {
      name: 'Orc', color: '#6a9a3a', speed: 0.9, hpMul: 1.2, start: 'axe',
      base: { str: 12, agi: 4, tou: 10, luck: 3, wis: 2, end: 4, faith: 3 },
      blurb: 'Strong but slow. A brute that wins by standing its ground.',
      ability: { name: 'Bloodlust', key: 'R', cd: 120, dur: 15, desc: '+30% attack speed and +50% movement speed for 15s. 2 minute cooldown.' },
    },
    elf: {
      name: 'Elf', color: '#d8c8a0', speed: 1.12, hpMul: 0.8, start: 'wand',
      base: { str: 3, agi: 8, tou: 3, luck: 5, wis: 12, end: 8, faith: 6 },
      blurb: 'Weak, fast and gifted with Magic.',
      passive: { name: 'Arcane Lineage', desc: '(Passive) +15% mana regeneration, +1% for every point of Endurance. Every mana regeneration % over 50% converts into 0.5% Magic damage.' },
    },
    human: {
      name: 'Human', color: '#e8b890', speed: 1.0, hpMul: 1.0, start: 'shortsword',
      base: { str: 7, agi: 7, tou: 7, luck: 5, wis: 6, end: 7, faith: 6 },
      blurb: 'Balanced and adaptable.',
      ability: { name: 'Ascendance', key: 'R', cd: 120, dur: 30, desc: 'Your 2 highest stats +50% and Luck +100% for 30s. 2 minute cooldown.' },
    },
  };

  // Rarities (index = tier). chance = per loot roll. luck: boosted by Luck. mult = stat mult, wmult = weapon damage mult
  OW.RARITIES = [
    { id: 'common', name: 'Common', color: '#b8b8b8', chance: 0.10, luck: false, mult: 1, wmult: 1, stats: [0, 1], fx: 0 },
    { id: 'uncommon', name: 'Uncommon', color: '#5ec85e', chance: 0.02, luck: false, mult: 1.5, wmult: 1.4, stats: [1, 2], fx: 0 },
    { id: 'rare', name: 'Rare', color: '#4a8cff', chance: 0.005, luck: false, mult: 2.3, wmult: 2.1, stats: [2, 3], fx: 0 },
    { id: 'epic', name: 'Epic', color: '#b05cf0', chance: 0.0009, luck: true, mult: 3.6, wmult: 3.3, stats: [3, 4], fx: 0 },
    { id: 'legendary', name: 'Legendary', color: '#ff9a2a', chance: 0.0001, luck: true, mult: 6, wmult: 5.5, stats: [4, 5], fx: 1 },
    { id: 'mythic', name: 'Mythic', color: '#ff4060', chance: 0.00007, luck: true, mult: 9.5, wmult: 9, stats: [5, 5], fx: 1 },
    { id: 'mythicepic', name: 'Mythic Epic', color: '#ff40e0', chance: 0.00001, luck: true, mult: 15, wmult: 14, stats: [5, 6], fx: 2 },
    { id: 'mythicleg', name: 'Mythic Legendary', color: '#fff060', chance: 0.000006, luck: true, mult: 25, wmult: 23, stats: [6, 6], fx: 3 },
    { id: 'absolute', name: 'Absolute', color: '#ffffff', chance: 0, luck: false, mult: 1, wmult: 1, stats: [0, 0], fx: 0, anim: true },
  ];
  OW.R_ABS = 8; OW.R_ML = 7;

  // Stat lines an item can roll. base = value at rarity mult 1 / item level 1
  OW.STATS = {
    str: { l: 'Strength', b: 2 }, agi: { l: 'Agility', b: 2 }, tou: { l: 'Toughness', b: 2 }, luck: { l: 'Luck', b: 1.5 },
    wis: { l: 'Wisdom', b: 2 }, end: { l: 'Endurance', b: 2 }, faith: { l: 'Faith', b: 2 },
    dmg: { l: '% Damage', b: 2.5, pct: 1 }, mdmg: { l: '% Magic Damage', b: 3, pct: 1 }, ddmg: { l: '% Divine Damage', b: 3, pct: 1 },
    crit: { l: '% Crit Chance', b: 0.3, pct: 1 }, critd: { l: '% Crit Damage', b: 6, pct: 1 }, as: { l: '% Attack Speed', b: 0.4, pct: 1 },
    cdr: { l: '% Cooldown Reduction', b: 0.3, pct: 1 }, status: { l: '% Status Damage', b: 1.2, pct: 1 }, lifesteal: { l: '% Lifesteal', b: 0.12, pct: 1 }, area: { l: '% Area', b: 0.6, pct: 1 },
    ms: { l: '% Move Speed', b: 1.2, pct: 1 }, hp: { l: 'Max Health', b: 12 }, mana: { l: 'Max Mana', b: 8 }, fmax: { l: 'Max Faith', b: 6 },
    hpr: { l: 'Health Regen/s', b: 0.35, dec: 1 }, xp: { l: '% Experience', b: 2, pct: 1 },
  };
  const ALLSTATS = Object.keys(OW.STATS);

  // Armor classes: cloth = least armor, best offense. plate = most armor, least offense.
  OW.ARMOR_TYPES = {
    cloth: { name: 'Cloth', armor: 0.45, sm: 1.3, extra: 1, color: '#9a6ad0', pool: ['wis', 'faith', 'luck', 'mdmg', 'ddmg', 'mana', 'fmax', 'crit', 'xp', 'agi', 'cdr', 'status', 'area'] },
    leather: { name: 'Leather', armor: 0.8, sm: 1.12, extra: 0, color: '#a0703a', pool: ['agi', 'end', 'luck', 'crit', 'as', 'ms', 'str', 'xp', 'cdr', 'lifesteal', 'area'] },
    mail: { name: 'Mail', armor: 1.3, sm: 0.95, extra: 0, color: '#7a8aa0', pool: ['str', 'tou', 'end', 'as', 'crit', 'faith', 'wis', 'lifesteal', 'status'] },
    plate: { name: 'Plate', armor: 2.0, sm: 0.72, extra: -1, color: '#b8c0c8', pool: ['tou', 'str', 'end', 'faith', 'lifesteal', 'cdr'], msPen: 0.025 },
  };
  OW.SLOTS = ['helm', 'shoulder', 'chest', 'pants', 'boots', 'amulet', 'main', 'off', 'ring', 'ring', 'ring', 'ring', 'artifact'];
  OW.SLOT_NAMES = { helm: 'Helm', shoulder: 'Shoulders', chest: 'Chest', pants: 'Pants', boots: 'Boots', amulet: 'Amulet', main: 'Main Hand', off: 'Off Hand', ring: 'Ring', artifact: 'Artifact' };
  OW.ARMOR_BASE = { helm: 10, shoulder: 8, chest: 18, pants: 12, boots: 7 };
  OW.JEWEL_POOL = ALLSTATS;

  // Weapons
  const W = (o) => o;
  OW.WEAPONS = {
    dagger: W({ name: 'Dagger', hands: 1, cls: 'melee', school: 'phys', dmg: 6, aps: 2.6, range: 24, arc: 1.0, scale: { agi: 0.7, str: 0.3 } }),
    shortsword: W({ name: 'Short Sword', hands: 1, cls: 'melee', school: 'phys', dmg: 9, aps: 1.8, range: 30, arc: 1.6, scale: { str: 0.7, agi: 0.3 } }),
    axe: W({ name: 'Axe', hands: 1, cls: 'melee', school: 'phys', dmg: 12, aps: 1.45, range: 32, arc: 1.9, scale: { str: 1 } }),
    mace: W({ name: 'Mace', hands: 1, cls: 'melee', school: 'phys', dmg: 11, aps: 1.4, range: 30, arc: 1.6, scale: { str: 0.6, faith: 0.4 }, stun: 0.12 }),
    hammer: W({ name: 'Warhammer', hands: 2, cls: 'melee', school: 'phys', dmg: 28, aps: 0.8, range: 42, arc: 2.4, scale: { str: 1 }, stun: 0.2 }),
    greatsword: W({ name: 'Great Sword', hands: 2, cls: 'melee', school: 'phys', dmg: 24, aps: 1.0, range: 54, arc: 2.8, scale: { str: 0.8, agi: 0.2 } }),
    greataxe: W({ name: 'Great Axe', hands: 2, cls: 'melee', school: 'phys', dmg: 30, aps: 0.85, range: 50, arc: 3.4, scale: { str: 1 } }),
    halberd: W({ name: 'Halberd', hands: 2, cls: 'melee', school: 'phys', dmg: 20, aps: 1.1, range: 72, arc: 1.1, scale: { str: 0.7, agi: 0.3 } }),
    bow: W({ name: 'Bow', hands: 2, cls: 'ranged', school: 'phys', dmg: 9, aps: 1.7, sta: 3.5, speed: 280, range: 240, vis: 'arrow', scale: { agi: 0.8, str: 0.2 } }),
    crossbow: W({ name: 'Crossbow', hands: 2, cls: 'ranged', school: 'phys', dmg: 24, aps: 0.8, sta: 8, speed: 480, range: 290, vis: 'bolt', pierce: 2, scale: { str: 0.5, agi: 0.5 } }),
    wand: W({ name: 'Wand', hands: 1, cls: 'ranged', school: 'magic', dmg: 7, aps: 2.2, speed: 360, range: 210, vis: 'spark', cost: 0.02, scale: { wis: 1 } }),
    staff: W({ name: 'Staff', hands: 2, cls: 'ranged', school: 'magic', dmg: 16, aps: 1.1, speed: 130, range: 230, vis: 'orb', cost: 0.05, aoe: 28, scale: { wis: 1 } }),
    scepter: W({ name: 'Scepter', hands: 1, cls: 'ranged', school: 'divine', dmg: 8, aps: 1.9, speed: 175, range: 200, vis: 'holy', cost: 0.02, scale: { faith: 1 } }),
  };
  // stamina spent per melee swing (heavier weapons cost more)
  Object.entries({ dagger: 2, shortsword: 3, axe: 4.5, mace: 4.5, hammer: 9, greatsword: 8, greataxe: 10, halberd: 7 }).forEach(([k, v]) => (OW.WEAPONS[k].sta = v));
  OW.OFFHANDS = { shield: { name: 'Shield', armor: 16 }, tome: { name: 'Tome' }, relic: { name: 'Relic' } };

  // Special effects. tag: w=weapons a=armor/shield j=jewelry
  OW.EFFECTS = [
    { id: 'twin', name: 'Twin Strike', tag: 'w', k: 'dbl', b: 0.10, d: (v) => `${p(v)} chance to strike twice on hit` },
    { id: 'bleed', name: 'Rending', tag: 'w', k: 'bleed', b: 0.5, d: (v) => `Hits cause bleeding for ${p(v)} of damage over 3s` },
    { id: 'chill', name: 'Frostbite', tag: 'w', k: 'chill', b: 0.25, d: (v) => `Hits slow enemies by ${p(v)} for 2s` },
    { id: 'burn', name: 'Cinderbrand', tag: 'w', k: 'burn', b: 0.6, d: (v) => `Hits ignite enemies for ${p(v)} of damage over 3s` },
    { id: 'chain', name: 'Stormcaller', tag: 'w', k: 'chain', b: 0.12, d: (v) => `${p(v)} chance to chain lightning to 3 nearby enemies` },
    { id: 'exec', name: 'Executioner', tag: 'w', k: 'exec', b: 0.5, d: (v) => `+${p(v)} damage to enemies below 30% health` },
    { id: 'lifesteal', name: 'Soul Drinker', tag: 'w', k: 'ls', b: 0.05, d: (v) => `Heal for ${p(v)} of damage dealt` },
    { id: 'bane', name: 'Giantbane', tag: 'w', k: 'bane', b: 0.3, d: (v) => `+${p(v)} damage to elites and bosses` },
    { id: 'spectral', name: 'Spectral Blades', tag: 'w', k: 'spec', b: 0.10, d: (v) => `${p(v)} chance to loose 3 spectral blades on hit` },
    { id: 'echo', name: 'Arcane Echo', tag: 'w', k: 'echo', b: 0.15, d: (v) => `${p(v)} chance for spells and magic/divine shots to cast twice` },
    { id: 'shock', name: 'Shockwave', tag: 'w', k: 'shock', b: 0.10, d: (v) => `${p(v)} chance to unleash a shockwave (200% damage) around the target` },
    { id: 'poison', name: 'Venomous', tag: 'w', k: 'poison', b: 0.8, d: (v) => `Hits poison for ${p(v)} of damage over 4s (stacks up to 8 times)` },
    { id: 'bolt', name: 'Thunderstrike', tag: 'w', k: 'bolt', b: 0.10, d: (v) => `${p(v)} chance to call down a lightning strike (250% damage, stuns)` },
    { id: 'scorch', name: 'Scorched Earth', tag: 'w', k: 'scorch', b: 0.12, d: (v) => `${p(v)} chance to ignite the ground under the target (burns for 3s)` },
    { id: 'freeze', name: 'Glacial Burst', tag: 'w', k: 'freeze', b: 0.08, d: (v) => `${p(v)} chance to flash-freeze enemies around the target for 1.5s` },
    { id: 'rico', name: 'Ricochet', tag: 'w', k: 'rico', b: 0.15, d: (v) => `${p(v)} chance to fire a homing shot at another nearby enemy (70% damage)` },
    { id: 'meteor', name: 'Meteor Call', tag: 'w', k: 'meteor', b: 0.06, d: (v) => `${p(v)} chance to call a meteor on the target (350% damage in an area)` },
    { id: 'grav', name: 'Gravity Well', tag: 'w', k: 'grav', b: 0.10, d: (v) => `${p(v)} chance to pull nearby enemies toward the target` },
    { id: 'weak', name: 'Crippling Curse', tag: 'w', k: 'weak', b: 0.3, d: (v) => `Hits weaken enemies, reducing their damage by ${p(v)} for 4s` },
    { id: 'nth', name: 'Tenth Strike', tag: 'w', k: 'nth', b: 1, d: () => `Every 8th hit deals 400% damage and always crits` },
    { id: 'rage', name: "Berserker's Fury", tag: 'wj', k: 'rage', b: 0.4, d: (v) => `+${p(v)} damage while below 50% health` },
    { id: 'killheal', name: 'Soul Siphon', tag: 'wj', k: 'killheal', b: 0.03, d: (v) => `Heal ${p(v)} of max health on kill` },
    { id: 'retri', name: 'Retribution', tag: 'a', k: 'retri', b: 0.2, d: (v) => `${p(v)} chance when hit to release a retaliation blast` },
    { id: 'laegis', name: 'Lightning Aegis', tag: 'a', k: 'laegis', b: 0.25, d: (v) => `${p(v)} chance when hit to strike up to 3 enemies with lightning` },
    { id: 'frostaura', name: 'Frost Aura', tag: 'a', k: 'frostAura', b: 0.25, d: (v) => `Enemies within range are slowed by ${p(v)}` },
    { id: 'fireaura', name: 'Blazing Aura', tag: 'a', k: 'fireAura', b: 1, d: (v) => `Burn nearby enemies every second for ${p(Math.min(v, 0.2))} of your max health` },
    { id: 'bulwark', name: 'Bulwark', tag: 'a', k: 'dr', b: 0.10, d: (v) => `Take ${p(v)} less damage` },
    { id: 'thorns', name: 'Thornmail', tag: 'a', old: 1, k: 'thorns', b: 0.25, d: (v) => `Reflect ${p(v)} of damage taken to the attacker` },
    { id: 'thornx2', name: 'Barbed Plating', tag: 'a', k: 'thornx2', b: 1, d: () => `Thornmail damage doubled (does not stack)` },
    { id: 'plague', name: 'Plaguebringer', tag: 'a', only: 'platechest', k: 'plague', b: 1, d: () => `Thornmail poisons attackers` },
    { id: 'twice', name: 'Relentless', tag: 'w', k: 'twice', b: 0.3, d: (v) => `Hitting the same enemy twice in a row adds ${p(v)} of the first hit's damage` },
    { id: 'might', name: 'Might', tag: 'wja', k: 'might', b: 1, d: (v) => `+${p(v)} damage` },
    { id: 'brutality', name: 'Brutality', tag: 'wj', k: 'critd', b: 1.6, d: (v) => `+${p(v)} critical damage` },
    { id: 'phantom', name: 'Phantom Step', tag: 'a', k: 'dodge', b: 0.08, d: (v) => `${p(v)} chance to evade an attack` },
    { id: 'wind', name: 'Second Wind', tag: 'a', k: 'wind', b: 1, d: () => `Survive a lethal blow once every 5 minutes (heal to 35%)` },
    { id: 'regrowth', name: 'Regrowth', tag: 'aj', k: 'regen', b: 0.012, d: (v) => `Regenerate ${(v * 100).toFixed(1)}% max health per second` },
    { id: 'stoneskin', name: 'Stoneskin', tag: 'a', k: 'armorPct', b: 0.3, d: (v) => `+${p(v)} armor` },
    { id: 'fleet', name: 'Fleetfoot', tag: 'aj', k: 'ms', b: 0.12, d: (v) => `+${p(v)} movement speed` },
    { id: 'fortune', name: "Fortune's Favor", tag: 'aj', k: 'xp', b: 0.2, d: (v) => `+${p(v)} experience gained` },
    { id: 'magnet', name: 'Magnetism', tag: 'aj', k: 'magnet', b: 1.0, d: (v) => `+${p(v)} item pickup radius` },
    { id: 'thirst', name: 'Bloodthirst', tag: 'wj', k: 'haste', b: 0.25, d: (v) => `Kills grant +${p(v)} attack speed for 4s` },
    { id: 'harvest', name: 'Soul Harvest', tag: 'wj', k: 'harvest', b: 0.006, d: (v) => `Each kill grants +${(v * 100).toFixed(1)}% damage (stacks to 40, 20s)` },
    { id: 'volatile', name: 'Volatile Souls', tag: 'wj', k: 'explode', b: 0.2, d: (v) => `${p(v)} chance for slain enemies to explode` },
    { id: 'giantblood', name: 'Giantblood', tag: 'aj', k: 'hpPct', b: 0.15, d: (v) => `+${p(v)} max health` },
    { id: 'ascend', name: 'Ascension', tag: 'aj', k: 'allPct', b: 0.10, d: (v) => `+${p(v)} to all attributes` },
    { id: 'deadeye', name: 'Deadeye', tag: 'wj', k: 'crit', b: 0.12, d: (v) => `+${p(v)} critical hit chance` },
    { id: 'arcana', name: 'Arcanum', tag: 'wj', k: 'arcana', b: 0.2, d: (v) => `+${p(v)} magic and divine damage` },
  ];

  // Enemies. tier = first minute-bracket they appear (minutes). Scaling by TIME only.
  OW.ENEMIES = {
    bull: { name: 'Skeletal Bull', from: 3, hp: 90, dmg: 14, spd: 40, xp: 10, r: 8, ai: 'melee', w: 1.8, charge: { cd: [3.5, 5.5], windup: 0.7, speed: 250, dur: 0.7, mul: 1.8, range: 260, min: 60, rest: 1.1 } },
    spider: { name: 'Crypt Spider', from: 3.5, hp: 26, dmg: 9, spd: 58, xp: 6, r: 5, ai: 'melee', w: 2, charge: { cd: [2.5, 4], windup: 0.3, speed: 200, dur: 0.3, mul: 1.2, range: 130, min: 25, rest: 0.4 } },
    cultist: { name: 'Hollow Cultist', from: 5.5, hp: 45, dmg: 11, spd: 32, xp: 12, r: 6, ai: 'ranged', shoot: { cd: 3.2, range: 170, spd: 100, col: '#c060ff' }, ritual: { cd: 5.5, r: 36, delay: 1.1 }, w: 1.6 },
    bomber: { name: 'Bloated Corpse', from: 6, hp: 40, dmg: 14, spd: 46, xp: 9, r: 6, ai: 'melee', bomb: 1, deathBlast: 42, w: 1.6 },
    pyrefiend: { name: 'Pyre Fiend', from: 8, hp: 70, dmg: 14, spd: 58, xp: 14, r: 6, ai: 'melee', trail: 1, w: 1.5 },
    cavalier: { name: 'Cursed Cavalier', from: 11, hp: 220, dmg: 28, spd: 50, xp: 26, r: 8, ai: 'melee', w: 1.4, charge: { cd: [4, 6], windup: 0.6, speed: 300, dur: 0.6, mul: 2.0, range: 280, min: 70, rest: 1.0 } },
    warlock: { name: 'Warlock', from: 14, hp: 90, dmg: 18, spd: 34, xp: 28, r: 6, ai: 'ranged', shoot: { cd: 2.6, range: 170, spd: 110, col: '#60a0ff', spread: 1 }, ritual: { cd: 7, r: 44, delay: 1.0 }, w: 1.2 },
    juggernaut: { name: 'Iron Juggernaut', from: 16, hp: 650, dmg: 45, spd: 26, xp: 48, r: 11, ai: 'melee', stomp: { cd: 4.5, r: 58, windup: 0.8 }, w: 1 },
    zombie: { name: 'Zombie', from: 0, hp: 22, dmg: 6, spd: 24, xp: 3, r: 6, ai: 'melee', w: 3 },
    skeleton: { name: 'Skeleton', from: 0, hp: 16, dmg: 7, spd: 36, xp: 3, r: 6, ai: 'melee', w: 3 },
    bat: { name: 'Cave Bat', from: 0, hp: 8, dmg: 4, spd: 70, xp: 2, r: 5, ai: 'swarm', fly: 1, w: 2 },
    ghost: { name: 'Ghost', from: 1.5, hp: 18, dmg: 8, spd: 34, xp: 5, r: 6, ai: 'melee', phase: 1, w: 2 },
    ghoul: { name: 'Ghoul', from: 2, hp: 34, dmg: 10, spd: 52, xp: 6, r: 6, ai: 'melee', w: 2, charge: { cd: [3, 5], windup: 0.35, speed: 170, dur: 0.3, mul: 1.1, range: 120, min: 30, rest: 0.5 } },
    archer: { name: 'Skeleton Archer', from: 2.5, hp: 14, dmg: 7, spd: 30, xp: 5, r: 6, ai: 'ranged', shoot: { cd: 2.2, range: 150, spd: 110, col: '#d8d4c0' }, w: 2 },
    imp: { name: 'Imp', from: 4, hp: 24, dmg: 9, spd: 48, xp: 8, r: 5, ai: 'ranged', shoot: { cd: 2.0, range: 130, spd: 100, col: '#ff7a30' }, w: 2 },
    wraith: { name: 'Wraith', from: 4.5, hp: 40, dmg: 14, spd: 44, xp: 9, r: 6, ai: 'blink', phase: 1, w: 2 },
    boneknight: { name: 'Bone Knight', from: 5.5, hp: 110, dmg: 16, spd: 30, xp: 12, r: 7, ai: 'melee', w: 2, charge: { cd: [6, 9], windup: 0.8, speed: 180, dur: 0.6, mul: 1.6, range: 200, min: 50, rest: 1.0 } },
    hellhound: { name: 'Hellhound', from: 7, hp: 60, dmg: 16, spd: 85, xp: 12, r: 7, ai: 'melee', w: 2, charge: { cd: [3.5, 6], windup: 0.5, speed: 260, dur: 0.45, mul: 1.3, range: 220, min: 50, rest: 0.7 } },
    necromancer: { name: 'Necromancer', from: 8, hp: 55, dmg: 10, spd: 30, xp: 16, r: 6, ai: 'summoner', shoot: { cd: 2.6, range: 150, spd: 95, col: '#a060ff' }, w: 1.5 },
    demon: { name: 'Demon', from: 9, hp: 180, dmg: 24, spd: 46, xp: 20, r: 8, ai: 'melee', w: 1.5, charge: { cd: [6, 9], windup: 0.7, speed: 220, dur: 0.5, mul: 1.8, range: 220, min: 60, rest: 0.9 } },
    banshee: { name: 'Banshee', from: 12, hp: 70, dmg: 20, spd: 54, xp: 22, r: 6, ai: 'ranged', phase: 1, shoot: { cd: 2.8, range: 120, spd: 90, col: '#80e0ff', ring: 8 }, w: 1.5 },
    golem: { name: 'Blood Golem', from: 13, hp: 400, dmg: 36, spd: 28, xp: 34, r: 10, ai: 'melee', w: 1, stomp: { cd: 6, r: 50, windup: 0.9 } },
    reaper: { name: 'Reaper', from: 18, hp: 250, dmg: 40, spd: 62, xp: 45, r: 8, ai: 'blink', phase: 1, w: 1 },
  };
  OW.BIOMES = [
    { id: 'rocky', name: 'Rocky Grasslands', fav: ['boneknight', 'golem', 'demon', 'bull', 'juggernaut'] },
    { id: 'forest', name: 'Gloomwood', fav: ['skeleton', 'bat', 'archer', 'spider', 'cultist'] },
    { id: 'swamp', name: 'Rotmire Swamp', fav: ['zombie', 'ghost', 'necromancer', 'bomber'] },
    { id: 'hills', name: 'Ashen Hills', fav: ['ghoul', 'hellhound', 'imp', 'pyrefiend', 'cavalier'] },
    { id: 'snow', name: 'Frostbitten Wastes', fav: ['wraith', 'banshee', 'ghost', 'warlock'] },
  ];
  // Shrine buffs (temporary) and altar rewards (permanent)
  OW.SHRINES = [
    { id: 'might', name: 'Shrine of Might', col: '#e0603a', dur: 90, desc: '+40% damage', buff: { dmg: 0.4 } },
    { id: 'swift', name: 'Shrine of Swiftness', col: '#6ad06a', dur: 90, desc: '+30% move & attack speed', buff: { ms: 0.3, as: 0.3 } },
    { id: 'ward', name: 'Shrine of Warding', col: '#80a0ff', dur: 90, desc: '+25% damage reduction', buff: { dr: 0.25 } },
    { id: 'sage', name: 'Shrine of the Sage', col: '#5aa0ff', dur: 90, desc: '+40% magic/divine damage, faster regen', buff: { arcana: 0.4, regen: 0.01 } },
    { id: 'fortune', name: 'Shrine of Fortune', col: '#f0d040', dur: 90, desc: '+100 Luck', buff: { luck: 100 } },
  ];
})();
