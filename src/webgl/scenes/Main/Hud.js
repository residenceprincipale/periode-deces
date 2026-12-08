import { gsap } from 'gsap'

// Manager moods, happiest first. Sprites from A-006: public/textures/manager/manager-<n>.png
// Until they exist, the emoji placeholder is shown.
const MOODS = [
	{ min: 80, emoji: '😀' },
	{ min: 60, emoji: '🙂' },
	{ min: 40, emoji: '😐' },
	{ min: 20, emoji: '😠' },
	{ min: -Infinity, emoji: '🤬' },
]

/** DOM heads-up display: satisfaction bar with the manager's face (top-left), K€ and day (top-right). */
export default class Hud {
	constructor() {
		this._element = document.querySelector('.hud')
		this._manager = this._element.querySelector('.hud-manager')
		this._emoji = this._element.querySelector('.hud-manager__emoji')
		this._sprite = this._element.querySelector('.hud-manager__sprite')
		this._barFill = this._element.querySelector('.hud-bar__fill')
		this._score = this._element.querySelector('.hud-score')
		this._scoreValue = this._element.querySelector('.hud-score__value')
		this._dayValue = this._element.querySelector('.hud-day__value')

		this._spritesAvailable = true
		this._sprite.addEventListener('error', () => {
			this._spritesAvailable = false
			this._sprite.hidden = true
		})
		this._sprite.addEventListener('load', () => (this._emoji.hidden = true))

		this._mood = -1
		this.setSatisfaction(100, 0)
	}

	show() {
		this._element.classList.add('is-visible')
	}

	hide() {
		this._element.classList.remove('is-visible')
	}

	setScore(value, gained = 0) {
		this._scoreValue.textContent = value.toLocaleString('fr-FR')
		if (gained > 0) gsap.fromTo(this._score, { scale: 1.25 }, { scale: 1, duration: 0.3, ease: 'steps(4)' })
	}

	/** 🔇 next to the score while the sound is off (M) */
	setMuted(muted) {
		this._element.querySelector('.hud-mute')?.classList.toggle('is-visible', muted)
	}

	setDay(day) {
		this._dayValue.textContent = day
	}

	/**
	 * @param {number} value 0–100
	 * @param {number} change what just happened (negative = loss), for feedback
	 */
	setSatisfaction(value, change = 0) {
		const clamped = Math.max(0, Math.min(100, value))
		gsap.to(this._barFill, { width: `${Math.ceil(clamped / 5) * 5}%`, duration: 0.4, ease: 'steps(6)' })

		const mood = MOODS.findIndex(({ min }) => clamped >= min)
		if (mood !== this._mood) {
			this._mood = mood
			this._element.dataset.mood = String(mood + 1)
			this._emoji.textContent = MOODS[mood].emoji
			if (this._spritesAvailable) this._sprite.src = `/textures/manager/manager-${mood + 1}.png`
		}

		if (change < 0) {
			gsap.fromTo(this._manager, { x: -6 }, { x: 0, duration: 0.4, ease: 'steps(6)' })
		}
	}
}
