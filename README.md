# HELIOS FLATS — 6 Solar Relays · 12 Surveyors · 24 Salt Crystals · Salt Grazer Herds

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Koceng144/best-open-world-game-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Koceng144/best-open-world-game-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world game for the make.fun bounty
[best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000).

Cross a golden-hour hexagonal salt pan on foot or by solar salt-skiff: real
salt hills, rippling turquoise brine basins, an elevated railway trestle
bridge, a living Outpost Plaza with a survey station, striped canopy tents
and turbines, a freighter salvage yard and a canyon waystation. Twelve
named surveyors staff the districts, each with a field quest tracked live
in the HUD (chart brine pools, gather salt crystals, align relays,
discover landmarks); three herds of crystal-backed salt grazers wander
the pool shores, and 24 glowing salt crystals wait along the routes. Six solar relay dishes stand
at six landmarks — Canyon Arch, Freighter Wreck, Brine Basin, Twin Pillars,
Quarry Terrace and Signal Mast. Align each dish at its console and its thick
golden beam fires across the flats to the buttressed Helios Glass Spire
megastructure. Align all six and the spire wakes in a pillar of light.

## Play

Open `game/index.html` in a desktop browser. No network, no build step.

- **WASD** move / drive · **mouse drag** look · **wheel** zoom
- **Shift** sprint / boost (boost is strongest on flat salt, weak in brine)
- **E** mount or leave the salt-skiff · **F** align a relay · **M** world map
- Walk or ride over a salt crystal to collect it; surveyor quests update live

The minimap and world map are drawn live from the same world coordinates as
the 3D scene: brine pools, red mesas, the survey railway ring, relay beams
and the route to the next relay.

## Structure

- `game/src/world/` — golden-hour sky, heightfield salt terrain, landmarks, districts, life (surveyors, grazers, crystals), props
- `game/src/player/` — explorer character, salt-skiff, camera rig
- `game/src/gameplay/` — world state, rail routes, procedural audio
- `game/src/ui/` — HUD with compass strip, minimap, topographic fullscreen world map
- `game/vendor/three.min.js` — vendored Three.js (MIT)
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in program

MIT licensed. All art, names and sounds are original and procedural.
