import { Vector3 } from 'three/webgpu'
import Experience from 'core/Experience.js'
import { gsap } from 'gsap'

const projected = new Vector3()

/** World position → CSS pixel position on screen (for HTML overlays). */
export function worldToScreen(worldPosition) {
	const { camera, sizes } = new Experience()
	projected.copy(worldPosition).project(camera.instance)
	return {
		x: (projected.x * 0.5 + 0.5) * sizes.width,
		y: (-projected.y * 0.5 + 0.5) * sizes.height,
		visible: projected.z < 1,
	}
}

/**
 * Pixel text that pops at a world position and floats up, e.g. "+10 K€" or "Raté !".
 * @param {Vector3} worldPosition
 * @param {string} text
 * @param {'gain'|'loss'|'info'} tone
 */
export function floatingText(worldPosition, text, tone = 'info') {
	const { x, y } = worldToScreen(worldPosition)
	const element = document.createElement('div')
	element.className = `floating-text floating-text--${tone} pixelated`
	element.textContent = text
	element.style.left = `${x}px`
	element.style.top = `${y}px`
	document.body.appendChild(element)

	gsap
		.timeline({ onComplete: () => element.remove() })
		.from(element, { scale: 0.4, duration: 0.2, ease: 'steps(4)' })
		.to(element, { y: -70, duration: 1.2, ease: 'steps(12)' }, 0)
		.to(element, { autoAlpha: 0, duration: 0.3, ease: 'steps(3)' }, 0.9)
}

/**
 * Big rubber stamp slammed at a world position, e.g. "RATÉ" on a missed task. Replaces the camera shake (G-4c).
 * @param {Vector3} worldPosition
 * @param {string} text
 * @param {'loss'|'warn'} tone
 */
export function stamp(worldPosition, text, tone = 'loss') {
	const { x, y } = worldToScreen(worldPosition)
	const element = document.createElement('div')
	element.className = `stamp stamp--${tone} pixelated`
	element.textContent = text
	element.style.left = `${x}px`
	element.style.top = `${y}px`
	element.style.rotate = `${-14 + Math.random() * 10}deg`
	document.body.appendChild(element)

	gsap
		.timeline({ onComplete: () => element.remove() })
		.from(element, { scale: 2.6, autoAlpha: 0, duration: 0.12, ease: 'steps(3)' })
		.to(element, { autoAlpha: 0, duration: 0.3, ease: 'steps(3)' }, 1.1)
}
