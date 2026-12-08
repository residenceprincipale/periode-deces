// Single source of truth for gameplay keys. Match on `event.key` (the character),
// so letters work the same on AZERTY and QWERTY layouts.

/** Menus, day panel, game over */
export const CONTINUE_KEYS = [' ', 'Enter']
export const CONTINUE_LABEL = 'ESPACE'
/** Dialogue (phone) and nodding at the colleague: Space only, so Enter stays free for the mail */
export const TALK_KEY = ' '
/** Send the selected mail reply */
export const SEND_KEY = 'Enter'
/** Close the most recent pop-up ad on the computer */
export const CLOSE_KEY = 'Escape'
export const QTE_KEYS = ['z', 'e', 'r']
/** Mute / unmute all sounds (never used as a QTE key) */
export const MUTE_KEY = 'm'
/** Graph steering, mail reply selection */
export const UP_KEY = 'ArrowUp'
export const DOWN_KEY = 'ArrowDown'
/** Graph: hold to fast-forward the line */
export const RIGHT_KEY = 'ArrowRight'

export function matchesKey(event, key) {
	return event.key.toLowerCase() === key.toLowerCase()
}

export function isContinueKey(event) {
	return CONTINUE_KEYS.some((key) => matchesKey(event, key))
}

export function isTalkKey(event) {
	return matchesKey(event, TALK_KEY)
}

// Letter/digit keys only: ignores arrows, modifiers, function keys…
export function isCharacterKey(event) {
	return event.key.length === 1 && event.key !== ' '
}

/**
 * Pixel keycap element, styled by `.keycap` in style.css.
 * @param {string} label text shown on the key
 * @param {{ key?: string, wide?: boolean, className?: string }} options
 */
export function createKeycap(label, { key, wide = false, className = '' } = {}) {
	const element = document.createElement('kbd')
	element.className = `keycap pixelated ${wide ? 'keycap--wide' : ''} ${className}`.trim()
	element.textContent = label.toUpperCase()
	if (key) element.dataset.key = key
	return element
}

/**
 * Replace every `[data-keycap="continue"]` placeholder in the HTML with the continue keycap.
 */
export function mountContinueKeycaps(root = document) {
	root.querySelectorAll('[data-keycap="continue"]').forEach((placeholder) => {
		const keycap = createKeycap(CONTINUE_LABEL, { wide: true, className: placeholder.className })
		placeholder.replaceWith(keycap)
	})
}
