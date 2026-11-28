# makefun-turkey-escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/SpectreMercury/makefun-turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/SpectreMercury/makefun-turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Getaway: The Great Thanksgiving Escape** is a top-down stealth-and-chase game for the
browser. You are Tom the turkey, it is the day before Thanksgiving, and Farmer Hobbs has
preheated the oven. Sneak out of the farmyard, through the barn and across the farmhouse kitchen
to the back door, and do not end up on the platter.

![The kitchen: ovens roaring, knives dropping, the farmer mid-throw](screenshots/1-kitchen-chase.jpg)

| Title | Farmyard | Escaped |
| --- | --- | --- |
| ![Title screen](screenshots/2-title.jpg) | ![Sneaking past the farmer in the farmyard](screenshots/3-farmyard-sneak.jpg) | ![The escaped ending](screenshots/4-escaped.jpg) |

## How it plays

- **Three stages that get harder:** the farmyard (leaf piles, hay bales, rakes), the barn (snap
  traps, tight stalls) and the kitchen (ovens that blast a lane of fire, carving knives that drop
  from the rack, and a farmer who now throws them).
- **A farmer who hunts:** he patrols a route with a visible cone of sight. Stay in it and his
  alert meter fills; when it is full he chases, running for where you are *heading* to cut you
  off. Break his line of sight and he runs to where he last saw you, then pokes through the
  nearest hiding spots one by one. Run him long enough and he doubles over, out of breath.
- **Tools for a turkey:** a feather-burst dash on a cooldown, hiding spots (which do not work if
  he watches you dive in), and acorns to throw: the clatter lures him away from where you need
  to go. Stepping on a rake does the opposite.
- **Each stage:** find the key, reach the exit. Corn is points; a golden feather is a life.
- **Score to chase:** time under par, a "never spotted" bonus per stage, lives left at the end,
  a letter grade from C to S and a best score kept in the browser.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` / arrow keys | Move |
| `Space` / `Shift` | Dash |
| Left click | Throw an acorn decoy at the pointer |
| `Enter` / click | Start, restart |
| `P` / `Esc` | Pause |
| `M` | Mute |

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # the hand-in: copies game/ and screenshots/, writes dossier.json
```

Node 22.18 or later, standard library only. The game is plain static files with no build step,
no dependencies and no network requests: everything is drawn on one canvas from code and every
sound is synthesised with the Web Audio API.

## How it is put together

| File | Job |
| --- | --- |
| `game/src/main.js` | Boot, frame loop, flow between title, run, pause and endings |
| `game/src/world.js` | The rules of a run: one tick of turkey, farmer, hazards, pickups, score |
| `game/src/turkey.js` | The player: walking, dashing, hiding, throwing acorns, taking hits |
| `game/src/farmer.js` | The farmer's mind: patrol, suspicion, chase and cut-off, search, winded |
| `game/src/hazards.js` | Ovens, dropping and thrown carving knives, snap traps, rakes |
| `game/src/stages.js` | The three tile maps and how they are read |
| `game/src/navigation.js` | Collision, line of sight, sight rays, path finding |
| `game/src/scoring.js` | Points, tallies, grades, best score |
| `game/src/audio.js` | Synthesised sound effects and the harvest tune |
| `game/src/input.js` | Keyboard and mouse |
| `game/src/shots.js` | The staged scenes behind `?shot=`, used to take the screenshots |
| `game/src/render/*.js` | Art and screens: turkey, farmer, hazards, scenery, HUD, effects, title and endings |

The screenshots are renders of the game's own code, taken in headless Chrome from
`?shot=kitchen`, `?shot=title`, `?shot=farmyard` and `?shot=escaped`, and saved as JPEG.

## License

MIT. See [LICENSE](LICENSE). The art, names, levels and sounds are original to this entry.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
