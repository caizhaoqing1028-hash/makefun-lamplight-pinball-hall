# Lamplight Pinball Hall

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/caizhaoqing1028-hash/makefun-lamplight-pinball-hall/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/caizhaoqing1028-hash/makefun-lamplight-pinball-hall/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An old pinball hall that lights up at night, with **five original tables** played in **real 3D** in the
desktop browser with keyboard and mouse: **5 tables · 65 missions · 5 signature rules · 5 video modes · 60 trophies · 999 seeded challenges**.

![Koi Lantern Garden: Lantern Festival, three-ball multiball and a super jackpot](screenshots/1-cover.jpg)

## The tables

Each table is its own place with its own shots, and each plays by a **signature rule** of its own on
top of the shared rule sheet. The signature rule is drawn live on the playfield and shown in the HUD.

| Table | Theme | Signature rule | Shots |
|---|---|---|---|
| **Koi Lantern Garden** | A moonlit water garden; the playfield is the pond | **Lantern Festival**: a spinning **whirlpool disc** in the pond sweeps the ball round; each of the seven L-A-N-T-E-R-N lanterns lit spins it faster; light all seven for 25 s of double scoring, and every 12th whirl a koi leaps for 2,000,000 | Moon Bridge and Waterfall ramps, Lily Pad bank, Moon Gate scoop, Wind Chime spinner |
| **Aurora Glacier** | A glacier under the northern lights | **Avalanche**: an **ice cave magnet** grabs the ball, freezes it, then throws it; the grab starts a 6,000,000 hurry-up that melts away in 20 s, collected at the Summit ramp; orbits spell A-U-R-O-R-A for 30 s of double scoring | Summit and Bobsled ramps, Icicle bank, Snow Lodge scoop, Wind spinner |
| **Jade Serpent Temple** | A stepped temple in the jungle, carved with a jade serpent | **Serpent Figure-Eight**: alternate the crossing Head and Tail ramps within 8 s to grow the serpent; eight segments wake it for 10,000,000 | Serpent Head and Tail ramps, Mask bank, Jade Altar scoop, Gong spinner |
| **Abyssal Lighthouse** | A lighthouse on a storm-black reef; an anglerfish below | **Beam Sweep**: the lamp's beam sweeps across five shots; the lit one pays 3X and lights a letter of B-E-A-M | Lamp and Tide ramps, Angler Teeth bank, Diving Bell scoop, Lens spinner |
| **Brass Observatory** | A clockwork observatory at midnight | **Orrery Alignment**: every shot moves its planet round the orrery; line all five up at the top for the Grand Alignment, 8,000,000 and 30 s of double scoring | Telescope and Comet ramps, Orrery bank, Star Dome scoop, Gear spinner |

Every table has its own layout, rule sheet with 13 missions and a wizard mode, colours, 3D toys
(paper lanterns over the targets, icicles over the ice cave) and a Blender-rendered backglass.

## Rules (on every table)

- **Skill shot**: the lit top lane walks while the ball waits; pull the plunger into the gold
  SKILL band of the gauge (soft = right lane, harder = left) to drop into it. 1,000,000 and more for
  each one in a row. **Super skill shot**: hold the left flipper as you launch, then catch the ball and
  make the first ramp within five seconds for 3,000,000.
- **Mission ladder**: 13 missions a table. Shoot the scoop to start the next one, then make its shot
  the number of times it asks before the timer runs out. Every fourth mission lights an extra ball;
  clearing the ladder starts the table's **wizard mode**.
- **Lock and multiball**: clear the table's drop bank to light LOCK at the lock ramp; the third locked
  ball starts a three-ball multiball with a ball saver.
- **Jackpots**: in multiball every ramp is lit for the jackpot; collect them all to light the
  **super jackpot** (four jackpots) at the scoop. **Add-a-ball**: the scoop adds a ball during
  multiball (relit by every second jackpot), up to four balls at once.
