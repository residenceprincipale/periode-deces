# TASKS.md: backlog for agents

Read [AGENTS.md](AGENTS.md) first. Designers: also read [docs/ART_PIPELINE.md](docs/ART_PIPELINE.md). This file is the single source of truth for what to work on.

## How to use this file

1. **Pick** a task with `Status: ready` that matches your role (`Role: dev | design | content`), highest priority first (P0 → P3). Respect `Depends on`. Don't touch `proposed` or `later` tasks; they need the owner's go-ahead.
2. **Claim** it: set `Status: in-progress (<who/branch>)` before starting, so two people don't collide.
3. **Do** it on a branch `task/<ID>-short-name`. Keep the change scoped to the task.
4. **Verify** in the browser (`bun run dev`; `#debug` → Events triggers each task). Check every *Done when* box.
5. **Close**: set `Status: done (<commit>)`. If you changed architecture, conventions, the task contract or a model's object names, update `AGENTS.md` / `docs/ART_PIPELINE.md` in the same commit.
6. Found a bug or have an idea? **Add** a task with the next free ID: bugs as `ready`, ideas as `proposed`.

Statuses: `ready` · `in-progress (who)` · `blocked (why)` · `proposed` (needs owner approval) · `later` (approved, not now) · `done (commit)`

IDs: `T-` code tasks · `A-` art/design tasks · `L-` later · `P-` proposals.

```md
### T-XXX · Title
Status: ready · Priority: P1 · Role: dev · Depends on: T-YYY
Files: path/a.js
Goal: what and why, 1–3 sentences.
Done when:
- [ ] observable outcome
Notes: hints, gotchas.
```

---

## Decisions log

The owner's answers (2026-12-08). Details in AGENTS.md §1.

- **Controls:** desktop keyboard + mouse. The arcade-cabinet target is dropped.
- **Fan:** it cools the overheating server next to it. The server needs clear "it's burning up" feedback.
- **Structure:** endless days, rising difficulty, lose when you've missed too much. Keep it a simple web mini-game.
- **Story:** none, satire only. The game ends with a fun zoom-out animation, then a game-over screen.
- **Art:** designers make models and bakes; agents do everything codeable.
- **Hardware:** desktop, WebGPU-first. A mobile WebGL teaser comes **later** (L-001).

### Core-loop design (approved by the owner, 2026-12-08)

**Guiding principle: the laziest solution that still feels convincing.** The goal is to finish a polished-feeling mini-game, not to build systems. If a task can be done with existing pieces (subtitles, GSAP, CSS overlays), do that.

- *(Superseded by G-1: the daily K€ goal and the boss replace this meter.)* **"Satisfaction du N+1" meter** = the health bar. It's a horizontal bar in a top corner of the screen with **the manager's face** at one end. The face gets angrier as the bar drops (sprites from A-006). A missed task costs a lot, a failed task a little, a completed task gives a little back. At 0 you're fired.
- **A day is a short timed round** (~60 s; the monitor clock runs 09:00 → 18:00). Then comes the "JOUR X" panel with K€ earned, a small satisfaction refill, and the next day.
- **Difficulty per day**: tasks spawn faster, each task's patience timer gets shorter, more tasks can be active at once, and new task types unlock (day 1 phone + server, day 2 graph, day 3 colleague, later mail). Unlocking also teaches the game without a tutorial.
- **Score** = total K€ + days survived. Best score saved locally.
- **Every gameplay number lives in one JSON file, `src/game-settings.json`** (T-100): day length, spawn rates, patience timers, K€ per task, satisfaction gains and losses, unlock days, colleague timings. No gameplay literal in the code. Tweak the JSON, save, and the game reloads.
- **The colleague is an obstacle task you handle with "fake listening"** (T-106). He talks on his own; now and then he asks "Hein ?" and you press Space to nod. Miss the nod and he rewinds, getting more vexed; three misses and he goes to complain to the manager. Meanwhile your mouse is free for other tasks. The joke is pretending to listen while cranking the server fan.
- **Game-over zoom-out** = a last-minute polish item (T-204), not a priority.

---

## Feedback round 2 (owner, 2026-12-08): work in this order

### G-1 · Daily K€ goal replaces satisfaction; the boss fires you
Status: done · Role: dev
The top-left bar is today's K€ goal (`goal.*` in game-settings.json) with a pace marker. Missed tasks cost only the money not made (owner's choice). The colleague leaving vexed adds `tasks.head.goalPenaltyOnVexed` to today's goal. At 18:00 (after the closing grace) goal reached → next day; missed → `Boss.js` rises over the cubicle wall from the left, the camera leans to him, he says a `bossLines` line, then the zoom-out and the card (which now shows goal vs earned). The JOUR N panel shows today's goal. Screen degradation follows how far behind the pace you are.

### G-2 · Text variants everywhere
Status: done · Role: dev + content
Any line can be a list of alternatives plus `{placeholders}` (helper started in `utils/text.js`: `pick`, `fillTemplate`). Apply to phone dialogue, emails, the graph app's title/stock name (e.g. `{crypto}`), colleague stories, boss lines, day review. Document the format for writers.
Notes (shipped): `createTextContext()` in `utils/text.js`; words in `src/vocabulary.js`; writer guide in `docs/WRITING.md`. Phone, emails, colleague, boss and day review all resolve through it, and got a first round of variants. The graph's pair name uses `{crypto}` (G-3a).

