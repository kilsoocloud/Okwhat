// Hollowfall - UI: intro, race select, HUD, inventory, attributes, forge
(function () {
  const OW = window.OW, $ = (s) => document.querySelector(s);
  const UI = (OW.UI = { invDirty: true, forge: [null, null], mini: null });
  const EQ_LAYOUT = [['helm', 0], ['amulet', 0], ['shoulder', 0], ['chest', 0], ['main', 0], ['off', 0], ['pants', 0], ['boots', 0], ['artifact', 0], ['ring', 0], ['ring', 1], ['ring', 2], ['ring', 3]];
  const SLOT_LABEL = { helm: 'Helm', amulet: 'Amulet', shoulder: 'Shoulders', chest: 'Chest', main: 'Main Hand', off: 'Off Hand', pants: 'Pants', boots: 'Boots', artifact: 'Artifact', ring: 'Ring' };

  OW.msg = (text, col) => {
    const box = $('#msgs'); if (!box) return;
    const d = document.createElement('div'); d.textContent = text; d.style.color = col || '#fff'; box.appendChild(d);
    while (box.children.length > 5) box.firstChild.remove();
    setTimeout(() => d.remove(), 4500);
  };
  let hintT = 0;
  OW.hint = (text) => { const h = $('#hint'); h.textContent = text; h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => (h.style.opacity = 0), 1600); };

  // XP gain feed under the XP bar (kills within 0.7s merge into one line)
  OW.xpFeed = (amt, mult) => {
    const box = document.getElementById('xpfeed'); if (!box) return; const now = performance.now(), last = box.lastChild;
    if (last && now - last._t < 700 && (last._m > 1) === (mult > 1)) { last._a += amt; last._t = now; last._m = Math.max(last._m, mult); last.textContent = '+' + OW.fmt(last._a) + ' xp' + (last._m > 1 ? ' x' + last._m : ''); last.style.animation = 'none'; void last.offsetWidth; last.style.animation = ''; return; }
    const d = document.createElement('div'); d._a = amt; d._t = now; d._m = mult; d.className = mult > 1 ? 'xf big' : 'xf'; d.textContent = '+' + OW.fmt(amt) + ' xp' + (mult > 1 ? ' x' + mult : '');
    box.appendChild(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), 1700);
  };
  UI.init = () => {
    $('#hud').innerHTML = `
    <div id="bars">
      <div class="lvl">✠ <span id="lvl">Lv 1</span> <span id="pts"></span></div>
      <div class="bar hp" data-i="♥"><i id="b-hp"></i><b id="t-hp"></b></div>
      <div class="bar mp" data-i="✦"><i id="b-mp"></i><b id="t-mp"></b></div>
      <div class="bar fa" data-i="✚"><i id="b-fa"></i><b id="t-fa"></b></div>
      <div class="bar st" data-i="⚔"><i id="b-st"></i><b id="t-st"></b></div>
      <div class="bar xp" data-i="✧"><i id="b-xp"></i><b id="t-xp"></b></div><div id="xpfeed"></div>
      <div id="buffs"></div>
    </div>
    <div id="clock"><div id="time">0:00</div><div id="next"></div></div>
    <div id="boss" class="hidden"><div id="bname"></div><div class="bar bh"><i id="b-bh"></i><i id="b-bs"></i></div><div id="binfo"></div></div>
    <div id="msgs"></div><div id="hint"></div><div id="prompt"></div>
    <div id="side"><div id="miniwrap"><canvas id="mini" width="120" height="120"></canvas><i class="mk n">✠</i><i class="mk e">◆</i><i class="mk s">✠</i><i class="mk w">◆</i></div><div id="biome"></div></div>
    <div id="abil"></div>
    <div id="blind" class="hidden"></div>`;
  };
  UI.showIntro = () => {
    $('#screen').className = ''; $('#screen').innerHTML = `
    <div class="card wide"><h1>HOLLOWFALL</h1><h2>Survive the dark. Grow stronger. Everything else is trying to kill you.</h2>
    <div class="two">
      <div><h3>Controls</h3><ul class="keys">
        <li><kbd>W A S D</kbd> Move</li><li><kbd>Shift</kbd> Sprint (stamina)</li><li><kbd>Space</kbd> Dodge roll (stamina, brief invulnerability)</li>
        <li><kbd>Mouse</kbd> Aim · <kbd>Left click</kbd> Attack (hold)</li><li><kbd>Q</kbd> / <kbd>Right click</kbd> Weapon ability 1</li>
        <li><kbd>E</kbd> Weapon ability 2 (depends on your weapon: melee / bow / magic / holy)</li><li><kbd>C</kbd> Off-hand ability (shield, tome, relic, wand, scepter or 1H weapon)</li><li><kbd>R</kbd> Race ability</li><li><kbd>F</kbd> Interact: chests, shrines, altars</li>
        <li><kbd>Tab</kbd> Inventory &amp; equipment (pauses)</li><li><kbd>P</kbd> Attributes &amp; stats</li><li><kbd>M</kbd> Map · <kbd>Esc</kbd> Pause</li></ul></div>
      <div><h3>How it works</h3><ul class="tips">
        <li>Enemies grow stronger the <b>longer you survive</b> — not with your level.</li>
        <li><span style="color:#ffd820">Yellow-outlined elites</span> arrive every 5 minutes; <span style="color:#30e0ff">cyan-outlined bosses</span> every 10. Both drop much more XP and loot.</li>
        <li>Each level gives <b>3 attribute points</b> — spend them in the inventory screen (Tab).</li>
        <li>Hover any item or attribute for a tooltip. Click an item to equip it, right-click to discard.</li>
        <li>Explore: chests, shrines (temporary buffs), altars and secrets (permanent buffs).</li>
        <li>If you die, you start over.</li></ul></div>
    </div><button class="btn" id="go">Choose your race ▸</button></div>`;
    $('#go').onclick = UI.showRace;
  };
  UI.showRace = () => {
    const st = (r) => OW.ATTRS.map((k) => `<span style="color:${OW.ATTR[k].color}">${OW.ATTR[k].name.slice(0, 3).toUpperCase()} ${r.base[k]}</span>`).join(' · ');
    let best = ''; try { best = localStorage.getItem('hollowfall_best'); } catch (e) {}
    $('#screen').innerHTML = `<div class="card wide"><h1>Choose your race</h1>${best ? `<h2>Best survival: ${OW.time(+best)}</h2>` : ''}<div class="races">` +
      Object.entries(OW.RACES).map(([id, r]) => `<div class="race" data-r="${id}"><h3 style="color:${r.color}">${r.name}</h3><p>${r.blurb}</p><div class="rs">${st(r)}</div>
      <p class="dim">Move speed ×${r.speed} · Health ×${r.hpMul}</p>
      <p class="ab"><b>${r.ability ? r.ability.name + ' [R]' : r.passive.name}</b><br>${r.ability ? r.ability.desc : r.passive.desc}</p>
      <button class="btn">Play ${r.name}</button></div>`).join('') + `</div></div>`;
    document.querySelectorAll('.race').forEach((el) => (el.onclick = () => OW.startGame(el.dataset.r)));
  };
  UI.hideScreen = () => { $('#screen').className = 'hidden'; $('#screen').innerHTML = ''; };
  UI.showDeath = (G) => {
    const p = G.player; let best = 0;
    try { best = +localStorage.getItem('hollowfall_best') || 0; if (G.time > best) { best = G.time; localStorage.setItem('hollowfall_best', Math.floor(G.time)); } } catch (e) {}
    $('#screen').className = ''; $('#screen').innerHTML = `<div class="card"><h1 class="red">YOU DIED</h1>
    <div class="sum"><div>Survived <b>${OW.time(G.time)}</b></div><div>Level <b>${p.level}</b></div><div>Monsters slain <b>${p.kills}</b></div><div>Bosses defeated <b>${p.bossKills}</b></div><div class="dim">Best: ${OW.time(best)}</div></div>
    <button class="btn" id="again">Try again ▸</button></div>`;
    $('#again').onclick = UI.showRace;
  };
  UI.showBlessing = () => {
    const p = OW.G.player, kind = (p.pendAbil || 0) > 0 ? 'abil' : (p.pendPas || 0) > 0 ? 'pas' : null;
    if (!kind) { UI.hideScreen(); OW.G.state = 'play'; return; }
    let offers = OW.blessOffers(p, kind, 4);
    if (!offers.length) { if (kind === 'abil') p.pendAbil--; else p.pendPas--; UI.showBlessing(); return; }
    const ik = (o) => { const b = OW.blessInfo(o.kind, o.id); return OW.abilIcon(b.key || o.id); };
    $('#screen').className = ''; $('#screen').innerHTML = `<div class="card wide"><h1>${kind === 'abil' ? 'Ability Blessing' : 'Passive Blessing'}</h1><h2>${kind === 'abil' ? 'Choose an ability (max ' + OW.MAX_ABIL + ', level up to ' + OW.MAX_ABIL_LV + ')' : 'Choose a passive (max level ' + OW.MAX_PAS_LV + ')'}</h2><div class="races b4">` +
      offers.map((o, i) => { const b = OW.blessInfo(o.kind, o.id), T = OW.TIERS[o.tier]; return `<div class="race" data-b="${i}" style="border-color:${T.col}"><h3 style="color:${T.col}">${b.name}</h3><p class="dim"><img src="${ik(o)}" style="width:2.4em;vertical-align:middle"> ${T.name} · ${o.isNew ? 'NEW' : 'Lv ' + (o.lv - 1) + ' → ' + o.lv}</p><p class="ab"><b>${OW.blessDesc(o.kind, o.id, o.lv, o.tier)}</b></p><button class="btn">Choose</button></div>`; }).join('') + `</div></div>`;
    document.querySelectorAll('[data-b]').forEach((el) => (el.onclick = () => {
      const o = offers[+el.dataset.b]; OW.takeBless(p, o); if (kind === 'abil') p.pendAbil--; else p.pendPas--;
      OW.sfx('level'); OW.msg('Blessing: ' + OW.blessInfo(o.kind, o.id).name, OW.TIERS[o.tier].col);
      UI.showBlessing();
    }));
  };
  UI.showPause = (msg) => {
    const fmtD = (t) => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const rows = [];
    for (let i = 0; i < OW.Saves.N; i++) {
      const d = OW.Saves.read(i);
      rows.push(`<div class="sv"><b>Slot ${i + 1}</b><span>${d ? `${OW.RACES[d.race].name} · Lv ${d.level} · ${OW.time(d.time)} survived<br><small>${fmtD(d.saved)}</small>` : '<i>Empty</i>'}</span>` +
        `<button class="sbtn" data-a="save" data-i="${i}">${d ? 'Overwrite' : 'Save'}</button><button class="sbtn" data-a="load" data-i="${i}" ${d ? '' : 'disabled'}>Load</button><button class="sbtn" data-a="del" data-i="${i}" ${d ? '' : 'disabled'}>Delete</button></div>`);
    }
    $('#screen').className = ''; $('#screen').innerHTML = `<div class="card"><h1>Paused</h1><p class="dim">Esc to resume · Tab inventory · M map</p>
    <button class="btn" id="resume">Resume</button><div class="svs">${rows.join('')}</div><p class="dim" id="savemsg">${msg || ''}</p>
    <p class="vol"><label>Volume <b id="volv">${Math.round(OW.volume * 100)}%</b><br><input id="vol" type="range" min="0" max="100" step="5" value="${Math.round(OW.volume * 100)}"></label></p>
    <p class="vol"><label>Graphics <select id="gfx"><option value="auto">Auto (adapts to your frame rate)</option><option value="4">High (4x)</option><option value="3">Medium (3x)</option><option value="2">Low (2x, fastest)</option></select></label></p></div>`;
    $('#resume').onclick = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    const gs = $('#gfx'); if (gs) { gs.value = OW.gfx.mode; gs.onchange = () => OW.setGfx(gs.value); }
    const v = $('#vol'); v.oninput = () => { OW.setVolume(v.value / 100); $('#volv').textContent = v.value + '%'; };
    v.onchange = () => { OW.sfx('pickup'); v.blur(); };
    document.querySelectorAll('.sbtn').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.i, a = b.dataset.a, d = OW.Saves.read(i);
      if ((a === 'del' || (a === 'save' && d) || (a === 'load')) && b.dataset.sure !== '1') { // overwrite / delete / load need a second click
        b.dataset.sure = '1'; const old = b.textContent; b.textContent = 'Sure?'; b.classList.add('warn'); setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = old; b.classList.remove('warn'); } }, 2500); return;
      }
      if (a === 'save') { const err = OW.Saves.write(i); UI.showPause(err || `Saved to slot ${i + 1}`); }
      else if (a === 'del') { OW.Saves.remove(i); UI.showPause(`Slot ${i + 1} deleted`); }
      else if (a === 'load') { if (!OW.Saves.load(i)) UI.showPause('Could not load that save'); else OW.sfx('pickup'); }
    }));
  };

  // ---------- HUD ----------
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.style.width = Math.max(0, Math.min(100, v * 100)) + '%'; };
  const txt = (id, t) => { const e = document.getElementById(id); if (e && e.textContent !== t) e.textContent = t; };
  let abilKey = '';
  UI.updateHud = () => {
    const G = OW.G, p = G.player, S = p.S;
    set('b-hp', p.hp / S.maxHp); set('b-mp', p.mana / S.maxMana); set('b-fa', p.faith / S.maxFaith); set('b-st', p.stam / S.maxStam); set('b-xp', p.xp / p.xpNext);
    txt('t-hp', `Health  ${Math.ceil(p.hp)} / ${Math.ceil(S.maxHp)}`); txt('t-mp', `Mana  ${Math.floor(p.mana)} / ${Math.floor(S.maxMana)}`); txt('t-fa', `Faith  ${Math.floor(p.faith)} / ${Math.floor(S.maxFaith)}`);
    txt('t-st', `Stamina  ${Math.floor(p.stam)} / ${Math.floor(S.maxStam)}`); txt('t-xp', `XP  ${OW.fmt(p.xp)} / ${OW.fmt(p.xpNext)}`);
    txt('lvl', `Lv ${p.level} ${OW.RACES[p.race].name}`); txt('pts', p.points ? `+${p.points} pts [P]` : '');
    txt('time', OW.time(G.time));
    const nx = G.nextEvent - G.time, k = G.eventIdx + 1;
    txt('next', `Danger ${G.danger} · ${k % 2 === 0 ? 'Boss' : 'Elites'} in ${OW.time(nx)}`);
    const b = G.boss, bb = $('#boss');
    if (b) {
      bb.className = ''; txt('bname', b.name + (b.enraged ? ' — ENRAGED' : '') + (b.berserk ? ' — BERSERK' : ''));
      set('b-bh', b.hp / b.maxHp); set('b-bs', b.shield > 0 ? b.shield / b.maxHp : 0);
      txt('binfo', (b.castT > 0 && b.cast ? '⚔ ' + b.cast + ' · ' : '') + (b.berserk ? '' : `Berserk in ${OW.time(Math.max(0, b.bd.berserk - b.fight))}`));
      bb.classList.toggle('rage', b.enraged);
    } else bb.className = 'hidden';
    const R = OW.RACES[p.race];
    const cdTxt = (t) => (t > 0 ? Math.ceil(t) + 's' : 'RDY');
    const slots = p.bl.abil.slice(0, 4).map((e, i) => { const d = OW.blessInfo('abil', e.id), c = Math.round(OW.abilityCost(p, d)), cd = p.cd[e.id] || 0; return { k: OW.ABIL_KEYS[i], d, e, c, cd, ok: p[d.res] >= c }; });
    const key = [...slots.map((s) => s.d.name + s.e.lv + s.c + Math.ceil(s.cd * 2) + s.ok), Math.ceil(p.rab.cd), Math.ceil(p.rab.t), p.buffs.map((x) => x.id + Math.ceil(x.t)).join()].join('|');
    if (key !== abilKey) {
      abilKey = key;
      const resName = { stam: 'stamina', mana: 'mana', faith: 'faith' };
      $('#abil').innerHTML = slots.map((s) => `<div class="ab ${s.cd > 0 ? 'cd' : s.ok ? '' : 'dis'}"><span class="ai"><img src="${OW.abilIcon(s.d.key || s.d.id)}"><kbd>${s.k}</kbd></span><span class="at" style="color:${OW.TIERS[s.e.tier].col}">${s.d.name} ${s.e.lv}<br>${s.cd > 0 ? cdTxt(s.cd) : s.c + ' ' + resName[s.d.res]}</span></div>`).join('') + 
        (R.ability ? `<div class="ab ${p.rab.cd > 0 ? 'cd' : 'on'}"><span class="ai"><img src="${OW.abilIcon(R.ability.name === 'Bloodlust' ? 'bloodlust' : 'ascend')}"><kbd>R</kbd></span><span class="at">${R.ability.name}<br>${p.rab.t > 0 ? 'ACTIVE ' + Math.ceil(p.rab.t) + 's' : cdTxt(p.rab.cd)}</span></div>` : `<div class="ab on"><span class="ai"><img src="${OW.abilIcon('lineage')}"></span><span class="at">Arcane Lineage<br>+${Math.round(S.elfPct)}% mana regen</span></div>`);
      $('#buffs').innerHTML = p.buffs.map((x) => `<span style="border-color:${x.col}">${x.name} ${Math.ceil(x.t)}s</span>`).join('') + (p.harvest ? `<span>Souls ×${p.harvest}</span>` : '');
    }
    $('#blind').className = G.blind > 0 ? '' : 'hidden';
  };
  // item drops on the minimap: colour = rarity, size/pulse grow with tier, Epic+ pinned to the edge when off-screen
  function miniDrops(g, c, px, py, sc, big) {
    const now = performance.now() / 1000, list = OW.G.drops.slice().sort((a, b) => a.item.rar - b.item.rar);
    for (const d of list) {
      const r = d.item.rar, R = OW.RARITIES[r];
      let x = big ? d.x / 16 * sc : (d.x / 16 - px) * sc + c.width / 2, y = big ? d.y / 16 * sc : (d.y / 16 - py) * sc + c.height / 2;
      const sz = 2 + Math.min(r, 6) * 0.6 + (r >= 7 ? 1 : 0), m = sz / 2 + 1;
      if (big) { if (x < m || y < m || x > c.width - m || y > c.height - m) { if (r < 3) continue; x = OW.clamp(x, m, c.width - m); y = OW.clamp(y, m, c.height - m); } }
      else { const ccx = c.width / 2, ddx = x - ccx, ddy = y - c.height / 2, dd = Math.hypot(ddx, ddy), RR = c.width / 2 - m - 2; if (dd > RR) { if (r < 3) continue; x = ccx + ddx / dd * RR; y = c.height / 2 + ddy / dd * RR; } }
      const pulse = r >= 4 ? 1 + 0.25 * Math.sin(now * (3 + r)) : 1, s = sz * pulse;
      if (r >= 3) { g.globalAlpha = 0.35; g.fillStyle = R.color; g.fillRect(x - s, y - s, s * 2, s * 2); g.globalAlpha = 1; }
      g.fillStyle = '#000'; g.fillRect(x - s / 2 - 1, y - s / 2 - 1, s + 2, s + 2);
      g.fillStyle = r === 8 ? (Math.floor(now * 6) % 2 ? '#fff' : '#9cf') : R.color; g.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }
  UI.drawMini = (big) => {
    const G = OW.G, p = G.player, w = G.world, c = big ? $('#bigmap') : $('#mini'), g = c.getContext('2d');
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    if (big) { g.drawImage(UI.mini, 0, 0, c.width, c.height); const k = c.width / w.W; miniDrops(g, c, 0, 0, k, true); g.fillStyle = '#fff'; g.fillRect(p.x / 16 * k - 2, p.y / 16 * k - 2, 4, 4); if (G.boss) { g.fillStyle = '#f33'; g.fillRect(G.boss.x / 16 * k - 3, G.boss.y / 16 * k - 3, 6, 6); } return; }
    const half = 30, tx = p.x / 16, ty = p.y / 16;
    g.drawImage(UI.mini, tx - half, ty - half, half * 2, half * 2, 0, 0, c.width, c.height);
    miniDrops(g, c, tx, ty, 2, false);
    g.fillStyle = '#fff'; g.fillRect(c.width / 2 - 2, c.height / 2 - 2, 4, 4);
    if (G.boss) { const bx = (G.boss.x / 16 - tx) * 2 + c.width / 2, by = (G.boss.y / 16 - ty) * 2 + c.height / 2; { const ddx = bx - c.width / 2, ddy = by - c.height / 2, dd = Math.hypot(ddx, ddy) || 1, RR = c.width / 2 - 6, k = dd > RR ? RR / dd : 1; g.fillStyle = '#f33'; g.fillRect(c.width / 2 + ddx * k - 2, c.height / 2 + ddy * k - 2, 4, 4); } }
    txt('biome', w.biomeAt(p.x, p.y).name);
  };
  UI.reveal = () => {
    const G = OW.G, p = G.player, g = UI.miniCtx; g.save(); g.beginPath(); g.arc(p.x / 16, p.y / 16, 10, 0, OW.TAU); g.clip(); g.drawImage(G.world.mini, 0, 0); g.restore();
  };
  UI.initMap = () => {
    const c = document.createElement('canvas'); c.width = OW.G.world.W; c.height = OW.G.world.H; UI.mini = c; UI.miniCtx = c.getContext('2d'); UI.reveal();
  };

  // ---------- inventory ----------
  const tip = () => $('#tip');
  function slotHtml(it, attrs, label) {
    const col = it ? OW.RARITIES[it.rar].color : '#3a3150';
    return `<div class="slot ${it && OW.RARITIES[it.rar].anim ? 'abs' : ''}" ${it ? `data-rar="${it.rar}"` : ''} ${attrs} style="border-color:${col};--rc:${col}">${it ? (() => { const u = OW.icon(it), sh = OW.shineOf(it); return `<img src="${u}">` + (sh ? `<i class="sh" style="-webkit-mask-image:url(${u});mask-image:url(${u});--sc:${sh.c};--sd:${sh.d};--so:${sh.o};--sl:${sh.dl}"></i>` : ''); })() : `<span class="lab">${label || ''}</span>`}</div>`;
  }
  UI.renderInv = () => {
    const G = OW.G, p = G.player, S = p.S;
    const eq = EQ_LAYOUT.map(([k, i]) => { const it = k === 'ring' ? p.eq.rings[i] : p.eq[k]; return slotHtml(it, `data-eq="${k}" data-i="${i}"`, SLOT_LABEL[k]); }).join('');
    const attrs = OW.ATTRS.map((k) => {
      const base = S.A[k], a = OW.ATTR[k];
      return `<div class="arow" data-attr="${k}"><span style="color:${a.color}">${a.name}</span><b>${Math.round(base * 10) / 10}</b><span class="pb">${[['1', '+'], ['10', '+10'], ['100', '+100'], ['all', '+All']].map(([n, l]) => `<button class="plus" data-add="${k}" data-n="${n}" ${p.points ? '' : 'disabled'}>${l}</button>`).join('')}</span></div>`;
    }).join('');
    const luck = S.A.luck, c5 = OW.xpChance5(luck);
    const w = p.eq.main || { kind: 'fists', dmg: 3 }; const row = (a, b) => `<div class="srow"><span>${a}</span><b>${b}</b></div>`;
    const stats = [
      row('Health', `${Math.ceil(p.hp)}/${Math.ceil(S.maxHp)}  (+${(S.hpRegen + S.maxHp * 0.002).toFixed(1)}/s)`), row('Armor', `${Math.round(S.armor)} (${Math.round(S.dr * 100)}% reduction${S.drRaw > 0.6 ? ', soft-capped from ' + Math.round(S.drRaw * 100) + '%' : ''})`),
      row('Mana', `${Math.floor(S.maxMana)} (+${S.manaRegen.toFixed(1)}/s)`), row('Faith', `${Math.floor(S.maxFaith)} (+${S.faithRegen.toFixed(1)}/s)`), row('Stamina', `${Math.floor(S.maxStam)} (+${S.stamRegen.toFixed(0)}/s)`),
      row('Move speed', Math.round(S.move)), row('Attack speed', '×' + S.aps.toFixed(2)), row('Weapon dmg', OW.fmt(OW.wepBase(p, w))),
      row('Damage bonus', `+${Math.round(S.dmgPct * 100)}%  (Magic +${Math.round(S.magicPct * 100)}%, Divine +${Math.round(S.divinePct * 100)}%)`),
      row('Loot bonus', `+${Math.round(S.luck * 2)}% Epic+ drop rate`), row('Curse', S.curse ? `<span style="color:#c0306a">+${Math.round(S.curse * 10) / 10}% enemies, health, damage${S.curseLuck > 0 ? ' (' + Math.round(S.curseLuck * 10) / 10 + '% from luck)' : ''}</span>` : 'None'), row('Crit', `${Math.round(S.crit * 100)}% · ×${S.critMult.toFixed(2)}`), row('5x XP chance', Math.round(c5 * 1000) / 10 + '%'), row('XP bonus', `+${Math.round((S.xpMult - 1) * 100)}%`),
      p.bl.abil.length ? row('Abilities', p.bl.abil.map((e) => `<span style="color:${OW.TIERS[e.tier].col}">${OW.blessInfo('abil', e.id).name} ${e.lv}</span>`).join(', ')) : '',
      p.bl.pas.length ? row('Passives', p.bl.pas.map((e) => `<span style="color:${OW.TIERS[e.tier].col}" title="${OW.blessDesc('pas', e.id, e.lv, e.tier)}">${OW.blessInfo('pas', e.id).name} ${e.lv}</span>`).join(', ')) : '',
      S.cdr ? row('Cooldown reduction', Math.round(S.cdr * 100) + '%') : '',
      p.race === 'elf' ? row('Mana regen bonus', `+${Math.round(S.elfPct)}%`) : '',
    ].join('');
    const inv = p.inv.map((it, i) => slotHtml(it, `data-inv="${i}"`)).join('');
    const used = p.inv.filter(Boolean).length, ad = p.autoDiscard < 0 ? 'Off' : 'up to ' + OW.RARITIES[p.autoDiscard].name;
    const fs = (i) => slotHtml(UI.forge[i], `data-forge="${i}"`, 'Mythic Leg.');
    const tab = UI.invTab || 'inv';
    const tabs = `<div class="tabs"><button class="tabb ${tab === 'inv' ? 'on' : ''}" data-tab="inv">Inventory <kbd>Tab</kbd></button><button class="tabb ${tab === 'attr' ? 'on' : ''}" data-tab="attr">Attributes${p.points ? ` <em class="pnt">${p.points}</em>` : ''} <kbd>P</kbd></button></div>`;
    const portrait = `<img class="portrait" src="${OW.playerBody(p, 's', 0).toDataURL()}">`;
    const invPanel = `<div class="panel two">
      <div class="col"><h3>Equipment</h3><div class="eqwrap"><div class="eqgrid">${eq}</div>${portrait}</div><p class="dim">Click equipped item to unequip.<br>Two-handed weapons use both hands.</p></div>
      <div class="col"><h3>Inventory ${used}/${OW.INV_SIZE} <button class="sm" id="sort">Sort</button> <button class="sm" id="adis">Auto-discard: ${ad}</button> <button class="sm tonly" id="fmode">${UI.forgeMode ? 'Forge: ON' : 'Forge: off'}</button></h3><div class="grid">${inv}</div>
        <h3>Absolute Forge</h3><div class="forge">${fs(0)}<span>+</span>${fs(1)}<button class="sm" id="forge">Forge</button></div>
        <p class="dim">Shift+click two Mythic Legendary items (same slot) to forge an Absolute item. Click: equip · Right-click: discard.</p></div></div>`;
    const as = (i) => slotHtml(UI.forge[i], `data-forge="${i}"`, 'Item');
    const uses = UI.anvil ? 2 - (UI.anvil.uses || 0) : 0;
    const anvPanel = `<div class="panel two"><div class="col"><h3>Anvil <em>${uses} upgrade${uses === 1 ? '' : 's'} left</em></h3><div class="forge">${as(0)}<span>+</span>${as(1)}<span>+</span>${as(2)}<button class="sm" id="anvil">Upgrade</button></div><p class="dim">Click three items of the same tier to combine them into one item a tier higher (item level = the highest used). After two upgrades the anvil vanishes and appears elsewhere. Mythic Legendary items can only be forged into Absolute.</p></div><div class="col"><h3>Inventory ${used}/${OW.INV_SIZE}</h3><div class="grid">${inv}</div></div></div>`;
    const attrPanel = `<div class="panel two"><div class="col"><h3>Attributes <em>${p.points} point${p.points === 1 ? '' : 's'}</em></h3>${attrs}</div><div class="col"><h3>Stats</h3>${stats}</div></div>`;
    $('#inv').innerHTML = `<div class="invwrap">${tabs}${tab === 'inv' ? invPanel : tab === 'anvil' ? anvPanel : attrPanel}</div>`;
    UI.invDirty = false;
  };
  UI.openInv = (tab) => { UI.forge = tab === 'anvil' ? [null, null, null] : [null, null]; UI.invTab = tab || 'inv'; UI.renderInv(); $('#inv').className = ''; };
  UI.closeInv = () => { $('#inv').className = 'hidden'; tip().className = 'hidden'; };
  UI.bindInv = () => {
    const inv = $('#inv'), G = () => OW.G;
    const itemOf = (el) => { const p = G().player; if (el.dataset.inv != null) return p.inv[+el.dataset.inv]; if (el.dataset.eq) return el.dataset.eq === 'ring' ? p.eq.rings[+el.dataset.i] : p.eq[el.dataset.eq]; if (el.dataset.forge != null) return UI.forge[+el.dataset.forge]; return null; };
    inv.addEventListener('mouseover', (e) => {
      const el = e.target.closest('[data-inv],[data-eq],[data-forge],[data-attr]'), t = tip(); if (!el) { t.className = 'hidden'; return; }
      if (el.dataset.attr) { const a = OW.ATTR[el.dataset.attr]; t.innerHTML = `<div class="tn" style="color:${a.color}">${a.name}</div><div>${a.desc}</div>`; t.className = ''; return; }
      const it = itemOf(el); if (!it) { t.className = 'hidden'; return; }
      t.innerHTML = OW.tooltip(it, G().player); t.className = '';
    });
    inv.addEventListener('mousemove', (e) => { const t = tip(); t.style.left = Math.min(e.clientX + 14, innerWidth - t.offsetWidth - 6) + 'px'; t.style.top = Math.min(e.clientY + 14, innerHeight - t.offsetHeight - 6) + 'px'; });
    inv.addEventListener('mouseleave', () => (tip().className = 'hidden'));
    const refresh = () => { UI.renderInv(); tip().className = 'hidden'; };
    inv.addEventListener('click', (e) => {
      const p = G().player, t = e.target;
      const tb = t.closest('[data-tab]'); if (tb) { UI.invTab = tb.dataset.tab; refresh(); return; }
      if (t.dataset.add) { const n = t.dataset.n === 'all' ? p.points : Math.min(+t.dataset.n, p.points); if (n > 0) { p.points -= n; p.alloc[t.dataset.add] += n; OW.recalc(p); refresh(); } return; }
      if (t.id === 'sort') { const items = p.inv.filter(Boolean).sort((a, b) => b.rar - a.rar || a.slot.localeCompare(b.slot) || b.ilvl - a.ilvl); p.inv = items.concat(new Array(OW.INV_SIZE - items.length).fill(null)); return refresh(); }
      if (t.id === 'fmode') { UI.forgeMode = !UI.forgeMode; return refresh(); }
      if (t.id === 'adis') { p.autoDiscard = p.autoDiscard >= OW.R_ML ? -1 : p.autoDiscard + 1; OW.G.drops = OW.G.drops.filter((d) => d.item.rar > p.autoDiscard); return refresh(); }
      if (t.id === 'anvil') {
        const items = UI.forge.slice(0, 3), r = OW.anvil(items); if (r.err) { OW.hint(r.err); return; }
        const idx = items.map((x) => p.inv.indexOf(x)); items.forEach((x) => (p.inv[p.inv.indexOf(x)] = null)); p.inv[Math.min(...idx)] = r.item;
        if (UI.anvil) UI.anvil.uses = (UI.anvil.uses || 0) + 1; UI.forge = [null, null, null]; OW.sfx('level'); OW.msg('Upgraded: ' + r.item.name, '#ffd070');
        if (UI.anvil && UI.anvil.uses >= 2) { OW.msg('The anvil crumbles...', '#aaa'); OW.G.state = 'play'; UI.closeInv(); return; } return refresh();
      }
      if (t.id === 'forge') {
        const [a, b] = UI.forge, r = OW.forge(a, b); if (r.err) { OW.hint(r.err); return; }
        p.inv[p.inv.indexOf(a)] = null; p.inv[p.inv.indexOf(b)] = r.item; UI.forge = [null, null]; OW.msg('Forged: ' + r.item.name, '#fff'); return refresh();
      }
      const el = t.closest('[data-inv],[data-eq],[data-forge]'); if (!el) return;
      if (el.dataset.forge != null) { UI.forge[+el.dataset.forge] = null; return refresh(); }
      if (el.dataset.eq) { if (itemOf(el)) { OW.unequip(p, el.dataset.eq === 'ring' ? 'rings' : el.dataset.eq, +el.dataset.i); refresh(); } return; }
      const i = +el.dataset.inv, it = p.inv[i]; if (!it) return;
      if (UI.invTab === 'anvil') { if (UI.forge.includes(it)) return; const s = UI.forge.indexOf(null); if (s < 0) { OW.hint('Anvil is full'); return; } if (it.rar >= OW.R_ML) { OW.hint('Mythic Legendary items cannot be upgraded here'); return; } const f0 = UI.forge.find(Boolean); if (f0 && f0.rar !== it.rar) { OW.hint('Items must be the same tier'); return; } UI.forge[s] = it; return refresh(); }
      if (e.shiftKey || UI.forgeMode) { if (it.rar === OW.R_ML && !UI.forge.includes(it)) { const s = UI.forge[0] ? 1 : 0; UI.forge[s] = it; refresh(); } else OW.hint('Only Mythic Legendary items can be forged'); return; }
      OW.equip(p, i); refresh();
    });
    // touch: long-press an inventory item to discard it
    let lp = null, lpDone = false;
    inv.addEventListener('touchstart', (e) => { const el = e.target.closest('[data-inv]'); lpDone = false; clearTimeout(lp); if (!el) return; lp = setTimeout(() => { lpDone = true; const p = G().player, i = +el.dataset.inv, it = p.inv[i]; if (!it) return; p.inv[i] = null; UI.forge = UI.forge.map((f) => (f === it ? null : f)); UI.renderInv(); tip().className = 'hidden'; }, 600); }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach((n) => inv.addEventListener(n, () => clearTimeout(lp), { passive: true }));
    inv.addEventListener('click', (e) => { if (lpDone) { e.stopImmediatePropagation(); e.preventDefault(); lpDone = false; } }, true);
    inv.addEventListener('contextmenu', (e) => {
      e.preventDefault(); const el = e.target.closest('[data-inv]'); if (!el) return;
      const p = G().player, i = +el.dataset.inv, it = p.inv[i]; if (!it) return;
      p.inv[i] = null; UI.forge = UI.forge.map((f) => (f === it ? null : f)); UI.renderInv(); tip().className = 'hidden';
    });
  };
})();
