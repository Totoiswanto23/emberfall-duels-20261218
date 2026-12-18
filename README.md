# Emberfall Duels

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Totoiswanto23/emberfall-duels-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Totoiswanto23/emberfall-duels-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A turn-based card duel against **the Cinder Warden**, played in the browser with mouse and keyboard. Original game: four suits told apart by colour *and* shape — Ember ▲ (burn), Tide ● (mend), Thorn ◆ (shield-slam), Star ✦ (tricks).

## How to play

- You and the Warden start at 30 HP. Play cards with Energy (3, growing to 5 as rounds pass); click a card twice or press `1`–`5` then `Enter`. `E` ends your turn, `M` mutes.
- **Resonance:** the second card of one suit in a turn gets +2 power and draws a card — the tracker on the table shows which suits are lit.
- Combine lines of play: stack Burn (it ticks through Shield), build Shield then convert it with Thorn Slam, heal-and-draw with Tide, or discount a finisher with Star Sigil.
- The Warden's hand is face-up and his intent is telegraphed ("Warden intends: Strike 12") — guard, heal, or finish him first. Three difficulties: Squire, Knight, Warden.

## Run it

Static files, no build step, no network: serve `game/` with any static server, or from the repo root:

```
node serve.ts   # http://localhost:8080
```

`node main.ts` copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.

## Layout

- `game/src/cards.js` — suits and card definitions
- `game/src/state.js` — pure duel rules (turns, Resonance, burn, shield)
- `game/src/ai.js` — the Warden's intent telegraph and card choices
- `game/src/render.js` — DOM rendering of cards, bars and overlays
- `game/src/audio.js` — WebAudio synth sounds (no audio files)
- `game/src/main.js` — input, turn flow, deterministic screenshot states (`?shot=table|title|victory|defeat&seed=7`)

MIT licensed — see `LICENSE`.
