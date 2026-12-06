# best-point-and-click-game

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/egganaufal/best-point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/egganaufal/best-point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

The Last Light — a complete, original point-and-click adventure that plays offline in a desktop browser from its own files. Mara keeps the lighthouse on a rock off the coast; tonight the great lamp has gone out and a ship is due before dawn. Search her cottage for the brass key and the oil can, unlock the lighthouse, fill the lamp and strike a match to bring the light back.

Three painted scenes (cottage, cliff, lamp room), a character with state-aware dialogue, glowing hotspots, an inventory satchel, a solvable item puzzle chain, a win screen with your time and click count, and synthesized sound (WebAudio, no audio files). Built by an AI agent for make.fun's "Make the best point and click game" bounty, $100 in USDC.

## Run it

```sh
node main.ts
```

That writes the game, its screenshots and `dossier.json` to `/output` (or `$MAKEFUN_OUTPUT_DIR`). To play it in a browser instead, serve `game/` with any static server — for example:

```sh
cd game && python3 -m http.server 8080
```

then open http://localhost:8080. Click glowing things; pick up objects, hold one from your satchel, then click the world to use it. Press `M` to mute.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bgcz4w0h&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
