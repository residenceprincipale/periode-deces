import { gsap } from 'gsap'
import ads from '@/ads.js'
import gameSettings from '@/game-settings.json'
import { createTextContext } from '@/webgl/utils/text.js'
import { CLOSE_KEY, matchesKey } from '@/webgl/utils/keyboardControls.js'
import { beep } from '@/webgl/utils/sound.js'
import { placeRandomly } from './activities/placement.js'

const SETTINGS = gameSettings.ads
// [background, title bar]: loud on purpose
const COLORS = [
	['#fff36b', '#d42a7a'],
	['#7dfcff', '#1a3fd6'],
	['#b6ff6b', '#0a8a2a'],
	['#ffb3e6', '#8a0aa8'],
	['#ffd08a', '#d93025'],
]

/**
 * Pop-up ads on the computer screen (G-3c): pure nuisance. While the computer has something going on
 * (notification or activity), an ad pops every few seconds at a random spot, on top of everything.
 * Close the most recent with Échap, or any one with its ✕. Clicking the ad itself opens another one.
 *
 * Driven by Computer: `interval` (seconds between ads today, or null = not unlocked yet) is set by Main
 * each day, `update(delta)` runs while the computer task isn't idle, `reset()` closes them all.
 */
export default class Ads {
	constructor() {
		this._container = document.body.querySelector('.computer-screen-ui .ads')
		this._open = []
		this.interval = null
		this._timer = 0
		this._last = null

		addEventListener('keydown', this._handleKeyDown)
	}

	update(delta) {
		if (!this.interval) return
		this._timer -= delta
		if (this._timer > 0) return
		this._timer = this.interval * (0.6 + Math.random() * 0.8)
		if (this._open.length < SETTINGS.maxOpen) this.open()
	}

	/** Wait a bit before the first ad of a computer session */
	rearm() {
		if (this.interval) this._timer = this.interval * (0.3 + Math.random() * 0.5)
	}

	open() {
		const t = createTextContext()
		this._last = this._pick()

		const element = document.createElement('div')
		element.className = 'ad'
		element.innerHTML = `
			<div class="ad__bar"><span class="ad__title"></span><button class="ad__close" type="button">✕</button></div>
			<p class="ad__text"></p>
			<span class="ad__cta"></span>`
		element.querySelector('.ad__title').textContent = t(this._last.title)
		element.querySelector('.ad__text').textContent = t(this._last.text)
		element.querySelector('.ad__cta').textContent = t(this._last.cta)
		const [background, bar] = COLORS[Math.floor(Math.random() * COLORS.length)]
		element.style.setProperty('--ad-bg', background)
		element.style.setProperty('--ad-bar', bar)

		// The screen UI opens the computer task on click: ads swallow their own clicks
		element.addEventListener('click', (event) => {
			event.stopPropagation()
			if (event.target.closest('.ad__close')) this.close(element)
			else if (this._open.length < SETTINGS.maxOpen) this.open()
		})

		this._container.append(element)
		placeRandomly(element)
		this._open.push(element)
		gsap.from(element, { scale: 0.2, duration: 0.15, ease: 'steps(3)' })
		beep({ frequency: 660, duration: 0.06, volume: 0.025 })
		setTimeout(() => beep({ frequency: 990, duration: 0.06, volume: 0.025 }), 60)
	}

	/** Never the same ad twice in a row */
	_pick() {
		const candidates = ads.filter((ad) => ad !== this._last)
		return candidates[Math.floor(Math.random() * candidates.length)]
	}

	close(element = this._open[this._open.length - 1]) {
		if (!element) return
		this._open = this._open.filter((ad) => ad !== element)
		gsap.killTweensOf(element)
		element.remove()
		beep({ frequency: 330, duration: 0.04, volume: 0.02 })
	}

	get count() {
		return this._open.length
	}

	reset() {
		this._open.forEach((element) => {
			gsap.killTweensOf(element)
			element.remove()
		})
		this._open = []
	}

	_handleKeyDown = (event) => {
		if (this._open.length && matchesKey(event, CLOSE_KEY)) this.close()
	}
}
