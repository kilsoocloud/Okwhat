// Hollowfall - composed player sprite: body depends on race, visible armor/weapons depend on equipment
(function () {
  const OW = window.OW, cache = new Map();
  const AT = { cloth: ['#6a4ab0', '#b49af0'], leather: ['#8a5a2a', '#c8904c'], mail: ['#6f7f98', '#b4c4dc'], plate: ['#aab4be', '#f0f6fc'] };
  const SKIN = { orc: '#6a9a3a', elf: '#ecd8b8', human: '#e8b890' }, SKIN_D = { orc: '#4a7226', elf: '#c8b090', human: '#c09068' };
  const HAIR = { orc: '#2a2218', elf: '#f0e8c0', human: '#6a3e1c' };
  const TUNIC = { orc: ['#7a5a3a', '#5a4028'], elf: ['#3a8a6a', '#286a50'], human: ['#4a62b0', '#34488a'] };
  const PANTS = { orc: '#4a3a2a', elf: '#3a4a3a', human: '#3a3a52' };
  const STEEL = '#d0d8e0', STEEL_D = '#8a94a2', WOOD = '#7a5230', DARK = '#14101a';
  const rc = (it) => OW.RARITIES[it.rar].color;
  const WD = {
    dagger: (r, a) => { r(14, 5, 1, 4, STEEL); r(14, 5, 1, 1, a); r(13, 9, 3, 1, DARK); r(14, 10, 1, 2, WOOD); },
    shortsword: (r, a) => { r(14, 2, 1, 7, STEEL); r(15, 3, 1, 5, STEEL_D); r(14, 2, 1, 1, a); r(13, 9, 3, 1, DARK); r(14, 10, 1, 2, WOOD); },
    greatsword: (r, a) => { r(14, 0, 2, 9, STEEL); r(16, 1, 1, 7, STEEL_D); r(14, 0, 2, 1, a); r(12, 9, 5, 1, DARK); r(14, 10, 2, 3, WOOD); },
    axe: (r, a) => { r(14, 3, 1, 9, WOOD); r(15, 3, 2, 3, STEEL); r(16, 3, 1, 3, a); },
    greataxe: (r, a) => { r(14, 2, 1, 11, WOOD); r(15, 1, 3, 5, STEEL); r(17, 1, 1, 5, a); r(13, 3, 1, 2, STEEL_D); },
    mace: (r, a) => { r(14, 5, 1, 7, WOOD); r(13, 3, 3, 3, STEEL); r(14, 3, 1, 1, a); },
    hammer: (r, a) => { r(14, 2, 1, 11, WOOD); r(12, 0, 5, 3, STEEL); r(12, 0, 5, 1, a); },
    halberd: (r, a) => { r(15, 1, 1, 12, WOOD); r(16, 1, 2, 3, STEEL); r(14, 2, 1, 2, STEEL_D); r(15, 0, 1, 1, a); },
    bow: (r, a) => { r(16, 3, 1, 1, WOOD); r(17, 4, 1, 6, WOOD); r(16, 10, 1, 1, WOOD); r(15, 4, 1, 6, '#d8d8d8'); r(17, 6, 1, 1, a); },
    crossbow: (r, a) => { r(12, 8, 5, 2, WOOD); r(16, 5, 1, 8, STEEL_D); r(13, 7, 3, 1, '#d8d8d8'); r(12, 8, 1, 1, a); },
    wand: (r, a) => { r(14, 6, 1, 6, WOOD); r(14, 4, 1, 2, a); r(13, 5, 1, 1, a); },
    staff: (r, a) => { r(15, 2, 1, 11, WOOD); r(14, 0, 3, 3, a); r(15, 1, 1, 1, '#fff'); },
    scepter: (r, a) => { r(14, 5, 1, 7, '#c8a838'); r(13, 3, 3, 3, '#e8cc50'); r(14, 4, 1, 1, a); },
  };
  function build(p, frame) {
    const race = p.race, eq = p.eq, c = document.createElement('canvas'); c.width = 18; c.height = 14;
    const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const bx = race === 'orc' ? 5 : race === 'elf' ? 7 : 6, bw = race === 'orc' ? 8 : race === 'elf' ? 4 : 6;
    const col = (it, def) => (it && it.atype ? AT[it.atype] : def), skin = SKIN[race], sd = SKIN_D[race];
    const tun = col(eq.chest, TUNIC[race]), pants = col(eq.pants, [PANTS[race], '#241c18']), boots = col(eq.boots, ['#3a2a1c', '#241a10']);
    const leg = frame === 1 ? [-1, 0] : frame === 2 ? [0, -1] : [0, 0];
    [bx, bx + bw - 2].forEach((lx, i) => { const o = leg[i]; R(lx, 11 + o, 2, 2, pants[0]); R(lx, 11 + o, 1, 2, pants[1]); R(lx - 0, 13 + o, 2, 1, boots[0]); if (eq.boots && eq.boots.rar >= 3) R(lx, 13 + o, 1, 1, rc(eq.boots)); });
    // torso
    R(bx, 6, bw, 5, tun[0]); R(bx + bw - 1, 6, 1, 4, tun[1]); R(bx, 9, bw, 1, tun[1]);
    const ct = eq.chest && eq.chest.atype;
    if (ct === 'cloth') R(bx - 1, 10, bw + 2, 2, tun[0]);
    if (ct === 'mail') for (let i = 0; i < bw; i += 2) for (let j = 7; j < 10; j += 2) R(bx + i, j, 1, 1, tun[1]);
    if (ct === 'plate') { R(bx + 1, 6, bw - 2, 3, tun[0]); R(bx + 1, 6, bw - 2, 1, AT.plate[1]); R(bx + (bw >> 1) - 1, 7, 2, 1, tun[1]); }
    if (ct === 'leather') { R(bx + 1, 7, 1, 3, tun[1]); R(bx + bw - 2, 7, 1, 3, tun[1]); }
    R(bx, 10, bw, 1, '#2a1c10');
    if (eq.chest && eq.chest.rar >= 2) R(bx + (bw >> 1), 8, 1, 2, rc(eq.chest));
    // arms
    const sleeve = eq.chest ? tun[0] : skin;
    R(bx - 1, 7, 1, 3, sleeve); R(bx + bw, 7, 1, 3, sleeve); R(bx - 1, 10, 1, 1, skin); R(bx + bw, 10, 1, 1, skin);
    if (eq.shoulder) { const s = AT[eq.shoulder.atype] || AT.leather; R(bx - 2, 6, 2, 2, s[0]); R(bx + bw, 6, 2, 2, s[0]); R(bx - 2, 6, 2, 1, s[1]); R(bx + bw, 6, 2, 1, s[1]); if (eq.shoulder.rar >= 3) { R(bx - 2, 7, 1, 1, rc(eq.shoulder)); R(bx + bw + 1, 7, 1, 1, rc(eq.shoulder)); } }
    // head
    R(6, 1, 6, 5, skin); R(6, 5, 6, 1, sd); R(7, 3, 1, 1, DARK); R(10, 3, 1, 1, DARK);
    if (race === 'orc') { R(6, 2, 6, 1, sd); R(6, 5, 1, 1, '#f0ead0'); R(11, 5, 1, 1, '#f0ead0'); R(8, 0, 2, 1, HAIR.orc); }
    else if (race === 'elf') { R(5, 3, 1, 1, skin); R(4, 2, 1, 1, skin); R(12, 3, 1, 1, skin); R(13, 2, 1, 1, skin); R(6, 0, 6, 2, HAIR.elf); R(5, 2, 1, 4, HAIR.elf); R(12, 2, 1, 4, HAIR.elf); }
    else { R(6, 0, 6, 2, HAIR.human); R(6, 2, 1, 1, HAIR.human); R(11, 2, 1, 1, HAIR.human); }
    if (eq.helm) {
      const h = AT[eq.helm.atype] || AT.leather, t = eq.helm.atype;
      if (t === 'plate') { R(5, 0, 8, 4, h[0]); R(7, 3, 4, 1, DARK); R(8, 0, 2, 1, h[1]); R(5, 4, 1, 2, h[0]); R(12, 4, 1, 2, h[0]); }
      else if (t === 'mail') { R(5, 0, 8, 3, h[0]); R(5, 3, 1, 3, h[0]); R(12, 3, 1, 3, h[0]); R(6, 0, 6, 1, h[1]); }
      else if (t === 'cloth') { R(5, 0, 8, 3, h[0]); R(5, 3, 1, 3, h[0]); R(12, 3, 1, 3, h[0]); R(8, 0, 2, 1, h[1]); }
      else { R(5, 0, 8, 2, h[0]); R(5, 2, 1, 2, h[0]); R(12, 2, 1, 2, h[0]); R(6, 0, 6, 1, h[1]); }
      if (eq.helm.rar >= 3) R(8, 0, 2, 1, rc(eq.helm));
    }
    if (eq.amulet) { R(8, 6, 2, 1, '#c8a838'); R(9, 7, 1, 1, rc(eq.amulet)); }
    if (eq.artifact) { R(1, 1, 2, 2, rc(eq.artifact)); R(1, 1, 1, 1, '#fff'); }
    // off hand (left side)
    const off = eq.off;
    if (off) {
      if (off.kind === 'shield') { const s = AT[off.atype] || AT.mail; R(1, 6, 4, 6, DARK); R(2, 7, 2, 4, s[0]); R(1, 6, 4, 1, s[1]); R(2, 8, 2, 1, rc(off)); }
      else if (off.kind === 'tome') { R(2, 7, 3, 4, '#3a5aa0'); R(2, 7, 1, 4, '#243a70'); R(3, 8, 2, 1, '#e8e0c0'); R(3, 9, 1, 1, rc(off)); }
      else if (off.kind === 'relic') { R(2, 6, 3, 3, '#c8b860'); R(3, 7, 1, 1, rc(off)); R(3, 9, 1, 3, '#a89040'); }
      else if (WD[off.kind]) WD[off.kind]((x, y, w, h, cl) => R(18 - x - w, y, w, h, cl), rc(off));
    }
    // main hand (right side)
    const m = eq.main; if (m && WD[m.kind]) WD[m.kind](R, rc(m));
    return OW.epx(c);
  }
  // p = player, frame 0 idle / 1,2 walk
  OW.playerSprite = (p, frame) => {
    const e = p.eq, key = p.race + '|' + ['helm', 'shoulder', 'chest', 'pants', 'boots', 'amulet', 'artifact', 'main', 'off'].map((s) => (e[s] ? (e[s].atype || e[s].kind) + e[s].rar : '-')).join('.') + '|' + frame;
    let c = cache.get(key); if (c) return c;
    if (cache.size > 80) cache.clear();
    c = build(p, frame); cache.set(key, c); return c;
  };
})();
