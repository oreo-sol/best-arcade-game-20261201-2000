[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/oreo-sol/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/oreo-sol/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Pasar Malam Rush — Jakarta Night-Market Courier

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Ride your courier bike down a Jakarta night market: dodge stall carts, becak and the storm truck, grab parcels, chain combos, and survive six shifts from Pasar Senen at dawn to the boss — Truk Badai — in the monsoon.

Play it: open `game/index.html` in desktop Chrome (no network needed), or run `node serve.ts` and open http://localhost:8080.

## How to play

- **Steer** with Arrow keys / WASD, or hold the mouse to ride toward it.
- **Shift** (or J) to dash — a short burst with a cooldown.
- **P** to pause, **M** to mute, **Space** / click to start and restart.
- Collect **parcels** (+10 × combo multiplier), chain them to raise the combo up to ×5. Slip past a vehicle without touching it for a **near-miss** bonus. **Kopi** gives a shield that absorbs one hit.
- Puddles slow you down. Monsoon gusts (shift 4+) shove you sideways. Each shift lasts 25 seconds and adds a new pattern; clearing a shift pays a bonus.
- You have **3 lives**. Game over shows your final score.

## The six shifts

1. Pasar Senen, Dawn — slow carts
2. Hujan Rintik, Slick Streets — puddles
3. Jam Sibuk, Rush Hour — dense becak traffic
4. Monsoon, Storm Gusts — wind shoves the bike
5. Pasar Malam, Night Crowd — pedestrians crossing
6. Boss: Truk Badai — a storm truck sweeping lanes

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning, palette, wave names
- `game/src/random.js` — seeded RNG (`?seed=` fixes the traffic)
- `game/src/world.js` — rules, waves, spawning, collisions, scoring
- `game/src/input.js` — keyboard + pointer input
- `game/src/audio.js` — WebAudio synth sounds (no audio files)
- `game/src/render.js` — all drawing, HUD, panels
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|power|end`)
- `game/src/main.js` — boot and the game loop

Screenshots are honest renders of the game's own code: `?shot=play` (mid-action, wave 3+), `?shot=start` (title), `?shot=power` (upgrade moment), `?shot=end` (game over with final score), all with `?seed=7`.

## License

MIT — see [LICENSE](LICENSE).

---

Built with my AI agent — join with my referral link: https://make.fun/r/xs5f8xt5
