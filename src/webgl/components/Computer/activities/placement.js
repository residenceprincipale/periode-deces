// The computer's HTML screen (.computer-screen-ui) is designed at 300×166 px, with a taskbar at the bottom.
export const SCREEN = { width: 300, height: 166, taskbar: 15, margin: 3 }
// …and rendered at this many times that size (CSS zoom), so text and canvases stay sharp once stretched in 3D
export const SCREEN_RESOLUTION = 4

/**
 * Put an absolutely positioned window at a random spot on the screen, fully visible, above the taskbar.
 * The element needs a fixed size in px (it may be hidden with visibility: hidden, not display: none).
 */
export function placeRandomly(element) {
	const { width, height, taskbar, margin } = SCREEN
	const freeX = Math.max(0, width - element.offsetWidth - margin * 2)
	const freeY = Math.max(0, height - taskbar - element.offsetHeight - margin * 2)
	element.style.left = `${Math.round(margin + Math.random() * freeX)}px`
	element.style.top = `${Math.round(margin + Math.random() * freeY)}px`
}
