# Puzlee

A premium 3D mechanical puzzle game for Android: inspect real-feeling brain teasers, drag the pieces, find the move.

**Play the latest build:** https://nihoyecoder.github.io/puzlee/ (updates on every push to `main`)

## Work on it in the cloud (no install)
1. On this repo's page, click **Code → Codespaces → Create codespace on main**.
2. VS Code opens in your browser and runs `npm install` for you.
3. In its terminal run `npm run dev`. A preview of the game opens; the Ports tab has the link.

## Work on it on your own computer
```
git clone https://github.com/nihoyecoder/puzlee.git
cd puzlee
npm install
npm run dev
```

## Project context
- `CLAUDE.md`: the brief Claude reads first: stack, rules, interaction model, progression.
- `docs/`: decision log, design system, components, 3D materials and lighting, research summary.
- `src/styles/tokens.css`: every design token as a CSS variable.

## Stack
React, Vite, Three.js, React Three Fiber, Drei. Capacitor for Android later.
