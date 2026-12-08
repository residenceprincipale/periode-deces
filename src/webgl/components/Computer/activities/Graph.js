import { gsap } from 'gsap'
import EventEmitter from '@/webgl/core/EventEmitter'
import gameSettings from '@/game-settings.json'
import { UP_KEY, DOWN_KEY, RIGHT_KEY } from '@/webgl/utils/keyboardControls.js'
import { resolveText } from '@/webgl/utils/text.js'
import { beep } from '@/webgl/utils/sound.js'
import { placeRandomly, SCREEN_RESOLUTION } from './placement.js'

const SETTINGS = gameSettings.tasks.computer
const TARGET_POINTS = 12
// Average distance to the curve (in screen heights) is multiplied by this: 0.25 away on average = 0%
const ACCURACY_STRICTNESS = 4
// Closer than this to the curve (in chart heights) = "aligned": green dot, ✓ badge
const ALIGNED_DISTANCE = 0.06

// Dark exchange palette
const COLORS = {
	background: '#0b0e11',
	grid: '#1e2329',
	target: '#5e6673',
	zone: 'rgba(240, 185, 11, 0.08)',
	up: '#0ecb81',
	down: '#f6465d',
	flat: '#eaecef',
}

/**
 * "KP Invest" trading activity on the computer screen: a dark exchange window ({crypto}/USDT).
 * The dashed grey curve is the "market"; the player's line moves right on its own, ↑/↓ steer it,
 * → (held) fast-forwards it. Accuracy (how close the line stays to the curve) decides the reward;
 * fast-forwarding doesn't pay more, it just frees you sooner.
 *
 * Gameplay coordinates are normalized (0–1, y = 0 at the top) and scaled when drawing.
 * Emits 'end' once the line reaches the right edge; read `this.result` then.
 */
export default class Graph extends EventEmitter {
	constructor() {
		super()

		this._element = document.body.querySelector('.graph')
		this._notification = this._element.querySelector('.notification')
		this._activity = this._element.querySelector('.activity')
		this._graphCanvas = this._element.querySelector('.canvas')
		this._pairElement = this._element.querySelector('.trade-pair')
		this._tickerElement = this._element.querySelector('.trade-ticker')
		this._priceElement = this._element.querySelector('.trade-price')
		this._changeElement = this._element.querySelector('.trade-change')
		this._accuracyElement = this._element.querySelector('.trade-accuracy__value')
		this._statusElement = this._element.querySelector('.trade-status')
		this._boostElement = this._element.querySelector('.trade-help__boost')
		this._stampElement = this._element.querySelector('.trade-stamp')

		this.isGameActive = false
		this.result = { accuracy: 0, reward: 0, failed: false }
		this._target = []
		this._line = []
	}

	// ─── Notification (task showing) ──────────────────────────────────────────

	showTask() {
		this._clearMiss()
		placeRandomly(this._notification)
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
		placeRandomly(this._activity)
		this._activity.classList.add('is-visible')
		this._setupCanvas()

		this._pairElement.textContent = resolveText('{crypto}/USDT')
		this._basePrice = Math.pow(10, Math.random() * 4 - 2) // 0.01 → 100
		this._target = this._generateTarget()
		this._x = 0
		this._y = this._targetYAt(0)
		this._line = [{ x: this._x, y: this._y }]
		this._errorSum = 0
		this._steer = 0
		this._boost = false
		this._aligned = true
		this._setAligned(true, 0)

		addEventListener('keydown', this._handleKeyDown)
		addEventListener('keyup', this._handleKeyUp)
		this.isGameActive = true
		this._draw()
	}

