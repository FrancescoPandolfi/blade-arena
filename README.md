# Blade Arena — Retro Arcade Fighting Game

A 2D retro arcade fighting game built with **vanilla JavaScript**, **HTML5 Canvas**, **CSS**, and **Web Audio API** — zero external runtime dependencies.

- **Play Live Demo:** [https://fighting-game-one.vercel.app/](https://fighting-game-one.vercel.app/)
- **Repository:** [https://github.com/FrancescoPandolfi/fighting-game](https://github.com/FrancescoPandolfi/fighting-game)

---

## Gameplay Demo

<video src="https://raw.githubusercontent.com/FrancescoPandolfi/fighting-game/main/media/gameplay-demo.mp4" controls autoplay loop muted playsinline width="100%"></video>

> If your Markdown viewer does not render inline `<video>`, watch or download the demo directly: [media/gameplay-demo.mp4](https://github.com/FrancescoPandolfi/fighting-game/raw/main/media/gameplay-demo.mp4)

---

## Features

- **1P vs CPU & 2P Local:** Play solo against an adaptive AI (`EASY`, `NORMAL`, `HARD`) or battle a friend on the same keyboard.
- **4 Playable Fighters** with pixel-art portraits in the menu, VS face-off screen, and in-game HUD:
  - **Furious King** (`Royal Bruiser`) — Balanced power fighter with *Royal Charge*.
  - **Kenji** (`Shadow Blade`) — Fast rushdown samurai with long katana reach and *Shadow Cut*.
  - **Hero Knight** (`Iron Vanguard`) — Technical counter-fighter with quick slashes and *Aegis Cleave*.
  - **Shogun Oni** (`Crimson Warlord`) — Heavy boss striker with high knockback and *Oni Wrath*.
- **Arcade Combat System:**
  - Auto-facing & body pushbox collision (with clean jump cross-ups).
  - Light → Heavy → Special combo cancels with progressive damage scaling and hit counter.
  - **Guard & Parry (Just Guard):** Block incoming attacks (chip damage cannot K.O., guard gauge with Guard Break) or time a Parry for zero damage, golden flash, stun advantage, and bonus meter.
  - **Dash / Backdash** with pixel afterimage trails.
  - **Super Meter & Special Moves** with super-armor and dramatic impact effects.
- **Best of 3 Rounds:** `ROUND 1` / `ROUND 2` / `FINAL ROUND`, `K.O.`, `PERFECT K.O.`, `DOUBLE K.O.`, `TIME OVER`, pause menu, and instant clean rematch.
- **Game Feel & Presentation:** Fixed-timestep (`60 Hz`) delta-time engine, hitstop, directional screen shake, pixel particles, trailing health bars, looping soundtrack + synthesized Web Audio impact SFX, toggleable CRT scanlines, and Fullscreen mode.

---

## Controls

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move Left / Right | `A` / `D` | `←` / `→` |
| Jump | `W` | `↑` |
| Block / Parry (Just Guard) | `S` (or hold Back) | `↓` (or hold Back) |
| Light / Combo Attack | `F` or `Space` | `K` or `Numpad 1` |
| Special Move (50% Meter) | `G` | `L` or `Numpad 2` |
| Dash / Backdash | `E` or `Left Shift` | `O` or `Right Shift` |

**Global Shortcuts:** `P` / `Esc` Pause · `M` Mute Audio · `R` Rematch · `Enter` Confirm

---

## Run Locally

No build step required. Clone the repository and open `index.html` directly or serve it with any static server:

```bash
git clone https://github.com/FrancescoPandolfi/fighting-game.git
cd fighting-game
python3 -m http.server 8080
```

Then open `http://localhost:8080`.
