# Vesper — Digital Devotional Candle

Vesper is a quiet, mobile-first digital sanctuary for prayer, meditation, and contemplation. It recreates the experience of lighting a traditional exposed-wax devotional candle in a dark room, with timestamp-based wax consumption, procedural candlelight physics, and offline-ready Web Audio soundscapes.

## Features

- **Realistic 3D Exposed-Wax Candle**: Tall cylindrical candle rendered on HTML5 Canvas with subsurface wax glow, uneven scalloped melting rim, sunken molten-wax crater with meniscus reflection, teardrop-beaded wax drips, cooled base pooling, and rising smoke wisps on extinguish.
- **Six Traditional Wax Variations**: Ivory, Crimson, Sapphire, Forest, Beeswax, and Violet.
- **Tactile Ignition and Physics**: Tap the candle, use the Light Candle button, or swipe a lit wooden matchstick to the wick. Tilt your mobile device or move your pointer near the flame to gently bend it.
- **Timestamp-Based Burning**: Choose 15 min, 30 min, 1 hr, 2 hrs, 4 hrs, or 8 hrs. Burn progress and remaining time persist across page refreshes via `localStorage`.
- **Procedural Ambient Audio**: Six Web Audio API environments generated in real time with no external audio files: Complete Silence, Soft Instrumental Piano, Ambient Worship, Rainfall, Nature Ambience, and Gentle Fire Crackling, with independent volume control and optional interval sanctuary chimes.
- **Contemplative Support**: Optional private dedication line (stored locally), themed scripture collections (Peace, Comfort in Grief, Gratitude, Night Watch), prayer timer, quiet breath pacer, room lighting moods (Midnight, Warm Hearth, Early Dawn), and local vigil history.
- **Distraction-Free Sanctuary**: Fullscreen mode, Quiet Reflection Mode with subtle OLED pixel-shift, optional Screen Wake Lock, and PWA offline support.

## Tech Stack

- React 19 + TypeScript + Vite
- HTML5 Canvas 2D procedural rendering
- Web Audio API procedural sound synthesis
- Vitest for unit testing

## Local Development

```bash
npm install
npm run dev
```

On Termux or environments without `/usr/bin/env`, invoke the local binaries directly with Node:

```bash
node ./node_modules/vite/bin/vite.js
```

## Verification

```bash
node ./node_modules/typescript/bin/tsc -b
node ./node_modules/vitest/vitest.mjs run
node ./node_modules/vite/bin/vite.js build
```
