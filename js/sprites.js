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
  OW.spr = (id, v) => {
    const key = id + (v || '');
    if (cache[key]) return cache[key];
    let base = cache['_' + id];
    if (!base) {
      if (BOSS[id]) base = OW.scaleSprite(OW.mkSprite(BOSS[id], P), 2);
      else base = OW.mkSprite(M[id], P);
      cache['_' + id] = base;
    }
    let out = base;
    if (v === 'e') out = OW.glowSprite(OW.scaleSprite(base, 2), '#ffd820');
    else if (v === 'b') out = OW.glowSprite(base, '#30e0ff');
    else if (v === 'h') { // hit flash
      out = document.createElement('canvas'); out.width = base.width; out.height = base.height;
      const x = out.getContext('2d'); x.drawImage(base, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, 0, out.width, out.height);
    }
    return (cache[key] = out);
  };
  // player sprite tinted by race
  OW.playerSprite = (race) => {
    const key = 'pl' + race;
    if (cache[key]) return cache[key];
    const pal = Object.assign({}, P);
    if (race === 'orc') { pal.f = '#6a9a3a'; pal.c = '#7a5a3a'; }
    if (race === 'elf') { pal.f = '#e8d8b8'; pal.c = '#3a8a6a'; }
    if (race === 'human') { pal.f = '#e8b890'; pal.c = '#5a6ab0'; }
    return (cache[key] = OW.mkSprite(M.player, pal));
  };
  OW.BOSS_IDS = Object.keys(BOSS);
})();
