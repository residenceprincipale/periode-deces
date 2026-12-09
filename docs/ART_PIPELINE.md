# Art pipeline: guide for designers (and their AI agents)

This is how 3D models, bakes and UI art get into the game, and what the code expects from them.
Work to do: see [TASKS.md](../TASKS.md), tasks with `Role: design`. Game context: [AGENTS.md §1](../AGENTS.md).

> **Agents helping a designer:** a designer works in Blender, not in the code. Explain steps in Blender terms, and do the code side for them (adding to `sources.json`, renaming lookups, checking it in the browser). Never rename an object in a model without updating the code that looks it up (table in §4).

---

## 1. The look, and why it matters for your files

- **Everything is unlit and baked.** There are no lights in the scene. Every surface is `MeshBasicMaterial` with a baked texture, so what you bake is exactly what's shown. Lighting, AO and shadows must be in the bake.
- **The screen goes through a pixelation and colour-reduction filter**: 2 px pixels and 17 colour levels per channel (`src/webgl/core/Renderer.js`). Fine detail and subtle gradients disappear. Favour bold shapes, strong contrast and readable silhouettes. Textures can stay modest in resolution.
- **Effects are done in code**: blinking lights, glow, heat shimmer, smoke, colour tints. Model the parts that need to move or light up as **separate named objects**, and the code animates them.
- The camera is fixed: at `(0, 2.6, 4)` looking at `(0, 1.9, 0)`, FOV 33°. Only what that view sees matters. Don't spend time on hidden sides.
- Satire tone: cheap, worn office kit, slightly absurd. Exaggerate.

## 2. Export settings (Blender → glTF)