- **Mystery award**: every 40 spins of the spinner light MYSTERY at the scoop: double scoring, lock
  lit, ball save, big points, bonus X, kickback, a magna-save charge or, rarely, extra ball.
- **Video mode**: completing the top lanes lights VIDEO MODE at the scoop. The table freezes with the
  ball in the scoop while a 15-second catching game runs on the dot-matrix display, steered with the
  flipper buttons: Koi Catch, Ice Fall, Jade Rain, Trawler and Starfall, one for each table.
- **Trophies**: twelve feats on every table (sixty in the hall), kept in the browser, shown in each
  table's trophy case on the menu.
- **Magna-save**: hold N (or the middle mouse button) as a ball drops into the right outlane and a
  magnet catches it; let go to fling it back into play. Each catch spends a charge; completing the top
  lanes earns one back (three at most).
- **Playfield multiplier**: every two orbits raise it, up to 5X, for 30 seconds.
- **Combos**: ramps and orbits made within 3.6 seconds chain combos that pay more each link, and
  every table names its own (Koi Lantern Garden: Twin Currents, Moonlight Triple, Koi Climb, Dragon
  Gate Leap, Thousand Lanterns).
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
| Magna-save | hold N or the middle mouse button |
| Menu | Left/Right choose a table or challenge, Up/Down switch mode, Enter play, Esc back |

## How it is built

- `game/` is plain static files with no build step and no network request. Open it with any static
  server (`node serve.ts`, then http://localhost:8080).
- **3D** (`game/render3d`): three.js r170 (vendored as `game/vendor/three.module.min.js`). The table
  model is built from the same layout file the physics uses: steel rails, rubber posts, sling plastics,
  bumpers, clear ramps on supports, flippers and chrome balls with real shadows and reflections. The
  playfield is a live canvas texture whose inserts glow through an emissive map, uploaded as plain
  8-bit colour and decoded from sRGB in the shader (an sRGB texture format made the browser copy the
  canvas the slow way: 22 ms a frame before, 6 ms after). Lamps bloom through a three-level blur
  (`game/render3d/glowBloom.js`), and the menu draws every table in 3D through a preview camera.
- **Physics** (`game/physics`, `game/flippers`, `game/ball`): fixed 120 Hz steps, each split into 8
  substeps so a fast ball never passes through a rail. Circles, capsules and segments with restitution
  and Coulomb friction per material. Flippers are tapered capsules turning at 38 rad/s, and the moving
  surface's velocity goes into the ball. Ramps are tracks the ball rides under the playfield's slope.
- **Shots and rules** (`game/shots`, `game/rules`): one small module per kind of shot and per rule.
- **One layout per table** (`game/tables/<table>/layout.json`): the rails, posts, bumpers, slings,
  targets, lanes, ramps and inserts. The physics builds the table from it, and **Blender renders the
  table's art from the same file** (`art/renderTable.py`), so what you see is exactly what the ball hits.
- **Art**: the hardware layer (steel rails, rubber posts, plastics, bumpers and their shadows) and the
  clear ramps are rendered in Blender from each layout. The five backglass scenes are modelled in
  `art/renderBackglass.py` from primitives and procedural materials. The playfield paintings, inserts,
  lamps, flippers, balls and effects are drawn live on canvas. Nothing is downloaded.
- **Sound**: every effect is synthesised with WebAudio.
- **Tests**: `node tools/physicsSoak.mjs` plays every table for minutes with the attract-mode player
  and checks that no ball leaves the cabinet or sticks (all five tables: no escapes, no stuck balls). `tools/angleMap.mjs`, `tools/shotMap.mjs`
  and `tools/plungeMap.mjs` map which shots each flipper angle and plunger pull can make.
- **Screenshots**: `node tools/takeShots.mjs` captures the scripted scenes in `shots.json` from the
  running game in headless Chrome.

## Hand-in

`main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json` with the kit's
`vendor/makefun-game.ts`: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed.
