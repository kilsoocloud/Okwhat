// Hollowfall - pixel sprites (procedural maps)
(function () {
  const OW = window.OW, P = OW.PAL;
  const M = {
    zombie: ['..kkkk....', '.kggggk...', '.kgeggk...', '.kggggk...', '..kGGk....', '.kGGGGkk..', 'kgkGGGkgk.', 'k.kGGGk.k.', '..kBBBk...', '..kB.Bk...', '..kk.kk...'],
    skeleton: ['..kkkk....', '.kwwwwk...', '.kwkwkk...', '.kwwwwk...', '..kwwk....', '.kwkwkwk..', 'k.kwkwk.k.', '..kwkwk...', '..kwwwk...', '..kw.wk...', '..kk.kk...'],
    bat: ['k........k', 'kk..kk..kk', 'kPkkPPkkPk', 'kPPPPPPPPk', '.kPPePePk.', '..kPPPPk..', '...kkkk...'],
    ghost: ['...kkkk...', '..ktttttk.', '.kttttttk.', '.kteettek.', '.ktkttktk.', '.kttttttk.', '.kttttttk.', '.kttkttkk.', '..kk.kk...'],
    ghoul: ['..kkkk....', '.kffffk...', '.kfrfrk...', '.kffffk...', '.kkwwwkk..', 'kfkSSSkfk.', 'kfkSSSkfk.', '..kSSSk...', '..kSkSk...', '.kkkkkkk..'],
    archer: ['..kkkk.kk.', '.kwwwwkNk.', '.kwkwkkNk.', '.kwwwwkNk.', '..kwwk.kN.', '.kwkwwkNk.', 'kwkwkwkNk.', '..kwkwkk..', '..kw.wk...', '..kk.kk...'],
    imp: ['k..kkkk..k', 'kk.krrrk.kk', '.kkrrrrkk..', '..krxrxrk..', '..krrrrk...', '.kkkrrrkk..', 'k.krrrrk.k.', '..kr.krk...', '.kk...kk...'],
    wraith: ['..kkkkk...', '.kSSSSSk..', '.kSkeSkek.', '.kSSSSSk..', 'kSSSSSSSk.', 'kSSSPSSSk.', 'kSSSPSSSSk', '.kSSPSSSk.', '..kSkSkSk.', '...k.k.k..'],
    boneknight: ['..kkkkk...', '.kssssck..', '.ksckckk..', '.kssssk...', 'kkSSSSkkk.', 'ksSwSSwSsk', 'ks.SSSS.sk', '..kSSSSk..', '..kSkkSk..', '.kkk..kkk.'],
    hellhound: ['k.k.......', 'krkkkkk...', 'krrxrrkkkk', 'krrrrrrrrk', '.kkrrrrrrk', '..krrrrrrk', '..krkkkrk.', '..krk.krk.', '.kkk..kkk.'],
    necromancer: ['..kkkkk...', '.kPPPPPk..', '.kPkxkPk..', '.kPPPPPk..', 'kPPPpPPPk.', 'kPPpppPPkN', 'kPPPpPPPkN', 'kPPPPPPPkN', 'kPPPPPPPk.', '.kkkkkkkk.'],
    demon: ['k..k...k..k', 'kk.kkkkk.kk', '.kkRrrrRkk.', '..krxrxrk..', '..krrwrrk..', '.kkRRRRRkk.', 'krkRRrRRkrk', 'krkRRrRRkrk', '..kRRkRRk..', '.kkRk.kRkk.'],
    banshee: ['...kkkk...', '..klllllk.', '.klkcllck.', '.kllllllk.', '.kllkkllk.', '.klllllllk', 'kllllllllk', '.kllklllk.', '..kk.k.kk.'],
    golem: ['..kkkkkk..', '.kRRRRRRk.', '.kRxRRxRk.', 'kkRRRRRRkk', 'kRkhhhhkRk', 'kRkhRRhkRk', 'kRkhhhhkRk', 'kkkhRRhkkk', '..khkkhk..', '.kkkk.kkk.'],
    reaper: ['..kkkkk.yy', '.kddddkyk.', '.kdkxkdk..', '.kddddkk..', 'kddddddkk.', 'kddSddddkk', 'kddSdddkSk', '.kddddkk.S', '.kdddddk.S', '..kkkkkk..'],
    bull: ['w........w', 'kw.kkkk.wk', '.kkwwwwkk.', '.kwxwwxwk.', '.kwwwwwwk.', '..kkwwkk..', '.kwwwwwwk.', 'kwk.kk.kwk', 'kk......kk'],
    spider: ['k........k', '.k.kkkk.k.', '..kpxppxk.', 'kkkpppppkk', '..kpppppk.', '.k.kkkk.k.', 'k........k'],
    bomber: ['..kkkkkk..', '.kgggggGk.', 'kgggyggggk', 'kgeggegGgk', 'kggg..gggk', 'kgGgggggGk', '.kgggyggk.', '..kGGGGk..', '..kk..kk..'],
    cultist: ['..kkkkk...', '.kRRRRRk..', 'kRRkkkRRk.', 'kRRkxkRRk.', 'kRRRRRRRk.', 'kRrRRRrRk.', 'kRRRyRRRk.', 'kRRRRRRRk.', 'kRRRRRRRk.', '.kkkkkkk..'],
    pyrefiend: ['...o..o...', '..oyoyoo..', '.koyyyyok.', '.koxkkxok.', '.kooooook.', 'kooyyyyook', '.kooooook.', '..koookk..', '..kk..kk..'],
    cavalier: ['...pp.....', '..kppkkk..', '.kSSSSSSk.', '.kSkxxkSk.', '.kSSSSSSk.', 'kSSSppSSSk', 'kSsSSSSsSk', '.kSSSSSSk.', '.kSSkkSSk.', '.kkk..kkk.'],
    warlock: ['..kkkk..y.', '.kBBBBk.y.', '.kBkcBk.N.', '.kBBBBk.N.', 'kBBbBBBkN.', 'kBBbbBBkN.', 'kBBBBBBk..', 'kBBBBBBk..', '.kkkkkk...'],
    juggernaut: ['...kkkkkk...', '..kSSSSSSk..', '..kSxSSxSk..', '.kkSSwwSSkk.', 'kSSkSSSSkSSk', 'kSsSSssSSsSk', 'kSSkSSSSkSSk', '.kkSSSSSSkk.', '..kSSkkSSk..', '.kkkk..kkkk.'],
    player: ['..kkkk..', '.kffffk.', '.kfkfkk.', '.kffffk.', '..kccck.', '.kcccck.', '.kcccck.', '..kk.kk.'],
  };
  // 16x16 bosses
  const BOSS = {
    colossus: ['....kkkkkkkk....', '...kwwwwwwwwk...', '..kwwwwwwwwwwk..', '..kwkkwwwwkkwk..', '..kwkxwwwwxkwk..', '..kwwwwkkwwwwk..', '...kwwkwwkwwk...', 'kk..kkwwwwkk..kk', 'kwkkkwwwwwwkkkwk', 'kwwkwkwwwwkwkwwk', 'kwwkwkwwwwkwkwwk', '.kkkwkwwwwkwkkk.', '...kwwwkkwwwk...', '...kwwk..kwwk...', '..kwwwk..kwwwk..', '..kkkkk..kkkkk..'],
    lich: ['.....kkkkkk.....', '...kkcccccckk...', '..kPPPPPPPPPPk..', '..kPPkkPPkkPPk..', '..kPPkcPPckPPk..', '...kPPPPPPPPk...', '..kkpPPkkPPpkk..', '.kPPppPPPPppPPk.', 'kPPPppPPPPppPPPk', 'kPkPppPPPPppPkPk', 'kPkPPpPPPPpPPkPk', '.kkPPPPccPPPPkk.', '..kPPPPPPPPPPk..', '..kPPPPPPPPPPk..', '.kPPPPPPPPPPPPk.', '.kkkkkkkkkkkkkk.'],
    warden: ['k...k......k...k', 'kk.kkk....kkk.kk', '.kkkrrkkkkrrkkk.', '..kkrrrrrrrrkk..', '..krrxrrrrxrrk..', '..krrrrwwrrrrk..', '...krrrwwrrrk...', '.kkkRRRRRRRRkkk.', 'kRRkRRrrrrRRkRRk', 'kRRkRRrooorRkRRk', 'kRRkRRrooorRkRRk', 'kkkkRRrrrrRRkkkk', '...kRRRkkRRRk...', '...kRRk..kRRk...', '..kRRRk..kRRRk..', '..kkkkk..kkkkk..'],
    reaper: ['.....kkkkkk.yyy.', '...kkddddddkyyk.', '..kddddddddkyk..', '..kddkkddkkdk...', '..kddkcddckdk.S.', '..kddddddddk..S.', '...kddkkkdk...S.', '..kdddddddddkkS.', '.kddddSddddddkS.', 'kddddSSdddddddkS', 'kdddddSdddddddk.', 'kddddddddddddk..', '.kdddddddddddk..', '..kddkdddkddk...', '...kk.kdk.kk....', '........k.......'],
  };
  const cache = {};
  // lighting pass: rim light on upper-left edges, shade on lower-right edges, vertical gradient and fine grain (f = hd pixels per source cell)
  const lit = (c, f) => {
    const w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, o = new Uint8ClampedArray(d), st = Math.max(1, Math.round(f / 2));
    const edge = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h) return true; const k = (j * w + i) * 4; return o[k + 3] < 128 || (o[k] * 0.3 + o[k + 1] * 0.59 + o[k + 2] * 0.11) < 42; };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4; if (o[k + 3] < 128) continue; const lum = o[k] * 0.3 + o[k + 1] * 0.59 + o[k + 2] * 0.11; if (lum < 42) continue;
      let m = 1.07 - 0.17 * (j / h);
      if (edge(i - st, j - st) || edge(i, j - st)) m += 0.2; else if (edge(i + st, j + st) || edge(i, j + st)) m -= 0.22;
      const nz = (Math.imul(i + 11, 374761393) ^ Math.imul(j + 7, 668265263)) >>> 0; m += ((nz % 1000) / 1000 - 0.5) * 0.1;
      if (lum > 190) m = 1 + (m - 1) * 0.3; // eyes / glows stay bright
      d[k] = Math.min(255, o[k] * m); d[k + 1] = Math.min(255, o[k + 1] * m); d[k + 2] = Math.min(255, o[k + 2] * m);
    }
    x.putImageData(im, 0, 0); return c;
  };
  // Sprites are returned at 2x device resolution (EPX-smoothed); bosses/elites are 4x. World size = width / 2.
  OW.spr = (id, v) => {
    const key = id + (v || '');
    if (cache[key]) return cache[key];
    let hd = cache['_' + id];
    if (!hd) { const m = OW.mkSprite(BOSS[id] || M[id], P); hd = BOSS[id] ? OW.epx(OW.epx(OW.epx(m))) : OW.epx(OW.epx(m)); OW.stylize(hd, BOSS[id] ? 8 : 4, false); cache['_' + id] = hd; }
    let out = hd;
    if (v === 'e') out = OW.glowSprite(OW.epx(hd), '#ffd820', 4);
    else if (v === 'b') out = OW.glowSprite(hd, '#30e0ff', 4);
    else if (v === 'h') {
      out = document.createElement('canvas'); out.width = hd.width; out.height = hd.height;
      const x = out.getContext('2d'); x.drawImage(hd, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, 0, out.width, out.height);
    }
    return (cache[key] = out);
  };
  OW.BOSS_IDS = Object.keys(BOSS);
})();