| Setting | Value |
|---|---|
| Format | glTF Binary (`.glb`) |
| Compression | **Draco mesh compression ON** (every current model uses it) |
| Up axis | +Y up (Blender's default glTF export) |
| Units | 1 Blender unit = 1 three.js unit (≈ metres). The desk top sits at about y = 1.7. |
| Include | UVs, normals. Materials and images: **not needed** for atlas-baked props (the code assigns materials, and bakes ship as separate PNGs). |
| Transforms | **Export desk props in place** (their final position in the master scene, not at the origin). The code doesn't reposition the desk, fan, phone, computer or server. Exceptions: background and wall fan, which are positioned in code via `settings.js`. |
| Modifiers | Apply before export. Origins/pivots matter for anything the code rotates (see §4). |

Put the file in `public/models/`. Keep the existing file names when replacing a model, so no code change is needed.

## 3. Textures and bakes

| Texture | Used by | UV map | Notes |
|---|---|---|---|
| `public/textures/bake.webp` | desk (`model.glb`), fan, phone, computer, the **server** once it's baked | **second UV map (UV1 / `TEXCOORD_1`)** | One shared atlas. Every object on it needs **two UV maps**, and the bake goes on the second one. It's currently 2056×2056; prefer **2048×2048** for the next re-bake. Export PNG from Blender, then convert: `cwebp -q 90 bake.png -o bake.webp` |
| `public/textures/bake-background-3.webp` | office background (`background-3.glb`) | first UV map (UV0) | 2048×2048, own bake (WebP q90, like the desk bake) |
| `public/textures/wallfan/*` | wall fan parts | UV0 | `motor.png`, `wallmount.png` and `pantie-bill-2.webp` (shared by the banknote and the panties) at 512² |
| `head.glb` embedded texture | colleague head | UV0 | the texture is **inside** the glb, with an unlit material (`KHR_materials_unlit`); the code keeps it as-is |
| `public/textures/post-it/*` | post-its and posters | none (flat planes made in code) | just swap the image; keep it square-ish |

- Save bakes as **PNG, sRGB**. Textures applied to glTF models are loaded with `flipY: false` (set in `src/webgl/scenes/Main/sources.json`), so bake exactly as Blender shows it. Don't flip.
- A new bake atlas or texture needs an entry in `src/webgl/scenes/Main/sources.json`. Ask your agent to add it.

## 4. Object names the code depends on (contract)

Renaming any of these breaks the game. The left column is the file, the right is what the code does with each name.

| File | Object names | What the code does |
|---|---|---|
| `models/model.glb` (desk) | `desk`, `Tiroire*`, `Souris`, `Paper`, `Cork` | static, atlas material |
| | **`_NAS`** | **the server** cooled by the fan. Today the code paints it flat dark grey (`0x333333`), with no bake. See task A-001. |
| `models/fan.glb` | `FAN` (parent), `BAS`, `HAUT` | static |
| | **`HELICES`** | the blades. The player drags them, and they rotate around their **local X axis**, so the pivot must be the blade hub. |
| | **`BOUTON`** | the warning light. It gets its own material and blinks red when the server needs cooling. |
| `models/Phone/Phone.glb` | **`tel`** | the handset: shakes when ringing, flies up to the camera when answered, returns on hang-up |
| | **`base`** | the speech bubble is anchored here |
| | `Bouton` | static (vertex colours are present but unused) |
| `models/computer.glb` | `Computer` | the monitor and tower. **The HTML screen is placed at a hard-coded point** `(0.06, 2.17, -0.47)` in `Computer/index.js`. If the monitor moves, tell a dev. |
| | **`keys`** (parent) and children named after browser key codes: `KeyA`…`KeyZ`, `Digit0`…`Digit9`, `Space`, `ArrowUp`, `Enter`, `ShiftLeft`, … | each key moves down 0.01 when the matching real key is pressed. One object per key, origin on the key, and names must match [KeyboardEvent.code](https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_code_values_values) exactly. |
| `models/head.glb` | `HEAD` | the colleague; the code slides it up over the cubicle wall and bobs it while talking |
| `models/wall-fan.glb` | `fan-base`, `fan` (swings left/right), `fan-pale` (blades, spin around local **Z**) | animated in code |
| | **`bill`**, **`pantie`** | flutter in the wind (vertex shader). The flutter amplitude follows **UV x: 0 at the attached edge → 1 at the free edge**. Keep that UV orientation. |
| `models/background-3.glb` | `wall`, `wall_2`, `ceilling`, `floor`, `pillar`, … | static office; one bake |

## 5. Adding or replacing a model: checklist

1. Model and bake in Blender, following §1–§3. Name the moving or lit parts clearly (lowercase-with-dashes for new files).
2. Export to `public/models/` (same file name if replacing).
3. If new: ask your agent to add it to `src/webgl/scenes/Main/sources.json` and hook it into the code. For a static prop, that's a few lines in a component.
4. Run `bun run dev`, open `http://localhost:3000/#debug`. The debug panel lets you move objects that have a `settings.js` and **Save** their position back to the code.
5. Check it **through the pixel filter**: what looks fine in Blender may turn to mush at 2 px pixels with reduced colours.
6. Commit the `.glb` and textures together, with a gitmoji message (`🍱 : new server model`).

## 6. UI art (screens, HUD, overlays)

- The computer screen is HTML rendered in 3D. Its **design size is 300×166 px** (the code renders it 4× for sharpness, so 2× or 4× art stays crisp), so design screen mockups at that size or a multiple of it. Existing assets: `public/wallpaper.png` (960×540, scaled down), `public/*-notification.png`. The trading window, mail window and ads are plain CSS (`.trade-window`, `.mail-window`, `.ad` in `style.css`): restyle them or swap in images freely.
- Overlays (start menu, "JOUR X" panel, game over) are HTML and CSS in `src/index.html` and `src/style.css`. Font: VT323. Palette so far: orange `#fcb637`, near-black `#150f00`, white.
- Key prompts are drawn as **pixel CSS keycaps** (T-001), not images. If you want sprite keycaps instead, deliver one PNG per key at 64×64 with a pressed variant.

## Texture budget (performance)

The game targets low-end laptops and renders at half resolution, so big textures are wasted memory:
- Small props (post-its, posters, stickers, sprites): **512²** at most.
- Bakes: 2048², shipped as **WebP quality 90** (`cwebp -q 90 in.png -o out.webp`), about a quarter of the PNG size. Keep the PNG in your Blender project, not in `public/`.
- Sounds: MP3 (or a short WAV only for tiny UI blips). A 20 s WAV is ~2 MB; the same MP3 is ~200 KB (`lame -m m -b 80 in.wav out.mp3`).
