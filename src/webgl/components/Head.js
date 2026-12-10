import gsap from 'gsap'
import { Vector3 } from 'three/webgpu'
import Task from 'core/Task.js'
import gameSettings from '@/game-settings.json'
import { colleagueStories, colleagueQuestionTags, colleagueReactions } from '@/subtitles.js'
import { isTalkKey } from '@/webgl/utils/keyboardControls.js'
import { floatingText } from '@/webgl/utils/screen.js'
import { createTextContext, pick } from '@/webgl/utils/text.js'

const SETTINGS = gameSettings.tasks.head
const IDLE_Y = 2
const TALKING_Y = 2.8
const CHAR_DELAY = 0.025

/**
 * The colleague pops over the cubicle wall for a short story nobody asked for: a quick distraction.
 * He talks on his own; on his last line (and every `nodEveryLines` lines) he asks "… hein ?" and you must nod (Space)
 * within `nodWindow` seconds. Miss it: he rewinds, and after `maxMissedNods` misses he leaves vexed (fail).
 * Nod through the whole story: complete. Leave him vexed: fail, and Main raises today's K€ goal.
 *
 * He blocks the dialogue channel (subtitlesManager.isBusy) the whole time: you can't take a call,
 * but the other tasks keep piling up.
 */
export default class Head extends Task {
	constructor() {
		super('head')
		this.scene = this.experience.scene

		this._promptElement = document.querySelector('.nod-prompt')
		this._promptFill = this._promptElement?.querySelector('.nod-prompt__fill')

		this._createMesh()
	}

	_createMesh() {
		this.mesh = this.scene.resources.items.headModel.scene.clone()
		this.mesh.position.set(-0.5, IDLE_Y, -1)
		this.mesh.rotation.z = 0.2
		this.mesh.scale.set(2, 2, 2)

		this.mesh.name = 'head'
		this.add(this.mesh)
	}

	show(options) {
		return super.show(options) && this.play()
	}

	onPlay() {
		this.experience.camera.headAnimation()

		this._story = pick(colleagueStories)
		this._text = createTextContext() // one {crypto}, {place}… per visit
		this._lineIndex = 0
		this._missedNods = 0
		this._linesSinceNod = 0
		this._step = null

		this._riseTween = gsap.to(this.mesh.position, {
			y: TALKING_Y,
			onComplete: () => {
				addEventListener('keydown', this._handleKeyDown)
				this._startBobbing()
				this._sayLine()
			},
		})
	}

	_startBobbing() {
		this._rotationTl = gsap.to(this.mesh.rotation, { x: -0.05, yoyo: true, repeat: -1, ease: 'none', duration: 0.5 })
		this._positionTl = gsap.to(this.mesh.position, {
			y: '-=0.015',
			yoyo: true,
			repeat: -1,
			ease: 'none',
			duration: 0.7,
		})
	}

	// ─── Story flow ───────────────────────────────────────────────────────────

	_sayLine() {
		const line = this._story[this._lineIndex]
		if (!line) return this._finish(true)

		this._linesSinceNod++
		const isLast = this._lineIndex === this._story.length - 1
		const asksNod = line.nod || isLast || this._linesSinceNod >= SETTINGS.nodEveryLines
		const lineText = this._text(line.text)
		const text = asksNod ? `${lineText.replace(/[.!…]+$/, '')}${this._text(colleagueQuestionTags)}` : lineText

		this._step = { type: 'typing' }
		this.experience.subtitlesManager.say(text, () => (asksNod ? this._askNod() : this._hold()), {
			charDelay: CHAR_DELAY,
		})
	}

	/** Line fully typed: keep it on screen a moment, then the next one */
	_hold(seconds = SETTINGS.lineHold, then = () => this._nextLine()) {
		this._step = { type: 'hold', timeLeft: seconds, then }
	}

	_nextLine() {
		this._lineIndex++
		this._sayLine()
	}

	_askNod() {
		this._linesSinceNod = 0
		this._step = { type: 'nod', timeLeft: SETTINGS.nodWindow }
		this._promptElement?.classList.add('is-visible')
		this._setPromptFill(1)
	}

	_nod() {
		this._hidePrompt()
		floatingText(this._mouthPosition(), this._text(colleagueReactions.nod), 'info')
		this._hold(0.3)
	}

	_missNod() {
		this._hidePrompt()
		this._missedNods++

		// Angrier bobbing every time
		this._rotationTl?.timeScale(1 + this._missedNods)
		this._positionTl?.timeScale(1 + this._missedNods)

		if (this._missedNods >= SETTINGS.maxMissedNods) {
			this._step = { type: 'typing' }
			this.experience.subtitlesManager.say(
				this._text(colleagueReactions.vexed),
				() => this._hold(SETTINGS.lineHold, () => this._finish(false)),
				{
					charDelay: CHAR_DELAY,
				},
			)
			return
		}

		this._step = { type: 'typing' }
		this.experience.subtitlesManager.say(
			this._text(colleagueReactions.missed),
			() => {
				this._hold(SETTINGS.lineHold * 0.6, () => {
					// He starts over a few lines back (and the next "hein ?" comes after the rewound lines)
					this._lineIndex = Math.max(0, this._lineIndex - SETTINGS.rewindLines + 1)
					this._linesSinceNod = 0
					this._sayLine()
				})
			},
			{ charDelay: CHAR_DELAY },
		)
	}

	_finish(listened) {
		this._stopTalking()
		this.experience.subtitlesManager.reset()
		gsap.to(this.mesh.position, { y: IDLE_Y })
		gsap.to(this.mesh.rotation, { x: 0 })
		this.experience.camera.resetAnimation()

		if (listened) this.complete(0)
		else this.fail(0)
	}

	onUpdate(delta) {
		if (!this.isPlaying || !this._step || this._step.type === 'typing') return

		this._step.timeLeft -= delta
		if (this._step.type === 'nod') this._setPromptFill(this._step.timeLeft / SETTINGS.nodWindow)
		if (this._step.timeLeft > 0) return

		const step = this._step
		this._step = null
		if (step.type === 'nod') this._missNod()
		else step.then()
	}

	// ─── Input & UI ───────────────────────────────────────────────────────────

	_handleKeyDown = (event) => {
		if (event.repeat || !isTalkKey(event)) return
		if (this._step?.type === 'nod') this._nod()
	}

	_setPromptFill(ratio) {
		if (!this._promptFill) return
		// Quantized like the task timers, for the pixel look
		this._promptFill.style.transform = `scaleX(${Math.ceil(Math.max(0, ratio) * 10) / 10})`
	}

	_hidePrompt() {
		this._promptElement?.classList.remove('is-visible')
	}

	_mouthPosition() {
		return this.mesh.getWorldPosition(new Vector3()).add(new Vector3(0, 0.3, 0))
	}

	_stopTalking() {
		removeEventListener('keydown', this._handleKeyDown)
		this._hidePrompt()
		this._step = null
		this._riseTween?.kill()
		this._rotationTl?.kill()
		this._positionTl?.kill()
	}

	/** Back below the cubicle wall immediately, no dialogue. */
	/** Leaving vexed is his reaction: no rocking (he's mid-animation) */
	onFlinch() {}

	onReset(previousState) {
		this._stopTalking()
		gsap.killTweensOf([this.mesh.position, this.mesh.rotation])
		this.mesh.position.y = IDLE_Y
		this.mesh.rotation.x = 0

		if (previousState === 'playing') {
			this.experience.subtitlesManager.reset()
			this.experience.camera.resetAnimation()
		}
	}
}
