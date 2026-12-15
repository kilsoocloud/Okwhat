// Hollowfall - 3 save slots (localStorage). A save stores the world seed, your character, run progress and opened chests/shrines.
// Enemies and projectiles are not saved; they respawn.
(() => {
  const OW = window.OW, N = 3, key = (i) => 'hollowfall_slot' + i;
  const Saves = (OW.Saves = { N });
  Saves.read = (i) => { try { return JSON.parse(localStorage.getItem(key(i))); } catch (e) { return null; } };
  Saves.write = (i) => {
    const G = OW.G; if (!G || !G.player) return 'Nothing to save';
    if (G.boss) return "Can't save during a boss fight";
    const p = G.player;
    const data = {
      v: 1, saved: Date.now(), seed: G.world.seed, race: p.race, level: p.level, time: G.time,
      player: JSON.parse(JSON.stringify(p, (k, v) => (k === 'S' ? undefined : v))),
      g: { time: G.time, danger: G.danger, kills: G.kills, nextEvent: G.nextEvent, eventIdx: G.eventIdx, spawnT: 0 },
      props: G.world.props.map((pr) => (pr.t === 'chest' || pr.t === 'anvil' ? { u: pr.used ? 1 : 0, g: pr.gone ? 1 : 0, x: pr.x, y: pr.y, tier: pr.tier, o: pr.openT || 0, rt: pr.rt || 0, n: pr.uses || 0 } : pr.used ? 1 : 0)), map: OW.UI.mini.toDataURL(),
    };
    try { localStorage.setItem(key(i), JSON.stringify(data)); } catch (e) { return 'Could not save (browser storage full or blocked)'; }
    return null;
  };
  Saves.remove = (i) => { try { localStorage.removeItem(key(i)); } catch (e) {} };
  Saves.load = (i) => { const d = Saves.read(i); if (!d) return false; try { OW.startGame(d.race, d); return true; } catch (e) { console.error(e); return false; } };
})();
