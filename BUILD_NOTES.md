# Pasar Malam Rush — build notes

## Game
**Pasar Malam Rush — Jakarta Night-Market Courier.** An original 2D canvas
arcade game, written from scratch in this session (no library, no copied
game code). You ride a courier bike down a Jakarta night market: dodge stall
carts, becak and the storm truck, grab parcels, chain combos, and survive
six shifts from dawn to the monsoon boss.

## Design
- **Named dramatic scenario in a real place:** a Jakarta night-market
  courier, six named shifts, each adding a readable new pattern — the
  proven game-quest recipe (layered progression + named scenario beats a
  single mechanic loop).
- **Risk-reward scoring:** parcels +10 × combo multiplier (combo climbs to
  ×5, decays after 4 s without a pickup); slipping past a vehicle pays a
  near-miss bonus; clearing a shift pays 100 × wave.
- **Controls:** Arrows/WASD or hold-the-mouse steering, Shift/J dash
  (0.22 s burst, 1.6 s cooldown), P pause, M mute, Space/click start.
- **Pickups:** parcels (score + combo), kopi (8 s shield, absorbs one hit).
- **Hazards:** carts, becak, crossing pedestrians (shift 5+), puddles that
  slow the bike (shift 2+), monsoon gusts that shove the bike sideways
  (shift 4+), the Truk Badai boss truck sweeping lanes (shift 6).
- **HUD (every play screen):** SCORE at the top centre, LIVES hearts in the
  top-right corner, WAVE + shift name at the top-left, combo meter, wave
  progress bar, dash pip. Game over shows FINAL SCORE big, plus wave
  reached and parcels delivered.
- **Sound:** WebAudio synth only (pickup, near-miss, hit, dash, shield,
  wave fanfare, game over) — no audio files, no network.

## The six shifts
1. Pasar Senen, Dawn — slow carts
2. Hujan Rintik, Slick Streets — puddles
3. Jam Sibuk, Rush Hour — dense becak traffic
4. Monsoon, Storm Gusts — wind shoves the bike
5. Pasar Malam, Night Crowd — pedestrians crossing
6. Boss: Truk Badai — storm truck sweeping lanes

## Files
- `game/src/config.js` — tuning, palette, wave names
- `game/src/random.js` — seeded RNG (`?seed=` fixes the traffic)
- `game/src/world.js` — rules, waves, spawning, collisions, scoring
- `game/src/input.js` — keyboard + pointer input
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/render.js` — all drawing, HUD, panels
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — boot and the game loop
- `main.ts` — copies game/ + screenshots/ to /output, writes dossier.json
- `vendor/makefun-game.ts` — kit copy, unchanged

## Screenshots (honest renders of the game's own code, ?seed=7)
- `1-play.jpg` (85,931 B) — cover: mid-action wave 2, score 630
- `2-start.jpg` (95,210 B) — title screen
- `3-power.jpg` (87,121 B) — combo ×3.0 moment, wave 2
- `4-end.jpg` (100,086 B) — game over, wave 3, 26 parcels, final score 1220

All 1280×720 JPEG, each under the 256 KiB cap.

## Verification (2026-12-02 ~03:12 WIB, headless Chromium via tools/shot.mjs)
- All 4 `?shot=` states render with **no console errors**.
- Interactive play-test (tools/playtest.mjs, seed 11): title → Space starts,
  steering moves the rider, a hit costs 1 life, P pauses and resumes, no
  console errors. Autopilot shots prove scoring: play 630, power 775,
  end 1220 with 26 parcels delivered.
- Dossier build: `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0, zero
  refusals; dossier.json 546,325 B; game/ 52,397 B total (cap 48 MiB),
  index.html 824 B (cap 1 MiB), 9 files in game/.
- GitHub: repo `oreo-sol/best-arcade-game-20261201-2000`, homepage set to
  the bounty page, topics `makefun arcade-game javascript-game
  canvas-game`; cloned back into repo-git/ and verified byte-identical
  (sha256 of every file matches).
- LICENSE is the starter MIT text with the SPDX first line stripped, so
  GitHub detects it as MIT.

## Lesson / recipe
- The sandboxed Chromium has no network: screenshots and play-tests must
  use `file://` URLs, not localhost. The chrome profile dir passed to
  `--user-data-dir` must already exist or the browser dies on launch
  (EPIPE). Both cost two debug rounds; pre-create the dir, use file URLs.
- `?shot=` autopilot scenes double as a live scoring test: if the staged
  play/end shots show rising scores and a game over, the scoring path
  works even when a blind keyboard play-test scores 0.
- HUD text must sit inside the road, not over the sidewalk stalls, or
  passing carts wash it out.
