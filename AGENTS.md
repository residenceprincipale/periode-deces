# AGENTS.md: project context for AI agents

Read this first. It explains what the game is, what has been decided, how the code is organized, and the conventions to follow.

## 0. Who are you helping? Start here

| The person is a… | Send them to |
|---|---|
| **developer** | §2–§7 below, then [TASKS.md](TASKS.md) tasks with `Role: dev` |
| **designer / 3D artist** (Blender, bakes, UI art) | [docs/ART_PIPELINE.md](docs/ART_PIPELINE.md), then [TASKS.md](TASKS.md) tasks with `Role: design` |
| **game designer / writer** (tuning, dialogue, jokes) | §1 below, [docs/WRITING.md](docs/WRITING.md) (variants and `{placeholders}`), `src/game-settings.json` (all tuning values), tasks with `Role: content` |

If someone asks "what can I do?", list the `ready` tasks matching their role, highest priority first.

---

## 1. The game

**Working title: "Période Décès"** (repo name). It's a pun on *période d'essai* (French for probation period) and *décès* ("death"). The browser tab title is `KPI📈`.

It's a **short satirical web mini-game**, not a story game. The player is a new hire at a fake startup/trading firm, **KP Investment**, stuck at a cluttered desk rendered in low-res, pixelated 3D. Desk objects demand attention at random:

- **Server cooling (the hand-crank fan).** The server next to the desk overheats because the cooling system is cheap, so you crank the fan by hand to ventilate it. That's the joke.
- **Phone.** A client calls; the call plays on its own and you pitch them through a key-sequence QTE.
- **Computer.** A "KP Invest" trading alert where you follow the market curve in a dark exchange window, or (from day 4) an email where you pick the most corporate reply. From day 3, pop-up ads cover the screen and must be closed. Zoom is planned.
- **Colleague.** He pops his head over the cubicle wall for a short, miserable anecdote (holidays, crypto, CrossFit…); you fake-listen by pressing Space when he asks "hein ?". A few seconds of distraction while other tasks keep piling up.

Completing tasks earns **K€**. The game runs in **endless days** ("JOUR 1, 2, 3…"). Each day spawns tasks faster, and you get less time to handle each one. Eventually you miss too many and get fired for *"manque d'assertivité"*. Your score is K€ earned and days survived.

**Tone:** dark, absurd satire of startup and finance culture: Wolf of Wall Street posters, crude post-its, banknotes and panties flapping in the wall fan, HR-speak dismissal letters. There's no lesson and no plot. The ending is a **fun game-over animation**: the camera zooms out to reveal you're one of countless identical desks.

**All player-facing text is in French.** Keep new text in French, with the same ironic corporate-jargon tone.

### Decisions (from the owner, 2026-12-08)

