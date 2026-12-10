import { CanvasTexture, SRGBColorSpace } from 'three/webgpu'

// Small textures drawn once in a 2D canvas, for billboard particles (Server.js) and the fan's arrow hint (Fan.js).
// White, so the material color tints them.

export function canvasTexture(width, height, draw) {
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	draw(canvas.getContext('2d'), width, height)
	const texture = new CanvasTexture(canvas)
	texture.colorSpace = SRGBColorSpace
	return texture
}

/** Lumpy soft cloud: a few overlapping radial blobs. `seed` varies the shape. */
export function createPuffTexture(seed = 0) {
	return canvasTexture(64, 64, (ctx, w, h) => {
		const random = mulberry32(seed + 1)
		const blobs = [{ x: 0.5, y: 0.55, r: 0.3 }]
		for (let i = 0; i < 4; i++) {
			const angle = random() * Math.PI * 2
			const distance = 0.1 + random() * 0.08
			blobs.push({ x: 0.5 + Math.cos(angle) * distance, y: 0.5 + Math.sin(angle) * distance, r: 0.16 + random() * 0.1 })
		}
		for (const { x, y, r } of blobs) {
			const gradient = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w)
			gradient.addColorStop(0, 'rgba(255,255,255,0.75)')
			gradient.addColorStop(0.6, 'rgba(255,255,255,0.35)')
			gradient.addColorStop(1, 'rgba(255,255,255,0)')
			ctx.fillStyle = gradient
			ctx.fillRect(0, 0, w, h)
		}
	})
}

/** Thin curved streak fading at both ends: a gust of air */
export function createStreakTexture() {
	return canvasTexture(128, 32, (ctx, w, h) => {
		const gradient = ctx.createLinearGradient(0, 0, w, 0)
		gradient.addColorStop(0, 'rgba(255,255,255,0)')
		gradient.addColorStop(0.35, 'rgba(255,255,255,1)')
		gradient.addColorStop(0.7, 'rgba(255,255,255,0.8)')
		gradient.addColorStop(1, 'rgba(255,255,255,0)')
		ctx.strokeStyle = gradient
		ctx.lineCap = 'round'
		ctx.lineWidth = 3
		ctx.beginPath()
		ctx.moveTo(4, h * 0.7)
		ctx.quadraticCurveTo(w * 0.5, h * 0.05, w - 4, h * 0.55)
		ctx.stroke()
	})
}

/** Tiny seeded random, so puff shapes are the same on every load */
function mulberry32(seed) {
	return () => {
		seed |= 0
		seed = (seed + 0x6d2b79f5) | 0
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

/**
 * Dashed circular arrow turning counter-clockwise (head at the top, pointing left), with a dark pixel shadow.
 * The circle's radius is 0.42 of the texture.
 */
export function createCrankArrowTexture() {
	return canvasTexture(128, 128, (ctx, w) => {
		const c = w / 2
		const r = w * 0.42
		const drawArrow = (dx, dy, color) => {
			ctx.save()
			ctx.translate(dx, dy)
			ctx.strokeStyle = color
			ctx.fillStyle = color
			ctx.lineWidth = w * 0.07
			ctx.setLineDash([w * 0.16, w * 0.07])
			// From the top, clockwise around to the upper left: the head at the top then points the other way (left)
			ctx.beginPath()
			ctx.arc(c, c, r, -Math.PI / 2, -Math.PI / 2 - 0.9 + Math.PI * 2)
			ctx.stroke()
			ctx.beginPath()
			ctx.moveTo(c + w * 0.01, c - r - w * 0.11)
			ctx.lineTo(c - w * 0.15, c - r)
			ctx.lineTo(c + w * 0.01, c - r + w * 0.11)
			ctx.closePath()
			ctx.fill()
			ctx.restore()
		}
		drawArrow(w * 0.02, w * 0.02, '#150f00')
		drawArrow(0, 0, '#ffffff')
	})
}
