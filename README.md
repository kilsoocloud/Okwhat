# Hollowfall

A dark, pixelated survival RPG that runs in the browser. Fight endless undead and hellish hordes that grow stronger
the longer you survive (scaling is by **time**, not player level). Elites every 5 minutes, bosses every 10.

**Play:** open `index.html` in a browser (or serve the folder / enable GitHub Pages). No build step.

## Controls
WASD move · Shift sprint · Space dodge roll · Mouse aim, LMB attack · Q / RMB Arcane Bolt · E Holy Nova · R race ability ·
F interact · Tab inventory/attributes (pauses) · M map · Esc pause

## Features
- Races: Orc (Bloodlust), Elf (Arcane Lineage passive), Human (Ascendance)
- 7 attributes, 3 points per level
- Weapons: dagger, short sword, axe, mace, warhammer, great sword, great axe, halberd (melee); bow, crossbow, wand, staff, scepter (ranged)
- Armor classes: cloth (least armor, best offense), leather, mail, plate (most armor, least offense); shields, tomes, relics
- 9 rarities up to Absolute (forge two Mythic Legendary items of the same slot: Shift+click them in the inventory)
- Bosses with multiple abilities, telegraphed hazards, a 30% HP enrage phase and a 150s berserk timer
- Procedural open world: 5 biomes, ruins, roads, bridges, chests, shrines, altars, secrets

## Debug (browser console)
`OW.dbg.give(rarity, kind)`, `OW.dbg.time(seconds)`, `OW.dbg.level(n)`, `OW.dbg.boss(i)`, `OW.dbg.god()`
