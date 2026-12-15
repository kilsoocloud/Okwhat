// Hollowfall - hand-made directional sprite sets (8 directions, optional animation frames).
// Folder layout:  assets/enemies/<id>/<dir>.png               (idle)
//                 assets/enemies/<id>/<anim>/<dir>_<n>.png     (n = 0..frames-1, anim = walk | attack | hurt)
// Register a set below; list animations once their frames exist, e.g.  archer: { anims: { walk: { n: 6, fps: 10 }, attack: { n: 6, fps: 12 } } }
(function () {
  const OW = window.OW;
  const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east']; // clockwise on screen (y down)
  OW.SHEETS = { archer: {}, juggernaut: {}, cavalier: {}, warden: {} };
  const imgs = {}, fx = {};
  const load = (src) => { let im = imgs[src]; if (!im) { im = imgs[src] = new Image(); im.src = src; } return im.complete && im.naturalWidth ? im : null; };
  OW.dirIndex = (ang) => ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  // current frame image for an entity set; falls back to idle when the animation does not exist
  OW.sheetImg = (id, dir, anim, time) => {
    const s = OW.SHEETS[id]; if (!s) return null; const d = DIRS[dir];
    const a = anim && s.anims && s.anims[anim];
    if (a) { const n = Math.floor(time * a.fps) % a.n, im = load(`assets/enemies/${id}/${anim}/${d}_${n}.png`); if (im) return im; }
    return load(`assets/enemies/${id}/${d}.png`);
  };
  // tinted variants (hit flash / elite / boss glow) cached per source image
  OW.sheetVariant = (im, v) => {
    if (!v) return im; fx.m = fx.m || new Map(); let m = fx.m.get(im); if (!m) fx.m.set(im, (m = {}));
    if (m[v]) return m[v];
    if (v === 'h') { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, 0, c.width, c.height); return (m[v] = c); }
    const src = document.createElement('canvas'); src.width = im.naturalWidth; src.height = im.naturalHeight; src.getContext('2d').drawImage(im, 0, 0);
    return (m[v] = OW.glowSprite(src, v === 'b' ? '#30e0ff' : '#ffd820', 1));
  };
})();
