import { gsap } from 'gsap'
import { setStyle } from '@/webgl/utils/dom.js'

/**
 * DOM heads-up display.
 * Top-left: today's K€ goal bar ("Objectif du jour"), with a pace marker showing where you should be by now.
 * Top-right: total K€, day, mute icon.
 */
export default class Hud {
	constructor() {
		this._element = document.querySelector('.hud')
		this._goal = this._element.querySelector('.hud-goal')
		this._goalIcon = this._element.querySelector('.hud-goal__icon')
		this._goalLabel = this._element.querySelector('.hud-label')
		this._barFill = this._element.querySelector('.hud-bar__fill')
		this._barText = this._element.querySelector('.hud-bar__text')
		this._pace = this._element.querySelector('.hud-bar__pace')
		this._score = this._element.querySelector('.hud-score')
		this._scoreValue = this._element.querySelector('.hud-score__value')
		this._dayValue = this._element.querySelector('.hud-day__value')
		this._reached = false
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
	 * @param {number} earned K€ earned today
	 * @param {number} goal K€ to reach today
	 * @returns {boolean} true the moment the goal gets reached (for a one-off celebration)
	 */
	setGoal(earned, goal) {
		const ratio = Math.min(1, earned / goal)
		gsap.to(this._barFill, { width: `${Math.floor(ratio * 20) * 5}%`, duration: 0.4, ease: 'steps(6)' })
		this._barText.textContent = `${earned.toLocaleString('fr-FR')} / ${goal.toLocaleString('fr-FR')} K€`

		const reached = earned >= goal
		const justReached = reached && !this._reached
		this._reached = reached
		this._goal.classList.toggle('is-reached', reached)
		this._goalLabel.textContent = reached ? 'Objectif atteint !' : 'Objectif du jour'
		if (justReached) gsap.fromTo(this._goal, { scale: 1.15 }, { scale: 1, duration: 0.5, ease: 'steps(5)' })
		return justReached
	}

	/**
	 * Where you should be by now (0 → 1 of the day). The bar turns orange/red when you're behind.
	 * @param {number} dayProgress 0 → 1
	 * @param {number} deficit how far behind the pace, in share of the goal (≤ 0 = on track)
	 */
	setPace(dayProgress, deficit) {
		// Half-percent steps: the bar is ~300 px wide, finer moves aren't visible
		setStyle(this._pace, 'left', `${Math.round(Math.min(100, dayProgress * 100) * 2) / 2}%`)
		const status = this._reached ? 'reached' : deficit > 0.3 ? 'late' : deficit > 0.1 ? 'behind' : 'ok'
		if (this._goal.dataset.status !== status) this._goal.dataset.status = status
	}
}
