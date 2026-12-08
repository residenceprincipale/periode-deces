import { gsap } from 'gsap'
import EventEmitter from '@/webgl/core/EventEmitter'
import gameSettings from '@/game-settings.json'
import { UP_KEY, DOWN_KEY } from '@/webgl/utils/keyboardControls.js'

const SETTINGS = gameSettings.tasks.computer
const TARGET_POINTS = 12
// Average distance to the curve (in screen heights) is multiplied by this: 0.25 away on average = 0%
const ACCURACY_STRICTNESS = 4

/**
 * "KP Invest" trading activity on the computer screen.
 * A random target curve is drawn in grey; the player's line moves right on its own
 * and ↑/↓ steer it. Accuracy (how close the line stays to the curve) decides the reward.
 *
 * All gameplay coordinates are normalized (0–1, y = 0 at the top) and scaled when drawing,
 * so the canvas size doesn't matter.
 *
 * Emits 'end' once the line reaches the right edge; read `this.result` then.
 */
export default class Graph extends EventEmitter {
	constructor() {
		super()

		this._element = document.body.querySelector('.graph')
		this._notification = this._element.querySelector('.notification')
		this._activity = this._element.querySelector('.activity')
		this._graphCanvas = this._element.querySelector('.canvas')
		this._scoreNumber = this._element.querySelector('.number')
		this._completedElement = this._element.querySelector('.completed')

		this.isGameActive = false
		this.result = { accuracy: 0, reward: 0, failed: false }
		this._target = []
		this._line = []
	}

	// ─── Notification (task showing) ──────────────────────────────────────────

	showTask() {
		this._clearMiss()
		this._notification.classList.add('is-visible')
	}

	/** 0 → 1 while the notification waits; wiggles when time is almost up */
	setUrgency(urgency) {
		this._notification.classList.toggle('is-urgent', urgency > 0.6)
	}

	missTask() {
		this._notification.classList.remove('is-urgent')
		this._notification.classList.add('is-missed')
		this._missCall = gsap.delayedCall(0.8, () => this.reset())
	}

	_clearMiss() {
		this._missCall?.kill()
		this._missCall = null
		this._notification.classList.remove('is-missed', 'is-urgent')
	}

	// ─── Activity (task playing) ──────────────────────────────────────────────

	playTask() {
		this._notification.classList.remove('is-visible', 'is-urgent')
		this._activity.classList.add('is-visible')
		this._setupCanvas()

		this._target = this._generateTarget()
		this._x = 0
		this._y = this._targetYAt(0)
		this._line = [{ x: this._x, y: this._y }]
		this._errorSum = 0
		this._samples = 0
		this._steer = 0

		addEventListener('keydown', this._handleKeyDown)
		addEventListener('keyup', this._handleKeyUp)
		this.isGameActive = true
	}

	/** Random walk across the screen: a believable stock chart */
	_generateTarget() {
		const points = []
		let y = 0.3 + Math.random() * 0.4
		for (let i = 0; i < TARGET_POINTS; i++) {
			points.push({ x: i / (TARGET_POINTS - 1), y })
			y = Math.min(0.9, Math.max(0.1, y + (Math.random() - 0.5) * 0.8))
		}
		return points
	}

	_targetYAt(x) {
		const t = x * (TARGET_POINTS - 1)
		const i = Math.min(TARGET_POINTS - 2, Math.floor(t))
		const a = this._target[i]
		const b = this._target[i + 1]
		return a.y + (b.y - a.y) * (t - i)
	}

	update(delta = 0) {
		if (!this.isGameActive) return

		this._x = Math.min(1, this._x + delta / SETTINGS.graphDuration)
		this._y = Math.min(1, Math.max(0, this._y + this._steer * SETTINGS.graphSteer * delta))
		this._line.push({ x: this._x, y: this._y })

		this._errorSum += Math.abs(this._y - this._targetYAt(this._x))
		this._samples++

		this._draw()

		if (this._x >= 1) this._finish()
	}