### G-3 · Computer activities
Status: done · Role: dev
- **G-3a graph ("cac-a-rentre") redo**: clean UI drawn in code (the % overflows on the left today); the curve always starts going down; live "on target" feedback when close to the grey line; **→** speeds the line up (harder, faster). Owner: finishing faster does **not** pay more; dark Binance-like look; windows at random spots, never full screen.
- **G-3b mail keyboard only**: ↑/↓ + **Enter** to send (Space stays the colleague's nod key); remove click-to-send.
- **G-3c annoyances**: ad/pop-up windows on the monitor that cover the activity and must be closed, more frequent each day (fake trading course, "PC infecté", Windows update, "Kévin vous a mentionné"). Owner: close with a click on ✕ **or** Escape.

Notes (shipped): `activities/Graph.js` rewritten (dark exchange window, `{crypto}/USDT` pair, fake price ticker, accuracy chip, "ALIGNÉ ✓ / ▲ REMONTE" badge and a yellow tolerance band, → boost = `tasks.computer.graphBoostFactor`; accuracy is now integrated over distance). `activities/placement.js` puts the notifications, graph and mail windows at random spots. Mail is keyboard only (Enter sends, even during a call: dialogue and nods are Space only now). `Computer/Ads.js` + `src/ads.js`: ads pop while the computer task is active, from day 3 (`unlocks.ads`, `ads.*` settings); clicking the ad body opens another one. The old graph PNGs (graph-top/bottom, completed, benef-graph) were removed. A-002 (mail art) can now restyle `.mail-window`, `.trade-window` and `.ad` freely.

### G-4 · Readability & feedback
Status: done · Role: dev
- **G-4a** circular arrow indicator spinning around the fan blades while the fan task waits + a bigger invisible grab zone.
- **G-4b** smoke and wind: soft round puffs instead of squares, fewer/slower; wind as thin curved streaks.
- **G-4c** replace the camera shake (owner dislikes it). Recommended: the object itself reacts (phone slammed, monitor glitch, fan sparks) + a big stamped "RATÉ" with a sound. Other options offered: red edge flash, hit-stop freeze, K€ counter flashing "−X K€".

Notes (shipped): `.fan-hint` (index.html) is a spinning dashed arrow placed by `Fan._updateHint()` from the blades' projection, with the turns left (×4…), red when urgent, dimmed while you crank. An invisible sphere (`fanGrabZone`, child of the blades) widens the grab zone; any drag direction now cranks (a vertical-only drag used to do nothing). Smoke and air use canvas textures from `utils/particleTextures.js` (lumpy puffs that grow, slow and turn; thin curved wavy gusts), at lower rates. The camera shake is gone: on a miss the task `flinch()`es (rocks on its base, `Task.onFlinch`; the computer glitches its screen instead, the colleague does nothing) under a `stamp()` "RATÉ" (`utils/screen.js`); a botched task gets "BÂCLÉ". `OfficeGrid` skips invisible meshes.

### G-5 · Living office (later)
Status: proposed · Role: dev + design
Code now: tally-mark post-it of days on the cork board, coffee cups and post-its piling up, paper planes, gibberish speech bubbles over far cubicles. Needs art: colleagues walking by, server visibly deteriorating per day (A-001 variants).

Dropped: the phone cord swing.

## Feedback round 3 (owner, 2026-12-10): work in this order

### G-6 · Phone call plays on its own
Status: done · Priority: P1 · Role: dev
Files: src/webgl/core/SubtitlesManager.js, src/webgl/components/Phone.js, src/game-settings.json, src/index.html, src/style.css
Goal: the owner doesn't want to press Space to move the client call forward. Lines advance by themselves after a short read time; only the Z/E/R QTE remains.
Done when:
- [x] a call goes from the first line to the hang-up with no key press except the QTE
- [x] read time after each line is tunable (`tasks.phone.lineHold`, `tasks.phone.charDelay`)
- [x] no "ESPACE Passer / Continuer / Raccrocher" prompt anymore; Space does nothing during a call
Notes (shipped): `SubtitlesManager.playSubtitle(key, { lineHold, charDelay })` holds each typed line, then `_advance()`s (gsap `delayedCall`, killed by `reset()`). The `.next` prompt and `next()` are gone. A full call takes about 15 s.

### G-7 · Fan arrow: reversed, and inside the 3D scene
Status: done · Priority: P1 · Role: dev
Files: src/webgl/components/Fan.js, src/index.html, src/style.css
Goal: the spinning arrow around the fan turns the other way, and lives in the 3D scene (a mesh around the blades, pixelated and posterized like the rest) instead of an HTML overlay on top of it.
Done when:
- [x] the arrow spins the opposite way to before (counter-clockwise on screen)
- [x] it's a mesh in the blades' plane: same pixel look as the desk, hidden by objects in front of it
- [x] it keeps the old behaviours: only while the server needs cooling, dimmed while you crank, red when urgent, turns left (×4…) shown
- [x] the `.fan-hint` HTML/CSS is gone
Notes (shipped): `Fan._createHint()` builds a group in the blades' space (centre = where the far-from-axis vertices are) with two transparent planes: the arrow (`createCrankArrowTexture()` in `utils/particleTextures.js`) and a canvas "×N" label above it. The blades are seen at ~45° from the chair, so the group sits halfway between their plane and facing the camera (`HINT_FACE_CAMERA`); the fan body hides part of it. It spins in `HINT_STEPS` steps, and is drawn invisible for the first frames to compile its shader early.

### G-8 · The colleague is a short distraction
Status: done · Priority: P1 · Role: dev + content
Files: src/subtitles.js, src/game-settings.json, src/webgl/components/Head.js
Goal: his visits ruin the game because he talks too long. A visit should be a few seconds: two or three short lines, one "hein ?", then he leaves.
Done when:
- [x] a visit lasts about 5–8 s when you nod on time
- [x] one nod per visit; missing it makes him leave vexed (no rewinding through the story)
- [x] more, shorter stories, so the visits don't repeat
Notes (shipped): 10 stories of 2–3 short lines in `colleagueStories`. `Head._sayLine()` always asks for the nod on the last line; `maxMissedNods: 1` (a miss = vexed, so no rewind; the rewind code stays for higher values), `lineHold: 1`. Measured: complete about 5 s after he appears with a quick nod.

## P0: Bugs that break the game

### T-001 · Phone call QTE softlocks: switch prompts to keyboard keys
Status: done (branch task/T-001-004-p0-bugs) · Priority: P0 · Role: dev
Files: src/index.html, src/style.css, src/webgl/core/SubtitlesManager.js, src/webgl/utils/keyboardControls.js, src/webgl/scenes/Main/index.js
Problem: the arcade button images (`public/textures/buttons/{a,x,i,s}.png`) were deleted, but `index.html` still uses them, so they show as broken images. `SubtitlesManager.playQte()` reads `child.dataset.key`, which doesn't exist, so key presses are ignored and `blockSubtitle` stays `true` forever. Confirmed in the browser: a phone call that reaches the QTE never ends.
Done when:
- [x] continue key = **Space** (Enter also accepted), defined only in `keyboardControls.js`
- [x] QTE hints are generated from `QTE_KEYS` as **pixel CSS keycaps** (VT323 letter in a box), shuffled each time, each with `data-key`
- [x] correct order → `success` branch; wrong key → `error` branch; both end the call and reset the phone (a failed QTE pays `errorScore` = 2 instead of 10)
- [x] `.key-hint--pressed` style gives visible feedback
- [x] every "Pressez [A]" prompt (start menu, `.next` hint, game over) shows the Space keycap, and the text reads "Pressez [ESPACE] …"
- [x] no request for `/textures/buttons/*` remains
Notes: match with `event.key` (letter), not `event.code`, so it works on AZERTY and QWERTY. Pick QTE letters easy to find on both (e.g. `F`, `J`, `K`), or keep `Z E R` if the team prefers.

### T-002 · Subtitle `finish` listeners leak and stack
Status: done (branch task/T-001-004-p0-bugs) · Priority: P0 · Role: dev
Files: src/webgl/components/Phone.js, src/webgl/components/Head.js, src/webgl/core/SubtitlesManager.js
Problem: each `playTask()` adds `subtitlesManager.on('finish', …)` and never removes it. On later calls, the old handlers fire too: the phone completes and scores twice, and the colleague finishing his monologue also "completes" the phone.
Done when:
- [x] each task removes its own `finish` handler (named function plus `off`, or add a `once()` to EventEmitter)
- [x] answering the phone 3 times adds the phone score exactly 3 times
- [x] colleague and phone dialogues never complete each other

### T-003 · Tasks have no `reset()`
Status: done (branch task/T-001-004-p0-bugs) · Priority: P0 · Role: dev · Depends on: T-104 (or do both together)
Files: Fan.js, Phone.js, Computer/index.js, Head.js, scenes/Main/index.js
Problem: `Main._reset()` calls `task.reset()`, but only the `Graph` activity has one, so it would throw. Restart currently uses `window.location.reload()`.
Done when:
- [x] every task implements `reset()`, which restores the idle pose, kills tweens, stops audio and clears flags
- [x] game over → restart works without a page reload (debug Events: "Game over", "Reset")

### T-004 · Start menu is invisible
Status: done (branch task/T-001-004-p0-bugs) · Priority: P0 · Role: dev
Files: src/style.css (`.start-menu`), scenes/Main/index.js
Problem: `.start-menu` has `display: none; visibility: hidden`, so the game boots straight onto the desk.
Done when:
- [x] logo and "Pressez [ESPACE] pour startuper !" show on load; the continue key fades into the JOUR 1 panel
- [x] `#debug` skips the menu for dev speed (menu hidden; Space still starts the spawner, so you can trigger tasks by hand first)

---

## P1: Core game loop

Suggested order: T-100 → T-104 → T-103 → T-108 → T-101 → T-102 → T-107. T-105, T-106 and T-109 can run in parallel once T-104 is done.

### T-100 · Gameplay settings file (`src/game-settings.json`)
Status: done · Priority: P1 · Role: dev
Files: new src/game-settings.json, scenes/Main/index.js, Fan.js, Phone.js, Graph.js, Head.js
Goal: one JSON file holds every number that changes how the game feels, so the team can tweak and replay fast. Move existing literals into it now (fan `TURNS: 4`, scores `2`/`10`/`10`, spawn `5000` ms, focus `30000` ms, graph speed). Later tasks add their keys here instead of hardcoding. Suggested shape (seconds, K€):
```json
{
  "day": { "duration": 60, "clockStart": "09:00", "clockEnd": "18:00" },
  "spawn": { "intervalStart": 6, "intervalFactorPerDay": 0.85, "intervalMin": 1.5, "maxActiveStart": 2, "maxActivePerTwoDays": 1, "maxActiveCap": 4 },
  "patience": { "start": 15, "factorPerDay": 0.9, "min": 5 },
  "unlocks": { "phone": 1, "fan": 1, "computer": 2, "head": 3, "mail": 4 },
  "satisfaction": { "start": 100, "miss": -25, "fail": -10, "complete": 5, "newDay": 20 },
  "tasks": {
    "fan":      { "reward": 2,  "turns": 4 },
    "phone":    { "reward": 10, "rewardOnError": 2 },
    "computer": { "reward": 10, "graphSpeed": 2 },
    "head":     { "everySeconds": 30, "nodWindow": 2, "nodEveryLines": 3, "maxMissedNods": 3, "rewindLines": 2 }
  }
}
```
Done when:
- [x] the file exists, is imported once (e.g. `import settings from '@/game-settings.json'`), and is the only source of these values
- [x] editing a value and saving reloads the game with the new value (Vite does this for JSON imports)
- [x] each key is explained in a short "Tuning" section added to AGENTS.md (JSON can't hold comments)
Notes: keep the shape flat and readable; a game designer edits this, not a developer.

### T-104 · Formalize the Task base class
Status: done · Priority: P1 · Role: dev
Files: new src/webgl/core/Task.js; Fan.js, Phone.js, Computer/index.js, Head.js, scenes/Main/index.js
Goal: replace the informal contract (AGENTS.md §5) with `class Task extends Component`. It holds a state (`idle | showing | playing`), `show()`, `play()`, `complete(score)`, `fail(reason)`, `miss()`, `reset()`, `update(delta)`, a configurable **patience timer** that starts on `show()`, and events `task:complete | task:fail | task:miss`. `Main` loops over tasks for `update()` instead of wiring each one.
Done when:
- [x] all 4 tasks extend `Task`; behaviour otherwise unchanged
- [x] AGENTS.md §5 updated

### T-103 · Patience timers and missed tasks
Status: done · Priority: P1 · Role: dev · Depends on: T-104
Files: core/Task.js, each task component
Goal: ignoring a task must cost something. While a task is showing, its urgency is visible and grows: faster blinking or ringing, plus a small timer ring or bar near the object. When time runs out, the task **misses** with feedback. The phone stops and a "bip bip" hang-up plays. The server hits a "crash" flash (T-109). The graph notification turns red ("opportunité manquée").
Done when:
- [x] each task has a patience duration from `game-settings.json` → `patience`
- [x] urgency feedback grows over the timer (pixel timer bar above each waiting task, phone rings faster and louder, fan light blinks faster, computer notification shakes)
- [x] a miss emits `task:miss` with clear feedback ("Raté !" floating text, phone hang-up sound, red notification), then the task returns to idle
Notes: spawner now runs on game time (`Main._updateSpawner`) with `scenes/Main/difficulty.js`; `utils/screen.js` has `worldToScreen()` and `floatingText()` for overlays.

### T-108 · "Satisfaction du N+1" meter (lose condition)
**Superseded by G-1 (daily K€ goal)**: the satisfaction bar and the manager face in the HUD are gone.
Status: done · Priority: P1 · Role: dev · Depends on: T-103
Files: scenes/Main/index.js (or new `GameState.js`), index.html, style.css
Goal: the game's health bar. Values come from `game-settings.json` → `satisfaction` (start 100; miss −25, fail −10, complete +5, new day +20, capped at 100); 0 → game over.
Done when:
- [x] a horizontal pixel-style bar in a **top corner**, with **the manager's face** at the start of the bar
- [x] the face swaps between 5 moods by bar level (80–100 happy, 60–80 neutral, 40–60 annoyed, 20–40 angry, 0–20 furious); until A-006 delivers sprites, use emoji placeholders (😀 🙂 😐 😠 🤬)
- [x] on each change the bar animates with `steps()` easing; on a loss the face shakes briefly
- [x] hitting 0 triggers T-102
Notes: `scenes/Main/Hud.js`. Sprites are picked up automatically from `public/textures/manager/manager-<1..5>.png` as soon as they exist; the emoji shows while they're missing.

### T-101 · Endless days and difficulty curve
Status: done · Priority: P1 · Role: dev · Depends on: T-100, T-104
Files: src/game-settings.json, scenes/Main/index.js, index.html (`#day-panel`), Computer screen taskbar clock
Goal: a day lasts `day.duration` seconds. The monitor taskbar clock runs 09:00 → 18:00. At the end: stop spawning, wait for active tasks to resolve or time out, show the "JOUR X" panel with K€ earned that day, then start the next day. All difficulty values come from `game-settings.json` (`spawn`, `patience`, `unlocks`): the value for day N = `start × factor^(N−1)`, clamped to `min`.
Done when:
- [x] `#day-counter` and `#ke-counter` show real values; the day ramps up visibly
- [x] a day 5+ run is clearly harder than day 1 (spawn interval, patience, max active tasks and unlocks all scale per day)
- [x] the old `setInterval` spawner is gone; spawning goes through the game time, so it pauses with the game
Notes: duplicate `id="ke-counter"` fixed (game over uses `#gameover-ke`). `Main` is now a phase machine (`menu → intro → work → closing → intro… / gameover`); debug Events has "End day". Tasks still waiting at 18:00 are dropped without penalty.

### T-102 · Game over flow and best score
Status: done · Priority: P1 · Role: dev · Depends on: T-108, T-003
Files: scenes/Main/index.js, index.html (`#gameover`), style.css
Goal: `_playGameOverAnimation()` exists but nothing calls it.
Done when:
- [x] game over stops spawning, kills active tasks and freezes gameplay input
- [x] shows the final K€, days survived, and best score (from `localStorage`, key `periode-deces:best-score`), plus a "Nouveau record !" tag
- [x] Space restarts cleanly without a reload
- [x] a hook exists so T-204's zoom-out animation can play before the screen (`Main._playFiredCinematic()` returns a timeline)

### T-107 · HUD: K€ score, popups, clock
Status: done · Priority: P1 · Role: dev
Files: index.html, style.css, scenes/Main/index.js
Goal: the score is currently an unstyled number in the top-left corner. Show `K€` in VT323 pixel style, a "+10 K€" popup floating up from the completed object (project its 3D position to the screen), and the day number.
Done: top-right K€ counter (pulses on gain) and "JOUR N" tag in `Hud.js`; "+N K€" floating text from `task.anchor` on every paid complete/fail.

### T-105 · Graph task: real scoring and variety
Status: done · Priority: P1 · Role: dev
Files: src/webgl/components/Computer/activities/Graph.js
Problem: `_generateRandomGraph()` always returns the same template, so the target curve never changes. Accuracy isn't measured (the comparison code is commented out), and the "%" is just a ↑/↓ streak counter. The reward is a flat 10 K€. The line only advances while a key is held.
Done when:
- [ ] a new random target curve each run
- [ ] the line advances on its own at constant speed; ↑/↓ steer it
- [ ] accuracy vs the target decides the K€ reward (shown on the "completed" screen); very low accuracy = `fail`

### T-106 · Colleague as a "fake listening" task
Status: done · Priority: P1 · Role: dev + content · Depends on: T-002, T-100, T-104
Files: scenes/Main/index.js (`_randomFocusTasks`), Head.js, core/SubtitlesManager.js, src/subtitles.js
Problem today: the spawner is commented out. Even enabled, it would fire only once (`handleComplete` is never attached with `on`). It would also crash: it looks up the phone with `task.mesh.name`, but `Phone` and `Fan` store their mesh as `_mesh`. Gameplay-wise, he's just text you skip with A.
Design (lazy version, reuses the subtitle system):
1. He pops up (existing animation) and talks **on his own**: lines auto-advance on a timer. There's no skipping; Space no longer advances his lines.
2. Every `nodEveryLines` lines he ends a line with a question ("… hein ?", "Tu vois le genre ?", "T'aurais fait quoi toi ?"). A Space keycap prompt appears, and you have `nodWindow` seconds to **nod** (Space → subtitle "Ah ouais… grave.").
3. Missed nod → "Tu m'écoutes pas là ?!", he **rewinds** `rewindLines` lines (the obstacle lasts longer) and his head bobs angrier. After `maxMissedNods` misses he leaves vexed: "Je vais en parler au N+1." That counts as a **fail** (satisfaction loss).
4. He reaches the end of his story → he leaves happy = **complete** (no K€, maybe a small satisfaction bonus: "bon esprit d'équipe").
5. The mouse stays free the whole time: you can crank the server fan or click the phone while nodding. The graph needs ↑/↓, which works too. The camera move toward him (`Camera.headAnimation`) stays, because it makes the desk harder to read. Keep it mild.
Done when:
- [x] he appears from his unlock day, never at the same time as a phone call (both use the subtitle channel); other tasks keep spawning and their timers run while he talks
- [x] auto-advancing lines, nod prompts, rewind on a miss, leave-vexed after N misses, all timings from `game-settings.json` → `tasks.head`
- [x] question lines: every `nodEveryLines`-th line automatically gets a random question tag (`colleagueQuestionTags`); a line can force one with `nod: true`. The old `colleague…colleague21` chain (and its duplicate line) is gone
- [x] 2–3 different stories (holiday, diet, crypto, his kid's football match…) picked at random, so he doesn't repeat every time (content task, French, same tone)
Notes (shipped): stories, question tags and reactions are named exports in `src/subtitles.js` (`colleagueStories`, `colleagueQuestionTags`, `colleagueReactions`). He types through `SubtitlesManager.say()`, which keeps the channel busy, so clicking the ringing phone shows "Occupé…". The nod prompt is `.nod-prompt` in index.html. Satisfaction: complete = `tasks.head.satisfactionOnComplete`, vexed = `satisfaction.fail`.

### T-109 · Server overheating feedback (code side)
Status: done · Priority: P1 · Role: dev
Files: src/webgl/components/Fan.js, Desk.js (server mesh `_NAS`), maybe a new `Server.js`
Goal: make the joke readable. Players must understand that **the fan cools the server** and that the server is in trouble. Do it with code effects on the current mesh now; they keep working when A-001 delivers the new model.
Done when:
- [x] the server is its own component (extract `_NAS` from `Desk`), with a `heat` value 0→1 tied to the fan task's patience timer
- [x] heat is visible: red tint pulsing faster as heat rises, a blinking LED, heat-shimmer or smoke sprites at high heat (TSL or simple sprites), plus an alarm beep near the end
- [x] cranking the fan sends visible air toward the server (small particles or wind lines), and heat drops while you crank
- [x] a miss = "server crash" moment: a screen flicker, the computer screen briefly showing an error, and a sound
- [x] the hand-crank fan's `BOUTON` light stays in sync with the server's state
Notes (shipped): `components/Server.js` (feedback only, not a Task) reads `fan.urgency` as heat. Cranking calls `fan.addPatience()` (`tasks.fan.coolingPerTurn`). The server is off-frame on narrow (4:3) windows, so the readable cues are screen-space: `.heat-vignette` (red left edge), `.server-temp` label clamped to the screen, and smoke that drifts sideways into view. Sounds are synthesized in `utils/sound.js` (no files). The crash blue screen (`.screen-error`) covers the monitor for ~2 s, even over a running graph: that's on purpose, it's the punishment. The `BOUTON` light blink already follows urgency = heat.

---

## P2: Content and fun

### T-204 · Game-over zoom-out animation
Status: done · Priority: P3 (owner: last-minute polish) · Role: dev · Depends on: T-102 · Art: A-003 (optional, improves it)
Files: scenes/Main/index.js, core/Camera.js, a new component for the cubicle grid
Goal: when you get fired, the camera pulls back and up through the office ceiling, revealing your desk as one of **hundreds of identical cubicles** (an `InstancedMesh` of the desk, or of the A-003 cubicle module) stretching to the horizon. Maybe a new intern is already sitting in your chair. Then the game-over card appears.
Done when:
- [x] ~3–5 s camera move with `steps()` easing to match the style; skippable with Space
- [x] runs at a stable framerate (instancing, no per-desk draw calls)
- [x] works with the current desk model (A-003: add the cubicle module to `OfficeGrid` sources when it exists)
Notes (shipped): `Camera.zoomOut()` (4 s, `steps(32)`, slow start) and `Camera.restore()`. `components/OfficeGrid.js` instances every mesh of the desk, computer (minus the ~100 keycaps), fan and phone on a 21×29 grid (~600 desks, ~20 draw calls) plus a floor; scene fog fades the far rows. The office background and wall fan hide once the camera passes the ceiling. Space fast-forwards (timeScale 12). Degradation is eased to 0.35 during the reveal so it reads. No intern in your chair (needs a character model).

### T-205 · Juice pass
Status: done · Priority: P2 · Role: dev
Goal: screen shake on misses, a ka-ching on completion, the phone cord swinging, a short "JOUR X" fanfare. Add an end-of-day "évaluation de performance" line on the day panel with an absurd KPI ("Synergies créées : 3", "Mails lus : 0 %").
Notes (shipped): miss = camera shake + thud, fail = smaller shake, any reward = ka-ching, day panel = fanfare (all synthesized in `utils/sound.js`). From day 2 the JOUR panel shows two random "Évaluation de performance" lines about yesterday (`dayReviewLines` in `src/subtitles.js`, stats tracked in `Main._createJuice`). `Camera.shake()` moves the camera group on x. Not done: the phone cord swing (the cord isn't a separate mesh; needs art). The day panel titles now scale with the viewport.

### T-206 · The screen degrades as satisfaction drops
Status: done · Priority: P2 · Role: dev · Depends on: T-108
Files: core/Renderer.js
Goal: drive `PIXEL_SIZE` (2 → 4) and `POSTERIZE_LEVELS` (17 → 6) from the satisfaction meter (make them uniforms), plus a vignette. It's cheap, readable, on-theme feedback that you're about to be fired.
Notes (shipped): `Renderer.setDegradation(0…1)` drives pixel size (whole steps 2/3/4), posterize levels and a TSL vignette, all uniforms. Main maps satisfaction to it below `satisfaction.degradeBelow`. The CSS3D computer screen stays crisp (it's HTML), which keeps the graph readable.

### T-201 · Mail activity (GMAIL in the taskbar)
Status: done · Priority: P2 · Role: dev + content · Depends on: T-104
Files: Computer/activities/Mail.js (empty), index.html `.mail`, Computer/index.js
Goal: a notification opens a short email (boss, HR, client, a phishing scam). Pick one of 2–3 canned replies with ↑/↓ and Space. A wrong tone = `fail`. Content is pure jargon satire. Unlock day 4.
Notes: needs A-002 for the screen art; placeholder CSS is fine until then.
Notes (shipped): emails live in `src/mails.js` (`{ from, subject, body, replies: [{ text, correct? }] }`, one correct reply each). ↑/↓ + Enter, keyboard only since G-3b (Space belongs to the phone and the colleague, so you can answer while they talk). Wrong reply = `fail(0)`; right = `tasks.mail.reward`. The window is placeholder CSS (`.mail-window`); A-002 can replace it.

### T-202 · Zoom call activity (ZOOM in the taskbar)
Status: proposed · Priority: P2 · Role: dev
Goal: a meeting runs on screen *while* other tasks keep spawning. Unmute (`M`) when your name is called; stay muted when the colleague is talking loudly next to you. It's a background multitasking task. Proposed rather than ready, because it overlaps with the colleague mechanic. Owner to confirm.

### T-203 · Computer picks between activities
Status: done · Priority: P2 · Role: dev
Files: Computer/index.js (`showTask` has `//TODO: Show random task`)
Notes (shipped): `Computer.onShow()` picks the graph, or 50/50 graph/mail once `unlocks.mail` is reached (Main sets `computer.mailUnlocked` each day). Both activities share one interface (showTask, setUrgency, missTask, playTask, update, hide, reset, resize, 'end' + `result`); a new app only has to follow it and be added to `Computer._activities`. Debug: Events → Mail.

---

## P3: Polish and tech debt

### T-301 · Remove the always-on red debug cube
Status: done · Priority: P3 · Role: dev
`Computer.setScreenPoint()` adds a red `BoxGeometry` to the scene in production. Make it an `Object3D`, or make it visible only in `#debug`.

### T-302 · Clean up unused assets and code
Status: done · Priority: P3 · Role: dev
Unused: `models/background.glb`, `background-2.glb`, `textures/bake-background-2.png`, `utils/AnimationController.js`, `components/Cube`, the `scenes/Computer` sandbox, the Mail/Call stubs once replaced. `task-backgrounds.glb` (old arcade selection silhouettes) can go unless T-103 reuses it as a focus highlight.
Notes (shipped): removed `background.glb`, `background-2.glb`, `bake-background-2.png`, `task-backgrounds.glb` (+ its sources.json entry), `close_call.wav` (the .mp3 is used), `AnimationController.js`, `components/Cube`, the `computer`/`single-cube` sandbox scenes, the empty `Call.js`. Kept: `AudioManager.js` (for T-303), the `.call` screen markup and `call-notification.png` (for T-202 Zoom).

### T-303 · Centralize audio
Status: done · Priority: P3 · Role: dev
Phone and SubtitlesManager use raw `new Audio()`. Route everything through one manager (reuse `utils/AudioManager.js`), with master volume and mute (M key), preloaded through `Resources`.
Notes (shipped): the old `AudioManager.js` was a positional-audio starter template, so it was removed rather than reused. `utils/sound.js` is the manager: AudioBuffers preloaded through Resources (`type: "audio"` in sources.json), `play(name, { volume, loop })` returns a handle (`stop`, `setVolume`, `playing`), master gain, `toggleMute()` (M, saved in localStorage, 🔇 in the HUD; M never counts as a QTE key). Unused `talking.mp3` removed.

### T-304 · Repo hygiene
Status: done · Priority: P3 · Role: dev
- [x] untrack `.env` (add to `.gitignore`, add `.env.example`)
- [x] rename the package from `threejs-vite-starter`; replace README.md (starter boilerplate) with a short real README pointing to AGENTS.md
- [x] keep one lockfile (`bun.lock` and `package-lock.json` both exist; ask which tool the team uses)
Notes: `.env` only held a LAN IP and a debugger port, nothing reads them in the code today. Lockfile: the owner chose **bun**; `package-lock.json` was removed and the docs use `bun install` / `bun run dev`.

### T-305 · Consistent cursor handling
Status: done · Priority: P3 · Role: dev
Fan and Phone set `canvas.style.cursor`, Computer sets `document.documentElement.style.cursor`. Unify them so hover cursors don't get stuck.
Notes (shipped): `utils/cursor.js` → `setCursor(this, 'pointer')` / `clearCursor(this)`, on `<html>`. Only the component that set a cursor can clear it.

### T-306 · Resolution-independent `.bubble` and overlays
Status: done · Priority: P3 · Role: dev
Overlay sizes are fixed px/rem (e.g. `.day-title` at 20rem, `.bubble` at 500px). Check 1280×720 through 2560×1440 and scale with the viewport. This also prepares L-001.
Notes (shipped): `utils/uiScale.js` sets `--ui-scale` = min(w/1440, h/900), clamped 0.6–2. CSS-anchored overlays use `zoom: var(--ui-scale)` (subtitle, QTE, next, nod prompt, HUD blocks, start/game-over CTAs); JS-positioned ones (task timers, floating texts, server °C label) use `scale:` so their coordinates stay right. The bubble and the computer screen are CSS3D, so they already follow the 3D view. Checked at 1280×720 (×0.8) and 2560×1440 (×1.6).

---

## Art and design tasks (Role: design)

Read docs/ART_PIPELINE.md first. Each task lists the object names the code needs.

### A-001 · New server model ("the NAS that's dying")
Status: ready · Priority: P1 · Role: design
Goal: today the server is the `_NAS` box in `model.glb`, painted flat grey by code with no bake, so nobody understands the fan joke. Model and bake a cheap, overloaded office server/NAS tower next to the fan, in the fan's airflow. Think duct tape, a sticky note "NE PAS ÉTEINDRE", a cable mess, a too-small vent.
Deliver:
- [ ] baked into the shared atlas `bake.png` → `bake.webp` (second UV map), or its own texture if the atlas is full
- [ ] separate named objects for the parts code will animate: `server-body`, `server-led-1`…`server-led-3` (small, flat-coloured, the code makes them blink), `server-vent` (the code adds heat shimmer and smoke here)
- [ ] keep it in `model.glb` (replacing `_NAS`) or deliver `models/server.glb`, and tell the dev which (T-109 adapts)
- [ ] check that it reads well through the pixel filter at the game camera

### A-006 · Manager face for the satisfaction bar
**Superseded (round 2)**: no more HUD face. Wanted instead: a **boss head model** (A-007) for `Boss.js`, which uses a red-tinted copy of the colleague's head for now.
Status: ready · Priority: P1 · Role: design
Goal: the manager's face sits at the end of the "Satisfaction du N+1" health bar (T-108) and shows how he feels. **5 moods**: happy, neutral, annoyed, angry, furious (red, vein popping, steam). Same framing in every sprite, so swapping them doesn't jump.
Deliver:
- [ ] 5 pixel-art PNGs, square (e.g. 64×64 or 96×96), transparent background, in `public/textures/manager/` named `manager-1.png` (happy) … `manager-5.png` (furious)
- [ ] optional: the bar frame and fill as a sprite, if a drawn bar looks better than CSS
- [ ] style matching the game: VT323 UI, orange `#fcb637` / near-black `#150f00` palette, crude satirical look (a "startup CEO": Patagonia vest, AirPods, too-white teeth)

### A-007 · Boss (N+1) head model
Status: ready · Priority: P2 · Role: design
Goal: the boss who fires you at game over (G-1). He pops over the cubicle wall from the left, like the colleague. Today `Boss.js` uses the colleague's head tinted red as a placeholder.
Done when:
- [ ] `public/models/boss.glb`, same setup as `head.glb` (one textured mesh, unlit, origin at the neck, facing +Z), furious expression
- [ ] add it to `scenes/Main/sources.json` as `bossModel` and swap `headModel` for it in `Boss._createMesh()` (or ask a dev)

### A-002 · Computer screen art for Mail (and Zoom if approved)
Status: ready · Priority: P2 · Role: design
Goal: pixel-art screens at **300×166 px**, matching `wallpaper.png` and the existing `graph-*.png`: a mail notification (exists: `mail-notification.png`), an inbox/email view, a reply-choice layout with a selected state, and a "sent" confirmation.

### A-003 · Cubicle module for the game-over zoom-out
Status: ready · Priority: P2 · Role: design
Goal: a **very low-poly** cubicle (desk + partition walls + a chair + a monitor silhouette) as one mesh with one small bake. It will be instanced hundreds of times, seen from far above. Under ~1k triangles; a 256–512 px texture is enough. Also a simple top-down ceiling grid / floor tile if needed. Deliver as `models/cubicle.glb`.

### A-004 · Re-bake the shared atlas at 2048²
Status: ready · Priority: P3 · Role: design · Do together with A-001
`bake.webp` (from `bake.png`) is 2056×2056. Re-export at 2048×2048 (power of two) when re-baking for the server, then convert to WebP (docs/ART_PIPELINE.md, texture budget).

### A-005 · Key-prompt visuals (optional)
Status: proposed · Priority: P3 · Role: design
T-001 draws keycaps in CSS. If the team wants a more crafted look: 64×64 pixel PNG keycaps (`espace`, letters for the QTE), each with a pressed variant.

---

## Later (approved direction, not now)

### L-001 · Mobile teaser (WebGL)
Status: later · Role: dev + design
Goal: on phones, show a **very short** taste of the game: the desk, one or two touch interactions (e.g. answer the phone, crank the server fan with a swipe), a punchline, then a "Joue à la version complète sur ordinateur" card with a copy-link or share button. Renderer: WebGL (`WebGPURenderer` with forced WebGL backend, or a lighter path); lower pixel ratio.
Until then: keep gameplay logic separate from input code, and don't add desktop-only assumptions to task logic (T-104 should allow a task to be driven by touch later).

---

## Proposals (owner approval needed)

Keep the game simple. These are optional spice, to consider after the core loop works and has been playtested.

- **P-004 · Client choice.** In the phone call, offer "conseil honnête" (low K€, safe) vs "vente agressive" (high K€; sometimes the client calls back furious and costs satisfaction). It's one extra branch in `subtitles.js` and keeps the satire sharp.
- **P-005 · "Note de frais" shop between days.** Spend K€ on one upgrade: an electric fan (the server cools passively), noise-cancelling headphones (the colleague is shorter, but you might miss the ring), a stress ball. Only if runs feel samey after playtesting.
- **P-006 · The boss walks by.** A silhouette crosses the office background now and then. Being on a "non-work" moment (the colleague talking) while he passes costs satisfaction. It needs a simple silhouette asset.

Dropped after the owner's answers (don't re-propose): five-day fixed structure, mystery story about the previous employee, separate stress meter (replaced by the satisfaction meter).
