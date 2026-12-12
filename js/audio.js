// Hollowfall - tiny WebAudio synth for sound effects (no asset files). N toggles mute.
(function () {
  const OW = window.OW;
  let ctx = null, master = null, muted = false, noiseBuf = null; const last = {};
  OW.audioInit = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.22 * OW.volume; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  };
  OW.volume = 1; try { const v = parseFloat(localStorage.getItem('hollowfall_vol')); if (v >= 0 && v <= 1) OW.volume = v; } catch (e) {}
  OW.setVolume = (v) => { OW.volume = Math.max(0, Math.min(1, v)); if (master) master.gain.value = 0.22 * OW.volume; try { localStorage.setItem('hollowfall_vol', OW.volume); } catch (e) {} };
  OW.toggleMute = () => { muted = !muted; OW.msg(muted ? 'Sound off (N)' : 'Sound on (N)', '#aaa'); };
  function tone(f0, f1, dur, type, vol, delay) {
    if (!ctx) return; const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, vol, freq, delay) {
    if (!ctx) return; const t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq || 1500; g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur);
  }
  const arp = (notes, step, type, vol) => notes.forEach((f, i) => tone(f, f, step * 1.6, type || 'square', vol || 0.16, i * step));
  const S = {
    hit: () => { noise(0.07, 0.22, 2200); tone(220, 90, 0.07, 'square', 0.1); },
    crit: () => { noise(0.1, 0.28, 3000); tone(520, 180, 0.12, 'sawtooth', 0.14); },
    hurt: () => { tone(200, 50, 0.25, 'sawtooth', 0.3); noise(0.15, 0.3, 500); },
    kill: () => tone(300, 120, 0.1, 'triangle', 0.1),
    swing: () => noise(0.08, 0.1, 900),
    shoot: () => tone(600, 300, 0.08, 'triangle', 0.1),
    arcane: () => { tone(300, 900, 0.18, 'sine', 0.2); tone(450, 1300, 0.12, 'triangle', 0.08); },
    boom: () => { noise(0.25, 0.3, 300); tone(140, 40, 0.25, 'sawtooth', 0.2); },
    nova: () => { tone(500, 1200, 0.35, 'sine', 0.22); arp([784, 988, 1175], 0.06, 'triangle', 0.1); },
    level: () => arp([523, 659, 784, 1047, 1319], 0.09, 'square', 0.17),
    pickup: () => tone(700, 1000, 0.06, 'square', 0.08),
    chest: () => { arp([330, 392, 523, 659], 0.07, 'triangle', 0.2); noise(0.1, 0.15, 4000, 0.2); },
    shrine: () => { arp([392, 494, 587], 0.1, 'sine', 0.22); },
    boss: () => { tone(90, 50, 1.0, 'sawtooth', 0.35); tone(95, 45, 1.0, 'square', 0.15); },
    bossdown: () => { arp([392, 523, 659, 784, 1047, 1319], 0.1, 'triangle', 0.25); },
    death: () => { tone(300, 40, 1.2, 'sawtooth', 0.3); noise(0.8, 0.2, 400); },
    enrage: () => { tone(200, 80, 0.7, 'sawtooth', 0.3); noise(0.5, 0.25, 700); },
  };
  OW.sfx = (name, arg) => {
    if (!ctx || muted) return;
    const gap = { hit: 45, crit: 60, swing: 70, hurt: 90, kill: 50, pickup: 70, shoot: 60, boom: 60 }[name] || 0, now = performance.now();
    if (now - (last[name] || 0) < gap) return; last[name] = now;
    if (name === 'loot') { // rarer item = longer, higher fanfare
      const r = arg || 3, base = [523, 587, 659, 740, 880, 988][Math.min(5, r - 3)] || 523;
      arp([base, base * 1.25, base * 1.5, base * 2].slice(0, 2 + Math.min(2, r - 3)), 0.08, 'square', 0.2); return;
    }
    if (S[name]) S[name]();
  };
})();
