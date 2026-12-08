// HTML overlays are designed at 1440×900 CSS px. `--ui-scale` (set on <html>) shrinks or grows them with the window.
// In style.css: `zoom: var(--ui-scale)` for overlays anchored by CSS, `scale: var(--ui-scale)` for the ones
// JS positions with left/top (zoom would scale their coordinates too).
const BASE_WIDTH = 1440
const BASE_HEIGHT = 900
const MIN_SCALE = 0.6
const MAX_SCALE = 2

export function mountUiScale() {
	const update = () => {
		const scale = Math.min(innerWidth / BASE_WIDTH, innerHeight / BASE_HEIGHT)
		const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale))
		document.documentElement.style.setProperty('--ui-scale', clamped.toFixed(3))
	}
	update()
	addEventListener('resize', update)
}
