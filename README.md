# Lamplight Pinball Hall

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/caizhaoqing1028-hash/makefun-lamplight-pinball-hall/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/caizhaoqing1028-hash/makefun-lamplight-pinball-hall/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An old pinball hall that lights up at night, with **three original tables** to play in the
desktop browser with keyboard and mouse: **3 tables · 39 missions · 999 seeded challenges**.

![Abyssal Lighthouse in multiball](screenshots/1-cover.jpg)

## The tables

| Table | Theme | Signature shots |
|---|---|---|
| **Abyssal Lighthouse** | A lighthouse on a storm-black reef; an anglerfish the size of a ship below | Lamp and Tide ramps, the Angler Teeth bank guarding the Diving Bell scoop, the Lens spinner |
| **Brass Observatory** | A clockwork observatory at midnight; an orrery circles the mission ladder | Telescope ramp up the middle, Comet ramp, the Orrery bank, the Star Dome scoop, the Gear spinner |
| **Jade Serpent Temple** | A stepped temple in the jungle, carved with a jade serpent | Serpent Head and Serpent Tail ramps that cross, the Mask bank guarding the Jade Altar, the Gong spinner |

Every table has its own layout, rule sheet, colours, rendered hardware and backglass.

## Rules (on every table)

- **Skill shot**: the lit top lane walks while the ball waits; pull the plunger into the gold
  SKILL band of the gauge (soft = right lane, harder = left) to drop into it. 1,000,000 and more for
  each one in a row.
- **Mission ladder**: 13 missions a table. Shoot the scoop to start the next one, then make its shot
  the number of times it asks before the timer runs out. Every fourth mission lights an extra ball;
  clearing the ladder starts the table's **wizard mode**.
- **Lock and multiball**: clear the table's drop bank to light LOCK at the lock ramp; the third locked
  ball starts a three-ball multiball with a ball saver.
- **Jackpots**: in multiball every ramp is lit for the jackpot; collect them all to light the
  **super jackpot** (four jackpots) at the scoop.
- **Playfield multiplier**: every two orbits raise it, up to 5X, for 30 seconds.
- **Combos**: ramps and orbits made within 3.6 seconds chain combos that pay more each link.
- **Ball save, kickback, extra ball, bonus**: a ball saver on every new ball and multiball, a left
  outlane kickback relit by the lanes and targets, and an end-of-ball bonus multiplied by the top lanes.
- **Nudge and tilt**: shove the cabinet with Q, P or Up; overdo it and the DANGER warnings end in TILT.
- **High scores** per table, kept in the browser.
- **Seeded challenges**: on the menu, press Up or Down to switch to a challenge: numbers 1 to 999 each
  deal a table, seven missions and a score to beat. The same number always deals the same challenge.

## Controls

| Action | Keys / mouse |
|---|---|
| Left flipper | Z, Left Shift, Left arrow or left mouse button |
| Right flipper | M, Right Shift, Right arrow or right mouse button |
| Plunger | hold Space, Enter or Down, release to fire |
| Nudge | Q (left), P (right), Up (forward) |
| Menu | Left/Right choose a table or challenge, Up/Down switch mode, Enter play, Esc back |

## How it is built

- `game/` is plain static files with no build step and no network request. Open it with any static
  server (`node serve.ts`, then http://localhost:8080).
- **Physics** (`game/physics`, `game/flippers`, `game/ball`): fixed 120 Hz steps, each split into 8
  substeps so a fast ball never passes through a rail. Circles, capsules and segments with restitution
  and Coulomb friction per material. Flippers are tapered capsules turning at 38 rad/s, and the moving
  surface's velocity goes into the ball. Ramps are tracks the ball rides under the playfield's slope.
- **Shots and rules** (`game/shots`, `game/rules`): one small module per kind of shot and per rule.
- **One layout per table** (`game/tables/<table>/layout.json`): the rails, posts, bumpers, slings,
  targets, lanes, ramps and inserts. The physics builds the table from it, and **Blender renders the
  table's art from the same file** (`art/renderTable.py`), so what you see is exactly what the ball hits.
- **Art**: the hardware layer (steel rails, rubber posts, plastics, bumpers and their shadows) and the
  clear ramps are rendered in Blender from each layout. The three backglass scenes are modelled in
  `art/renderBackglass.py` from primitives and procedural materials. The playfield paintings, inserts,
  lamps, flippers, balls and effects are drawn live on canvas. Nothing is downloaded.
- **Sound**: every effect is synthesised with WebAudio.
- **Tests**: `node tools/physicsSoak.mjs` plays every table for minutes with the attract-mode player
  and checks that no ball leaves the cabinet or sticks. `tools/angleMap.mjs`, `tools/shotMap.mjs`
  and `tools/plungeMap.mjs` map which shots each flipper angle and plunger pull can make.
- **Screenshots**: `node tools/takeShots.mjs` captures the scripted scenes in `shots.json` from the
  running game in headless Chrome.

## Hand-in

`main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json` with the kit's
`vendor/makefun-game.ts`: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed.
