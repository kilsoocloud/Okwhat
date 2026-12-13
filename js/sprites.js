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
  // Sprites are returned at 2x device resolution (EPX-smoothed); bosses/elites are 4x. World size = width / 2.
  OW.spr = (id, v) => {
    const key = id + (v || '');
    if (cache[key]) return cache[key];
    let hd = cache['_' + id];
    if (!hd) { const m = OW.mkSprite(BOSS[id] || M[id], P); hd = BOSS[id] ? OW.epx(OW.epx(OW.epx(m))) : OW.epx(OW.epx(m)); cache['_' + id] = hd; }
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