	/** Random walk across the screen: a believable chart. It always opens with a drop (y goes down the screen). */
	_generateTarget() {
		const points = []
		let y = 0.2 + Math.random() * 0.2
		for (let i = 0; i < TARGET_POINTS; i++) {
			points.push({ x: i / (TARGET_POINTS - 1), y })
			const step = i === 0 ? 0.15 + Math.random() * 0.2 : (Math.random() - 0.5) * 0.8
			y = Math.min(0.9, Math.max(0.1, y + step))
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

		const speed = this._boost ? SETTINGS.graphBoostFactor : 1
		const dx = Math.min(1 - this._x, (delta * speed) / SETTINGS.graphDuration)
		this._x += dx
		this._y = Math.min(1, Math.max(0, this._y + this._steer * SETTINGS.graphSteer * delta))
		this._line.push({ x: this._x, y: this._y })

		// Error weighted by the distance covered, so fast-forwarding neither helps nor hurts
		const error = this._y - this._targetYAt(this._x)
		this._errorSum += Math.abs(error) * dx
		this._setAligned(Math.abs(error) < ALIGNED_DISTANCE, error)

		this._draw()

		if (this._x >= 1) this._finish()
	}

	/** 1 = perfect, 0 = on average a quarter of the screen away from the curve */
	get accuracy() {
		if (!this._x) return 1
		return Math.max(0, 1 - (this._errorSum / this._x) * ACCURACY_STRICTNESS)
	}

	/** Live "am I on the curve?" badge, with a tiny tick when you get back on it */
	_setAligned(aligned, error) {
		const hint = aligned ? 'ALIGNÉ ✓' : error > 0 ? '▲ REMONTE' : '▼ DESCENDS'
		if (this._statusElement.textContent !== hint) this._statusElement.textContent = hint
		this._statusElement.classList.toggle('is-off', !aligned)
		if (aligned && !this._aligned) beep({ frequency: 1760, duration: 0.03, volume: 0.015 })
		this._aligned = aligned
	}

	_finish() {
		this.isGameActive = false
		this._removeKeys()

		const accuracy = this.accuracy
		const failed = accuracy < SETTINGS.failBelowAccuracy
		const reward = Math.round(SETTINGS.reward * accuracy)
		this.result = { accuracy, reward, failed }

		this._stampElement.textContent = failed ? 'POSITION LIQUIDÉE' : `ORDRE EXÉCUTÉ +${reward} K€`
		this._stampElement.classList.toggle('is-wrong', failed)

		// Blink the stamp, then tell the computer
		gsap.to(this._stampElement, {
			duration: 0.3,
			autoAlpha: 1,
			repeat: 4,
			yoyo: true,
			ease: 'steps(1)',
			onComplete: () => this.trigger('end'),
		})
	}

	hide() {
		this._activity.classList.remove('is-visible')
		gsap.set(this._stampElement, { autoAlpha: 0 })
	}

	reset() {
		this.isGameActive = false
		this._removeKeys()

		gsap.killTweensOf(this._stampElement)
		this._clearMiss()
		this._notification.classList.remove('is-visible')
		this._activity.classList.remove('is-visible')
		gsap.set(this._stampElement, { autoAlpha: 0 })
	}

	resize() {
		this._setupCanvas()
		if (this.isGameActive) this._draw()
	}

	// ─── Input ────────────────────────────────────────────────────────────────

	_handleKeyDown = (event) => {
		if (event.key === UP_KEY) this._steer = -1
		else if (event.key === DOWN_KEY) this._steer = 1
		else if (event.key === RIGHT_KEY) this._setBoost(true)
	}

	_handleKeyUp = (event) => {
		if ((event.key === UP_KEY && this._steer === -1) || (event.key === DOWN_KEY && this._steer === 1)) {
			this._steer = 0
		} else if (event.key === RIGHT_KEY) this._setBoost(false)
	}

	_setBoost(boost) {
		this._boost = boost
		this._boostElement.classList.toggle('is-active', boost)
	}

	_removeKeys() {
		removeEventListener('keydown', this._handleKeyDown)
		removeEventListener('keyup', this._handleKeyUp)
		this._steer = 0
		this._setBoost(false)
	}

	// ─── Drawing ──────────────────────────────────────────────────────────────

	_setupCanvas() {
		this._width = this._graphCanvas.clientWidth
		this._height = this._graphCanvas.clientHeight
		if (!this._width || !this._height) return

		// Backing store at the screen's render resolution, drawing in design px
		this._graphCanvas.width = this._width * SCREEN_RESOLUTION
		this._graphCanvas.height = this._height * SCREEN_RESOLUTION
		this.context = this._graphCanvas.getContext('2d')
		this.context.setTransform(SCREEN_RESOLUTION, 0, 0, SCREEN_RESOLUTION, 0, 0)
		this.context.lineJoin = 'round'
	}

	_draw() {
		if (!this.context) return
		const ctx = this.context
		const w = this._width
		const h = this._height

		ctx.fillStyle = COLORS.background
		ctx.fillRect(0, 0, w, h)

		// Grid
		ctx.strokeStyle = COLORS.grid
		ctx.lineWidth = 1
		ctx.setLineDash([])
		for (let i = 1; i < 4; i++) this._segment(0, Math.round((i * h) / 4) + 0.5, w, Math.round((i * h) / 4) + 0.5)
		for (let i = 1; i < 6; i++) this._segment(Math.round((i * w) / 6) + 0.5, 0, Math.round((i * w) / 6) + 0.5, h)

		// "Aligned" zone around the market curve, then the curve itself (dashed grey)
		ctx.strokeStyle = COLORS.zone
		ctx.lineWidth = ALIGNED_DISTANCE * 2 * h
		this._polyline(this._target)
		ctx.strokeStyle = COLORS.target
		ctx.lineWidth = 1
		ctx.setLineDash([3, 2])
		this._polyline(this._target)
		ctx.setLineDash([])

		// Player line: green going up, red going down
		ctx.lineWidth = 1.5
		ctx.lineCap = 'round'
		for (let i = 1; i < this._line.length; i++) {
			const prev = this._line[i - 1]
			const curr = this._line[i]
			ctx.strokeStyle = curr.y < prev.y ? COLORS.up : curr.y > prev.y ? COLORS.down : COLORS.flat
			this._segment(prev.x * w, prev.y * h, curr.x * w, curr.y * h)
		}

		// Line head: green when on the curve, red when off
		const head = this._line[this._line.length - 1]
		ctx.fillStyle = this._aligned ? COLORS.up : COLORS.down
		ctx.beginPath()
		ctx.arc(head.x * w, head.y * h, 2.5, 0, Math.PI * 2)
		ctx.fill()
		ctx.lineCap = 'butt'

		this._drawTicker()
	}

	/** Fake price from the line's height, change since the open, live accuracy */
	_drawTicker() {
		const start = this._line[0].y
		const change = (start - this._y) * 0.6 // up the screen = price up
		const price = this._basePrice * (1 + change)
		const digits = price < 1 ? 4 : 2
		this._priceElement.textContent = price.toLocaleString('fr-FR', {
			minimumFractionDigits: digits,
			maximumFractionDigits: digits,
		})
		this._changeElement.textContent = `${change >= 0 ? '+' : '−'}${Math.abs(change * 100)
			.toFixed(2)
			.replace('.', ',')} %`
		this._tickerElement.classList.toggle('is-down', change < 0)

		const accuracy = this.accuracy
		this._accuracyElement.textContent = `${Math.round(accuracy * 100)} %`
		this._accuracyElement.classList.toggle('is-low', accuracy < SETTINGS.failBelowAccuracy)
	}

	_polyline(points) {
		const ctx = this.context
		ctx.beginPath()
		points.forEach((p, i) =>
			i ? ctx.lineTo(p.x * this._width, p.y * this._height) : ctx.moveTo(p.x * this._width, p.y * this._height),
		)
		ctx.stroke()
	}

	_segment(x1, y1, x2, y2) {
		this.context.beginPath()
		this.context.moveTo(x1, y1)
		this.context.lineTo(x2, y2)
		this.context.stroke()
	}
}
