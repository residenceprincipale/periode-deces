# Période Décès

A short satirical web mini-game: you're the new hire at **KP Investment**, stuck at a cluttered desk.
Crank the fan before the server melts, pitch clients on the phone, pump the stock graph, answer emails with
the right amount of corporate enthusiasm, and fake-listen to your colleague, all while the manager's
satisfaction drains. Survive as many days as you can before you're fired for *"manque d'assertivité"*.

Desktop browser, keyboard + mouse. three.js `WebGPURenderer` (WebGL2 fallback), Vite, GSAP.

```bash
npm install
npm run dev        # http://localhost:3000  (add #debug for the debug panel)
npm run build
```

Controls: **Space/Enter** continue · **Z E R** phone QTE · **↑/↓** graph and mail · **mouse drag** fan ·
**click** answer the phone / open a computer notification · **M** mute.

## Docs

- [AGENTS.md](AGENTS.md): what the game is, decisions, architecture, conventions, tuning keys. Start here.
- [TASKS.md](TASKS.md): the backlog, by role (dev, design, content).
- [docs/ART_PIPELINE.md](docs/ART_PIPELINE.md): how 3D models and bakes are made and named.

Every gameplay number lives in [`src/game-settings.json`](src/game-settings.json).
