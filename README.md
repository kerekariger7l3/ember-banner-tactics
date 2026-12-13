# Ember Banner

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/kerekariger7l3/ember-banner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/kerekariger7l3/ember-banner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in the browser. Four heroes of the
Ember Banner — Bram the Knight, Sella the Archer, Odo the Mage and Mira
the Cleric — must cross a river ford and defeat five Ash Raiders who
hold the far bank.

## How to play

- Units act in **initiative order by speed**; the queue on the right
  shows who acts next, with HP.
- On your hero's turn: click a **blue tile** to move (path preview on
  hover), then click a **red-ringed foe** to attack — or attack first.
  Hover a foe to preview damage, hit chance and counterattack.
- Each hero gets **1 move + 1 action** per turn. Instead of attacking,
  use the signature **★ ability**: Bram's shield bash (push + stun),
  Sella's piercing line shot, Odo's 3×3 ember blast (friendly fire!),
  Mira's heal.
- **Terrain matters:** forest gives cover (−2 damage taken, harder to
  hit, move cost 2), hills grant +1 range and damage, the river is
  impassable except at the bridge chokepoint, and the ember shrine
  heals whoever stands on it.
- Defenders counterattack if you strike from inside their range.
- Win by defeating all 5 Ash Raiders; lose if all heroes fall. The
  victory screen reports rounds, damage and survivors.
- Keys: `Space` end turn · `A` ability · `H` help · `M` mute ·
  `R` new battle. Sound is synthesized with WebAudio — no files.

## Layout

```
game/index.html        page shell (1280×480 canvas)
game/src/config.js     layout, colors, terrain table
game/src/random.js     seeded RNG
game/src/map.js        terrain grid, Dijkstra movement ranges
game/src/units.js      hero/raider roster and abilities
game/src/world.js      battle state, initiative, combat, abilities
game/src/ai.js         Ash Raider AI (positioning, target choice)
game/src/input.js      mouse/keyboard, panel buttons
game/src/render.js     board, unit glyphs, panel, screens
game/src/audio.js      synthesized sound effects
game/src/shots.js      screenshot poses (?shot=start|play|end)
game/src/main.js       game loop and turn pacing
main.ts                hand-in: copies game/ + screenshots/, writes dossier
vendor/makefun-game.ts kit dossier builder (unchanged)
```

Open `game/index.html` through any static file server — no build step,
no network requests.

## License

MIT — see [LICENSE](LICENSE).

---
Built for the make.fun bounty "Make the best turn-based tactics game".
