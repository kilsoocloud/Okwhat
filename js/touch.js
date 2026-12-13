// Hollowfall - on-screen touch controls (only shown on touch devices: pointer:coarse, or ?touch=1)
(() => {
  const OW = window.OW, inp = OW.inp, stage = document.getElementById('stage');
  const q = new URLSearchParams(location.search).get('touch');
  const on = q === '1' || (q !== '0' && matchMedia('(pointer: coarse)').matches);
  if (!on) return;
  document.body.classList.add('touch'); inp.touch = true;
  const root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = `<div id="zl" class="tz"></div><div id="zr" class="tz"></div>
    <div id="stickL" class="stick"><i></i></div><div id="stickR" class="stick"><i></i></div>
    <button class="tb" id="b-roll" style="right:1em;bottom:1em;width:4.6em;height:4.6em">Roll</button>
    <button class="tb" id="b-q" style="right:6.4em;bottom:1em;width:4.4em;height:4.4em">Q</button>
    <button class="tb" id="b-e" style="right:1.2em;bottom:6.6em;width:4.4em;height:4.4em">E</button>
    <button class="tb" id="b-c" style="right:12.4em;bottom:5.2em;width:3.6em;height:3.6em">C</button>
    <button class="tb" id="b-r" style="right:7em;bottom:6em;width:3.2em;height:3.2em">R</button>
    <button class="tb" id="b-f" style="right:11.6em;bottom:1em;width:3.4em;height:3.4em">Use</button>
    <button class="tb" id="b-run" style="left:1em;bottom:12em;width:3.4em;height:3.4em">Run</button>`;
  const top = document.createElement('div'); top.id = 'tbtn';
  top.innerHTML = `<button data-k="Escape">II</button><button data-k="Tab">Bag</button><button data-k="p">Stats</button><button data-k="m">Map</button>`;
  const scr = document.getElementById('screen');
  stage.insertBefore(root, document.getElementById('inv')); stage.insertBefore(top, scr);
  const rot = document.createElement('div'); rot.id = 'rot'; rot.textContent = 'Rotate your device to landscape'; document.body.appendChild(rot);
  const em = () => parseFloat(getComputedStyle(stage).fontSize) || 12;
  const $ = (s) => root.querySelector(s);

  // floating joysticks: left = move, right = aim + auto-attack while held
  function stick(zone, base, onMove, onEnd) {
    let id = null, ox = 0, oy = 0; const knob = base.firstElementChild;
    const place = (x, y) => { const r = stage.getBoundingClientRect(); base.style.left = x - r.left + 'px'; base.style.top = y - r.top + 'px'; };
    zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); ox = e.clientX; oy = e.clientY; place(ox, oy); base.style.display = 'block'; knob.style.transform = 'translate(-50%,-50%)'; onMove(0, 0, 0); e.preventDefault(); });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return; const R = em() * 3.4; let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
      knob.style.transform = `translate(calc(-50% + ${dx * k}px), calc(-50% + ${dy * k}px))`; onMove(dx / R, dy / R, d / R);
    });
    const end = (e) => { if (e.pointerId !== id) return; id = null; base.style.display = 'none'; onEnd(); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  }
  stick($('#zl'), $('#stickL'), (x, y, m) => { if (m > 0.2) { const l = Math.hypot(x, y) || 1; inp.jx = x / l; inp.jy = y / l; inp.jl = 1; } else inp.jl = 0; }, () => { inp.jl = 0; });
  stick($('#zr'), $('#stickR'), (x, y, m) => { inp.attack = true; inp.aimOn = true; if (m > 0.2) inp.ta = Math.atan2(y, x); }, () => { inp.attack = false; inp.aimOn = false; });

  // buttons
  const press = (el, down, up) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('d'); down(); });
    const end = () => { el.classList.remove('d'); up && up(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  press($('#b-roll'), () => (inp.space = true));
  press($('#b-q'), () => (inp.q = 1), () => (inp.q = 0));
  press($('#b-e'), () => (inp.nova = true));
  press($('#b-c'), () => (inp.off = true));
  press($('#b-r'), () => (inp.race = true));
  press($('#b-f'), () => OW.G && OW.G.state === 'play' && OW.interact());
  press($('#b-run'), () => (inp.shift = 1), () => (inp.shift = 0));
  top.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.k; window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); }));

  // keep visibility / labels in sync with the game
  let lastQ = '', lastE = '', lastC = '';
  setInterval(() => {
    const G = OW.G, play = !!G && G.state === 'play';
    top.classList.toggle('low', !!G && (G.state === 'inv' || G.state === 'map'));
    root.style.display = play ? 'block' : 'none'; top.style.display = G && !document.querySelector('#screen > *') ? 'flex' : 'none';
    if (!play) { inp.jl = 0; inp.attack = false; inp.aimOn = false; inp.q = 0; inp.shift = 0; return; }
    const a = OW.ABIL[OW.abilityGroup(G.player)]; if (a.q.name !== lastQ) { lastQ = a.q.name; $('#b-q').innerHTML = `<small>Q</small><span class="lb">${lastQ}</span>`; } if (a.e.name !== lastE) { lastE = a.e.name; $('#b-e').innerHTML = `<small>E</small><span class="lb">${lastE}</span>`; }
    const oa = OW.offAbility(G.player), on2 = oa ? oa.name : ''; if (on2 !== lastC) { lastC = on2; $('#b-c').innerHTML = `<small>C</small><span class="lb">${on2 || 'Off-hand'}</span>`; } $('#b-c').style.opacity = oa ? 1 : 0.4;
    const R = OW.RACES[G.player.race]; $('#b-r').style.display = R.ability ? 'block' : 'none';
  }, 120);
  addEventListener('contextmenu', (e) => e.preventDefault());
})();