| Topic | Decision |
|---|---|
| Platform | **Desktop web, keyboard + mouse.** It was originally built for an arcade cabinet (that's why the "A" button prompts exist), and that's no longer the target. |
| Rendering | three.js `WebGPURenderer`. WebGPU is the target on desktop; three.js's automatic WebGL2 fallback is acceptable, but don't build for it. Any decent laptop should run it. |
| Mobile | **Later, not now.** A very short WebGL teaser (one or two interactions) that makes people want to play the full game on a computer. Don't add mobile code yet, but avoid choices that make it impossible (see L-001 in TASKS). |
| Structure | Endless days with a rising difficulty curve; a run ends when you've missed too much. Keep it simple: a mini-game, not a full video game. |
| Story | None. Satire only. A fun end animation instead of an ending. |
| Fan task | It cools the server. The server needs much better "it's overheating" feedback (model and code). |
| Art | 3D models and bakes are made by designers in Blender. Agents do everything that can be done in code. |
| Approach | **Laziest solution that still feels convincing.** The goal is to finish a polished-feeling mini-game. Reuse existing pieces (subtitles, GSAP, CSS overlays) before building systems. |
| Lose condition (2026-12-08, round 2) | **Daily K€ goal** in the top-left bar, rising each day. Miss it at 18:00 → the boss (N+1) pops over the cubicle wall from the left, fires you with an angry line, then the zoom-out. A missed task costs only the money you didn't make. Replaces the old "Satisfaction du N+1" bar. |
| Tuning | Every gameplay number (day length, spawn rate, patience, rewards, daily goal) lives in one JSON file, `src/game-settings.json`. |
| Colleague | An obstacle task: he talks on his own and you must "fake listen" by pressing Space when he asks "hein ?". Miss it and he complains to the manager. Owner (2026-12-10): keep him a **short** distraction (2–3 lines), never a monologue. |
| Game over | Camera zooms out over endless identical cubicles. Last-minute polish, low priority. |

## 2. Current state (2026-12-08, after the P0–P3 code tasks)

The full game loop is playable: endless days, five desk tasks, a daily K€ goal, the boss firing you, then the zoom-out. What's left is mostly art (A-* tasks in TASKS.md), owner decisions (proposed tasks, lockfile), feedback tuning in `game-settings.json`, and the mobile teaser (L-001).

| Area | State |
|---|---|
| 3D scene (desk, office, props, posters, wall fan with wind shader) | ✅ done, baked textures |
| Render pipeline (WebGPU, pixelation and posterize post-process, CSS3D overlay) | ✅ done |
| Start menu → "JOUR 1" splash → random task loop | ✅ works |
| Task: **Server fan**, drag the blades 4 turns | ✅ works; a spinning arrow (a mesh in the scene, `Fan._createHint`) with the turns left circles the fan, the grab zone is wider than the blades, any drag direction cranks; cranking cools the server. `Server.js` shows heat (red tint, LEDs, smoke, left-edge vignette, °C label, alarm beep) and crashes (blue screen) on a miss. The model itself is still a grey box (A-001) |
| Task: **Graph** (KP Invest trading) | ✅ dark exchange window drawn in code (`{crypto}/USDT`), random spot on the screen; the curve opens with a drop; live "ALIGNÉ / REMONTE" badge; hold → to fast-forward (no extra pay); reward = `reward × accuracy` |
| Task: **Phone** client call with QTE | ✅ works (the call advances on its own, Z/E/R keycaps for the QTE; a failed QTE pays less) |
| **Colleague** "fake listening" | ✅ from day 3: short random anecdote (~6 s), Space to nod at his last-line "hein ?", leaves vexed (fail) on a miss |
| Mail computer activity | ✅ from day 4, the computer shows the graph or a mail (↑/↓ + Enter, keyboard only; random spot). Zoom is still a stub (T-202, proposed) |
| Pop-up ads | ✅ from day 3, while the computer task is active: random ads (`src/ads.js`) pop at random spots; ✕ or Échap closes one, clicking the ad opens another |
| Day cycle (clock 09:00 → 18:00 on the monitor, JOUR N panel), difficulty curve, missed tasks, daily K€ goal bar with pace marker | ✅ works (tuned in `src/game-settings.json`) |
| Game over and restart | ✅ goal missed at 18:00 → boss rises from the left and fires you (`Boss.js`, lines in `bossLines`) → zoom-out over hundreds of identical cubicles (Space skips) → card with K€, goal vs earned, day, best score; Space restarts |
| Sound | ✅ one system (`utils/sound.js`): phone ring/hang-up, typewriter blip, synthesized alarm/crash/ka-ching/fanfare; M mutes (saved). No music yet |

## 3. Running it

```bash
bun install
bun run dev          # vite on port 3000, root = src/
```

- `http://localhost:3000/#debug` enables debug mode. It adds the three.js Inspector, a "Project" parameters panel, a **Save** button that writes tweaked values back into `*/settings.js` files (via a dev-only Vite middleware in `vite.config.js`), and an **Events** folder to trigger each task by hand. Clicking in the panel hands the keyboard straight back to the game (`Debug._keepKeyboardForTheGame`); typing in its text/number fields never reaches the game.
- `?scene=main` picks a scene (`src/webgl/scenes/config.js`). Only `main` (the game) exists; the old sandboxes were removed in T-302.
- `window.experience` is exposed globally for console poking. Example: `experience.activeScene.phone.showTask()`.
- Controls: **Space/Enter** = menus, **Space** = nod (colleague; the phone call advances on its own), **Z E R** = phone QTE (shown as keycaps, in shuffled order), **↑/↓** = graph and mail, **→** (hold) = fast-forward the graph, **Enter** = send the mail, **Échap** or a click on ✕ = close an ad, **mouse drag** = fan, **click** = answer phone or open computer alert, **M** = mute.
- `.claude/launch.json` has a `dev` config on port 3011, because port 3000 is often taken on the owner's machine.
- Package manager: **bun** (only `bun.lock` is kept). No tests, no linter script. Prettier config: tabs, single quotes, no semicolons, 120 cols (`.prettierrc`).

## 4. Tech stack

- **three.js r186 with `three/webgpu`.** `vite.config.js` aliases `three` → `three/webgpu`. Custom shaders are written in **TSL** (`three/tsl`), not GLSL. See `WallFan.js` for a TSL example.
- **GSAP** for all animation. The house style uses `ease: 'steps(10)'` for a choppy retro feel.
- **Vite 8**, vanilla JS ES modules, no framework or TypeScript. Path aliases: `@` → `src`, plus `webgl`, `core`, `components`, `scenes`, `utils`.
- **CSS3DRenderer** renders HTML (computer screen UI, speech bubble) in 3D space on top of the WebGPU canvas.
- Font: VT323 (Google Fonts). Pixel-art UI images (screen wallpaper, notifications) live in `public/`.

## 5. Architecture

```
src/
  index.html            # ALL HTML overlays: score, subtitles, QTE, computer screen UI, bubble, start menu, day panel, game over
  style.css             # all styles (nesting syntax)
  script.js             # entry: new Experience(canvas)
  subtitles.js          # dialogue graph (keys → {text, next | success/error, where})
  webgl/
    core/
      Experience.js     # SINGLETON. `new Experience()` anywhere returns the same instance. Owns time, scene, cssScene, camera, renderer, debug, interactionManager, subtitlesManager, activeScene
      Renderer.js       # WebGPURenderer + RenderPipeline (low-res scene pass = the pixelation → posterize → vignette) + CSS3DRenderer; 60 fps cap
      Camera.js         # scene camera inside a Group with idle "breathing" tween; debug orbit/fps cameras; headAnimation()/resetAnimation()
      Component.js      # base class = THREE.Object3D + namespaced event emitter (on/off/trigger). All scene objects extend it
      EventEmitter.js   # same emitter without Object3D (used by Graph, SubtitlesManager, Time, Sizes)
      InteractionManager.js  # raycaster: register meshes, get 'click' | 'mouseenter' | 'mouseleave' | 'mousedown' | 'drag' events dispatched on them
      SubtitlesManager.js    # typewriter subtitles that advance on their own + QTE; emits 'finish'
      Resources.js      # loads a sources.json list (gltf/texture/audio) → resources.items[name], emits 'ready'. Extra keys in a source (colorSpace, flipY…) are Object.assign'ed onto the loaded object
      SceneManager.js   # picks scene class from ?scene=
      Debug.js, Sizes.js, Time.js
    scenes/
      Main/index.js     # THE GAME: builds components, task spawner, score, start/day/game-over flow
      Main/sources.json # assets to load
    components/         # one file per desk object; each extends Component
      Background.js, Desk.js (+ post-its/posters), WallFan.js  # decor
      Boss.js           # the N+1: recolored colleague head, rises from the left at game over
      OfficeGrid.js     # game-over reveal: instanced copies of the desk props on a grid (Main._playFiredCinematic)
      Server.js         # takes `_NAS` out of the desk model: heat feedback driven by the fan task, crash on miss
      Fan.js, Phone.js, Computer/index.js (+ activities/Graph.js, Mail.js, placement.js, Ads.js)       # tasks; placement.js = random window spot on the 300×166 screen
      Head.js           # colleague "fake listening" focus task (stories in subtitles.js)
      Bubble.js         # CSS3D speech bubble attached to a 3D object
    utils/              # keyboardControls (key constants), screen (worldToScreen, floatingText, stamp), particleTextures (soft smoke puff / air streak canvas textures), text (pick, fillTemplate for `{placeholders}`), sound (THE audio system: file sounds via `play()`, synth beeps, master volume, mute), addObjectDebug, transformSettings, InputManager (fps debug cam only)
public/                 # models/*.glb (Draco), textures/, audio/, draco/
docs/ART_PIPELINE.md    # how models/bakes are made and what names the code expects
```

### The Task base class (`core/Task.js`)

Every gameplay task extends `Task` (which extends `Component`). `Main` keeps spawnable tasks in `this.tasks`, colleague-style interruptions in `this.focusTasks`, and both in `this._allTasks` (updated every frame, reset together, scored together).

```
idle ──show({ patience })──▶ showing ──play()──▶ playing ──complete(reward) / fail(reward)──▶ idle
                               └── patience runs out ──▶ miss() ──▶ idle
reset() from any state ──▶ idle, silently
```

- **Public API** (called by Main/input): `show({ patience })`, `play()`, `complete(reward)`, `fail(reward)`, `miss()`, `reset()`, `addPatience(seconds)`, `update(deltaSeconds)`, `flinch()` (miss/botch reaction: Main calls it with a "RATÉ"/"BÂCLÉ" `stamp()`; override `onFlinch()` for objects that can't move).
- **State getters:** `state`, `isIdle`, `isShowed`, `isPlaying`, `urgency` (0 → 1 while showing), `taskId` (the `game-settings.json` key; not `id`, which three.js reserves).
- **Events:** `task:show`, `task:play`, `task:complete` [reward, task], `task:fail` [reward, task], `task:miss` [task].
- **Subclasses only override hooks:** `onShow()`, `onPlay()`, `onEnd()` (after complete/fail), `onMiss()` (defaults to `onReset('showing')`), `onReset(previousState)`, `onUpdate(delta)`. Never assign `state` yourself.
- The patience timer only runs while **showing**: once the player engages (`play()`), the task can't be missed. The fan is the exception: it stays `showing` while you crank and uses `addPatience()`.
- Main's `update()` passes the frame time in seconds, capped at 0.25 s per frame.

### Conventions

- Private members use the `_underscore` prefix. Arrow-function class fields (`_handleX = () => {}`) are for listeners, so they can be removed.
- Get shared systems through `this.experience = new Experience()` (singleton). Don't pass them through constructors.
- Sounds: never `new Audio()`. Add a `type: "audio"` entry to `sources.json` and call `play(name)` from `utils/sound.js` (or a synthesized `beep()`), so mute and volume apply.
- Assets: add an entry to `scenes/Main/sources.json`, then read `this.scene.resources.items.<name>`. Desk props share one baked atlas, `bakeTexture`, on **UV channel 1**, with unlit `MeshBasicMaterial`. Details in docs/ART_PIPELINE.md.
- Tweakable transforms and params go in a sibling `settings.js` (`export default {...}` with a `file` path). Register it with `debug.registerFile()` so the debug Save button persists it. See `Background.js` and `WallFan.js`.
- Visual style: pixelated (`PIXEL_SIZE`, `POSTERIZE_LEVELS` in `Renderer.js`; uniforms, degraded by `Renderer.setDegradation()` when you fall behind the daily goal's pace). HTML overlays use the `.pixelated` class and `steps()` easing. Keep new UI consistent with this. Size overlays in px for a 1440×900 window and add `zoom: var(--ui-scale)` (or `scale:` if JS sets its left/top) so they follow the window size (`utils/uiScale.js`).
- Player-facing text is French. Keys live in `utils/keyboardControls.js`. Never hardcode keys elsewhere. Match keys with `event.key` (the letter) so they work on both AZERTY and QWERTY.
- Keys in `utils/keyboardControls.js`: `CONTINUE_KEYS` (menus), `TALK_KEY` (Space: colleague nods), `SEND_KEY` (Enter: mail), `CLOSE_KEY` (Escape: ads), `UP_KEY` / `DOWN_KEY` / `RIGHT_KEY` (graph, mail). Space and Enter are split on purpose, so you can answer a mail while someone talks to you.
- **Gameplay numbers (timings, rewards, difficulty, daily goal) live only in `src/game-settings.json`** (created by T-100). Never hardcode them in a component, so the team can tweak and replay fast. Document new keys in the Tuning section (§8).
- Commit style: gitmoji + short description (`✨ : add score`, `🐛 : …`, `♻️ : …`).

### Performance (target: low-end laptops)

The game must stay light. What's in place, and what to keep doing:
- The 3D is rendered at 1 / `PIXEL_SIZE` of the screen (a quarter of the pixels at size 2) and stretched with nearest filtering: the pixel look is also the main saving. Device pixel ratio is capped at 1.
- Frames are capped at 60 fps (`MAX_FPS` in `Renderer.js`), so 120/144 Hz screens don't render twice as much.
- About 25 objects are drawn per frame. Keep it low: static meshes that share a material are merged at load (`utils/mergeStaticMeshes.js`, used by Desk and Background), the 64 keyboard keys are one `BatchedMesh` (`Computer._batchKeys`). New static props: merge them, or bake them into an existing mesh.
- Textures: WebP for the bakes, 512² for small props (post-its, posters, wall-fan sprites). Don't add a 1024²+ texture for something that covers a few dozen screen pixels.
- Overlays updated every frame write the DOM only when a value changes (`setStyle()` / `px()` in `utils/dom.js`).
- Hidden-at-start meshes compile their shader the first time they show (a hitch on weak GPUs): render them at opacity 0 for the first frames, like `Server` does with its particles (`_warmFrames`).
- The game-over office grid draws fan and phone copies only around your desk, and no rows beyond the fog.
- The three.js Inspector is only downloaded in `#debug` (`Debug.load()`).

## 6. Known pitfalls

- **Listeners on shared managers must be removed.** Use a named arrow-function field and `off(name, fn)` when the task ends or resets (see `Phone._stopListening()`). Emitters iterate over a copy, so a handler may remove itself while firing.
- **`SubtitlesManager` is a single global channel.** Only one dialogue at a time; the phone and the colleague must not overlap. `finish` passes `{ qteFailed }`. `reset()` stops a dialogue without emitting `finish`.
- **Key prompts are keycaps, not images.** Use `createKeycap()` from `utils/keyboardControls.js`, or a `<span data-keycap="continue">` placeholder in `index.html` (replaced at startup by `mountContinueKeycaps()`).
- **CSS3D layer sits above the canvas.** Clicks on the computer screen hit the DOM, not the raycaster. `Computer` wires both.
- **The computer screen is designed at 300×166 px but rendered 4×** (`SCREEN_RESOLUTION` in `Computer/activities/placement.js`): `Computer._addScreenLayer()` wraps it in a 1200×664 layer and sets `zoom: 4` on it, otherwise the browser rasterizes it small and stretches it (blocky text). Keep writing screen CSS in design px; canvases on the screen need a backing store × `SCREEN_RESOLUTION` (see `Graph._setupCanvas`).
- Raycast hover only updates on `mousemove`, so a click with no prior move hits nothing (matters for automated browser testing: hover first).
- **`bakeTexture` is shared.** `Computer._createMaterial()` sets `texture.channel = 1` on it, which affects every material using it. Don't change it in one place expecting a local effect.
- `vite.config.js` aliases `three` globally. Import addons from `three/addons/...` and nodes from `three/tsl`.
- Mobile later means: keep gameplay logic separate from input handling, so touch can be added without rewriting tasks.

## 7. Where to look for…

| I want to… | Look at |
|---|---|
| add a new desk task | copy `Fan.js` (simplest) or `Phone.js` (dialogue); register in `Main._createSceneComponents()` + `_setDebugEvents()` |
| add a colleague story | `colleagueStories` in `src/subtitles.js` (array of `{ text, nod? }`, 2–3 short lines) |
| add dialogue | `src/subtitles.js` (`next` for linear, `success`/`error` + QTE for branching, `where` to render into the bubble instead of subtitles) |
| add a computer app | copy `components/Computer/activities/Mail.js` (same interface as Graph), add it to `Computer._activities`, markup in `index.html` `.computer-screen-ui` (native screen size 300×166 px) |
| add an email | `src/mails.js` |
| add a pop-up ad | `src/ads.js` |
| show any player-facing text from code | resolve it with `createTextContext()` from `utils/text.js` (variants + `{placeholders}`, see docs/WRITING.md); one context per conversation |
| change post-processing | `core/Renderer.js` (`_createPipeline`) |
| change the game flow (start/day/game over) | `scenes/Main/index.js` + overlays in `index.html` |
| add or replace a 3D model | docs/ART_PIPELINE.md |

## 8. Tuning (`src/game-settings.json`)

Every number that changes how the game feels lives here. Edit, save, and Vite reloads the page. Times are in **seconds**, rewards in **K€**. JSON can't hold comments, so every key is explained below. Whoever adds a key documents it here.

Per-day values follow `start × factor^(day − 1)`, clamped to the `min`.

| Key | Meaning |
|---|---|
| `day.duration` | real seconds in one work day |
| `day.clockStart` / `day.clockEnd` | hours shown on the monitor clock at the start/end of the day (9 → 18) |
| `day.panelHold` / `panelHoldWithReview` | seconds the "JOUR N" panel stays up (longer from day 2, when it shows yesterday's "évaluation de performance") |
| `day.endGrace` | after the clock hits `clockEnd`, max seconds to let an in-progress task finish before the day ends anyway |
| `spawn.firstDelay` | seconds before the first task of a day |
| `spawn.intervalStart` / `intervalFactorPerDay` / `intervalMin` | seconds between two task spawns, shrinking each day |
| `spawn.maxActiveStart` / `maxActiveEveryDays` / `maxActiveCap` | how many tasks may wait for you at once: starts at `maxActiveStart`, +1 every `maxActiveEveryDays` days, never above `maxActiveCap` |
| `patience.start` / `factorPerDay` / `min` | seconds a task waits for you before it's **missed**, shrinking each day |
| `unlocks.<task>` | first day the task can appear (`phone`, `fan`, `computer`, `head` = colleague, `mail`, `ads` = pop-up ads) |
| `goal.start` / `factorPerDay` | K€ to earn on day 1, multiplied each day (rounded). Miss it at 18:00 = fired |
| `goal.degradeFromDeficit` / `degradeFullDeficit` | how far behind the pace (share of the goal, vs share of the day gone) before the picture starts degrading / is fully degraded |
| `tasks.<task>.reward` | K€ earned when completed |
| `tasks.<task>.patienceMultiplier` | multiplies `patience` for that task (more than 1 = more forgiving) |
| `tasks.fan.turns` | full crank turns needed to cool the server |
| `tasks.fan.coolingPerTurn` | seconds of patience one crank turn gives back (the server's heat is the fan task's urgency, so cranking visibly cools it) |
| `tasks.phone.rewardOnError` | K€ earned when the client QTE is failed (the call still ends) |
| `tasks.phone.lineHold` | seconds a fully typed call line stays before the next one (the call plays on its own) |
| `tasks.phone.charDelay` | seconds per typed character in the call |
| `tasks.computer.graphDuration` | seconds for the graph line to cross the screen |
| `tasks.computer.graphSteer` | how fast ↑/↓ move the line (screen heights per second) |
| `tasks.computer.graphBoostFactor` | speed multiplier while → is held (accuracy is per distance, so it neither helps nor hurts the score) |
| `ads.everySecondsStart` / `everySecondsFactorPerDay` / `everySecondsMin` | seconds between pop-up ads while the computer task is active (randomized ±40 %), shrinking each day |
| `ads.maxOpen` | most ads open at once |
| `tasks.mail.reward` | K€ for the right email reply (a wrong one pays 0 and counts as a fail). Mail shares the computer's patience |
| `tasks.computer.failBelowAccuracy` | accuracy (0–1) under which the trade counts as failed; the reward is always `reward × accuracy` |
| `tasks.head.everySecondsStart` / `everySecondsFactorPerDay` / `everySecondsMin` | seconds between colleague visits, shrinking each day |
| `tasks.head.lineHold` | seconds a fully typed colleague line stays before the next one |
| `tasks.head.nodEveryLines` | the colleague asks "hein ?" every N lines (and always on his last line) |
| `tasks.head.nodWindow` | seconds to press Space to nod |
| `tasks.head.rewindLines` | lines he repeats when you miss a nod (only if `maxMissedNods` is above 1) |
| `tasks.head.maxMissedNods` | missed nods before he leaves vexed (counts as a fail) |
| `tasks.head.goalPenaltyOnVexed` | K€ added to today's goal when he leaves vexed (he went to complain to the N+1) |