	/** 1 = perfect, 0 = on average a quarter of the screen away from the curve */
	get accuracy() {
		if (!this._samples) return 1
		return Math.max(0, 1 - (this._errorSum / this._samples) * ACCURACY_STRICTNESS)
	}

	_finish() {
		this.isGameActive = false
		this._removeKeys()

		const accuracy = this.accuracy
		const failed = accuracy < SETTINGS.failBelowAccuracy
		const reward = Math.round(SETTINGS.reward * accuracy)
		this.result = { accuracy, reward, failed }

		// Blink the "completed" stamp, then tell the computer
		gsap.to(this._completedElement, {
			duration: 0.4,
			autoAlpha: 1,
			repeat: 4,
			yoyo: true,
			ease: 'steps(1)',
			onComplete: () => this.trigger('end'),
		})
	}

	hide() {
		this._activity.classList.remove('is-visible')
		gsap.set(this._completedElement, { autoAlpha: 0 })
	}

	reset() {
		this.isGameActive = false
		this._removeKeys()

		gsap.killTweensOf(this._completedElement)
		this._clearMiss()
		this._notification.classList.remove('is-visible')
		this._activity.classList.remove('is-visible')
		gsap.set(this._completedElement, { autoAlpha: 0 })
	}

	resize() {
		this._setupCanvas()
		if (this.isGameActive) this._draw()
	}

	// ─── Input ────────────────────────────────────────────────────────────────

	_handleKeyDown = (event) => {
		if (event.key === UP_KEY) this._steer = -1
		else if (event.key === DOWN_KEY) this._steer = 1
	}

	_handleKeyUp = (event) => {
		if ((event.key === UP_KEY && this._steer === -1) || (event.key === DOWN_KEY && this._steer === 1)) {
			this._steer = 0
		}
	}

	_removeKeys() {
		removeEventListener('keydown', this._handleKeyDown)
		removeEventListener('keyup', this._handleKeyUp)
		this._steer = 0
	}

	// ─── Drawing ──────────────────────────────────────────────────────────────

	_setupCanvas() {
		this._width = this._graphCanvas.clientWidth
		this._height = this._graphCanvas.clientHeight
		if (!this._width || !this._height) return

		this._graphCanvas.width = this._width
		this._graphCanvas.height = this._height
		this.context = this._graphCanvas.getContext('2d')
		this.context.imageSmoothingEnabled = false
	}

	_draw() {
		if (!this.context) return
		const ctx = this.context
		const w = this._width
		const h = this._height

		ctx.fillStyle = '#FFFFFF'
		ctx.fillRect(0, 0, w, h)

		// Grid
		ctx.strokeStyle = '#EEEEEE'
		ctx.lineWidth = 1
		for (let y = 0; y <= h; y += h / 8) this._segment(0, y, w, y)
		for (let x = 0; x <= w; x += w / 10) this._segment(x, 0, x, h)

		// Target curve
		ctx.strokeStyle = '#BBBBBB'
		ctx.beginPath()
		this._target.forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h)))
		ctx.stroke()

		// Player line: green going up, red going down
		ctx.lineWidth = 2
		for (let i = 1; i < this._line.length; i++) {
			const prev = this._line[i - 1]
			const curr = this._line[i]
			ctx.strokeStyle = curr.y < prev.y ? '#1f9d3a' : curr.y > prev.y ? '#e0201b' : '#333333'
			this._segment(prev.x * w, prev.y * h, curr.x * w, curr.y * h)
		}

		const percent = Math.round(this.accuracy * 100)
		this._scoreNumber.textContent = `${percent}%`
		this._scoreNumber.style.backgroundColor = this.accuracy >= SETTINGS.failBelowAccuracy ? 'green' : 'red'
	}

	_segment(x1, y1, x2, y2) {
		this.context.beginPath()
		this.context.moveTo(x1, y1)
		this.context.lineTo(x2, y2)
		this.context.stroke()
	}
}
