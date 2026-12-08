import subtitles from '@/subtitles.js'
import { gsap } from 'gsap'
import Experience from 'core/Experience.js'
import EventEmitter from 'core/EventEmitter.js'
import { QTE_KEYS, MUTE_KEY, createKeycap, isCharacterKey, matchesKey } from '@/webgl/utils/keyboardControls.js'
import { play } from '@/webgl/utils/sound.js'
import { createTextContext } from '@/webgl/utils/text.js'

const NEXT_LABELS = { skip: 'Passer', continue: 'Continuer', end: 'Raccrocher' }

/**
 * Single global dialogue channel: typewriter subtitles + key-sequence QTE.
 * Emits 'finish' with [{ qteFailed }] when a dialogue reaches a line with no `next`.
 */
export class SubtitlesManager extends EventEmitter {
	constructor() {
		super()
		this._subtitleElement = document.querySelector('.subtitle')
		this._qteElement = document.querySelector('.qte')
		this._nextElement = document.querySelector('.next')
		this._nextLabelElement = this._nextElement.querySelector('.next__label')
		this._experience = new Experience()

		this._qteKeycaps = QTE_KEYS.map((key) => createKeycap(key, { key }))
		this._qteKeycaps.forEach((keycap) => this._qteElement.appendChild(keycap))

		this._isActive = false
		this._qteFailed = false
	}

	/** A dialogue is running: nobody else can talk (phone vs colleague) */
	get isBusy() {
		return this._isActive
	}

	playSubtitle(key) {
		const subtitle = subtitles[key]
		if (!subtitle) throw new Error(`subtitle key "${key}" doesn't exist`)

		// First line of a new dialogue
		if (!this._isActive) {
			this._isActive = true
			this._qteFailed = false
			// Variants + {placeholders}: one {client}, {crypto}… for the whole dialogue
			this._resolveText = createTextContext()
		}

		this._currentSubtitle = subtitle
		this._typeLine(this._resolveText(subtitle.text), subtitle.where || this._subtitleElement, () => this._onLineTyped())
		this._showNext('skip')
	}

	/**
	 * Type a single line driven by the caller (no Space-to-continue, no QTE): used by the colleague.
	 * Marks the channel busy until reset() is called.
	 * @param {string} text
	 * @param {() => void} onTyped called once the whole line is visible
	 * @param {{ charDelay?: number }} options seconds per character
	 */
	say(text, onTyped, { charDelay = 0.05 } = {}) {
		this._isActive = true
		this._currentSubtitle = null
		this._typeLine(text, this._subtitleElement, onTyped, charDelay)
	}

	_typeLine(text, element, onTyped, charDelay = 0.05) {
		this._textElement = element
		this._textElement.innerText = ''
		this._showNext(null)

		const spanElements = text.split('').map((char) => {
			const span = document.createElement('span')
			span.style.visibility = 'hidden'
			span.innerText = char
			this._textElement.appendChild(span)
			return span
		})

		this.tl?.kill()
		this.tl = gsap.set(spanElements, {
			stagger: {
				each: charDelay,
				onComplete: () => this._playTypeSound(),
			},
			autoAlpha: 1,
			onComplete: onTyped,
		})
	}

	/** Typewriter blip; one at a time, so fast typing doesn't stack dozens of them */
	_playTypeSound() {
		if (this._typeSound?.playing) return
		this._typeSound = play('typeSound')
	}

	_onLineTyped() {
		if (this._currentSubtitle.success) {
			this.playQte()
		} else {
			this._showNext(this._currentSubtitle.next ? 'continue' : 'end')
		}
	}

	/**
	 * The Space prompt under the subtitles: 'skip' (dim, line still typing), 'continue' / 'end' (pulsing), null = hidden.
	 * Only for dialogues driven by Space (playSubtitle), not the colleague's say().
	 */
	_showNext(mode) {
		this._nextElement.classList.toggle('is-visible', !!mode)
		this._nextElement.classList.toggle('is-waiting', mode === 'continue' || mode === 'end')
		if (mode) this._nextLabelElement.textContent = NEXT_LABELS[mode]
	}

	next() {
		if (!this._isActive || this.blockSubtitle || !this.tl || !this._currentSubtitle) return

		// Still typing: show the whole line at once
		if (this.tl.progress() < 1) {
			this.tl.progress(1, true)
			this._onLineTyped()
			return
		}

		if (this._currentSubtitle.next) {
			this.playSubtitle(this._currentSubtitle.next)
			this._playTypeSound()
			return
		}

		const qteFailed = this._qteFailed
		this.reset()
		this.trigger('finish', [{ qteFailed }])
	}

	playQte() {
		this._showNext(null)
		this._qteElement.style.opacity = '1'
		this.blockSubtitle = true

		const keycaps = [...this._qteKeycaps].sort(() => Math.random() - 0.5)
		keycaps.forEach((keycap) => {
			keycap.classList.remove('key-hint--pressed')
			this._qteElement.appendChild(keycap)
		})

		const { success, error } = this._currentSubtitle
		let index = 0

		this._qteHandler = (event) => {
			// Only letters count: arrows (graph), Space/Enter (continue) and modifiers are ignored
			// The mute key isn't an answer
			if (event.repeat || !isCharacterKey(event) || matchesKey(event, MUTE_KEY)) return

			const expected = keycaps[index]
			if (matchesKey(event, expected.dataset.key)) {
				expected.classList.add('key-hint--pressed')
				index++
				if (index === keycaps.length) {
					this._endQte()
					this.playSubtitle(success)
				}
			} else {
				this._qteFailed = true
				this._endQte()
				this.playSubtitle(error)
			}
		}

		// Next frame, so the key press that revealed the QTE isn't counted
		this._qteFrame = requestAnimationFrame(() => {
			addEventListener('keydown', this._qteHandler)
		})
	}

	_endQte() {
		cancelAnimationFrame(this._qteFrame)
		if (this._qteHandler) removeEventListener('keydown', this._qteHandler)
		this._qteHandler = null
		this._qteElement.style.opacity = '0'
		this.blockSubtitle = false
	}

	/** Stop any dialogue immediately and clear the UI. Does not emit 'finish'. */
	reset() {
		this.tl?.kill()
		this.tl = null
		this._endQte()
		this._subtitleElement.innerText = ''
		if (this._textElement) this._textElement.innerText = ''
		this._showNext(null)
		this._currentSubtitle = null
		this._isActive = false
	}
}
