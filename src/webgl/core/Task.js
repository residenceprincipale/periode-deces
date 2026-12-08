import { Box3, Vector3 } from 'three/webgpu'
import { gsap } from 'gsap'
import Component from 'core/Component.js'
import Experience from 'core/Experience.js'

/**
 * Base class for every desk task (fan/server, phone, computer, colleague).
 *
 * Life cycle:   idle ──show()──▶ showing ──play()──▶ playing ──complete()/fail()──▶ idle
 *                                   └──── patience runs out ──▶ miss() ──▶ idle
 *               reset() from any state ──▶ idle (silent, no event)
 *
 * Events (Component emitter): 'task:show', 'task:play', 'task:complete' [reward, task],
 * 'task:fail' [reward, task], 'task:miss' [task].
 *
 * Subclasses override the on*() hooks, never the public methods.
 */
export default class Task extends Component {
	/**
	 * @param {string} taskId key used in game-settings.json (`tasks.<taskId>`, `unlocks.<taskId>`).
	 * (Not `id`: Object3D already has a read-only numeric `id`.)
	 */
	constructor(taskId) {
		super()
		this.taskId = taskId
		this.experience = new Experience()
		this.state = 'idle'
		this._patienceTotal = Infinity
		this._patienceLeft = Infinity
	}

	get isIdle() {
		return this.state === 'idle'
	}

	get isShowed() {
		return this.state === 'showing'
	}

	get isPlaying() {
		return this.state === 'playing'
	}

	/** World point just above the task's 3D object, for HTML overlays (timer bar, floating text). */
	get anchor() {
		if (!this._anchor) {
			const box = new Box3().setFromObject(this)
			this._anchor = new Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.05, (box.min.z + box.max.z) / 2)
		}
		return this._anchor
	}

	/**
	 * Physical reaction to a miss or a botched task (G-4c, instead of a camera shake).
	 * Default: the object rocks on its base, choppy. Override onFlinch() for objects that can't move.
	 */
	flinch() {
		this.onFlinch()
	}

	/** 0 = just appeared … 1 = about to be missed. Always 0 when not waiting for the player. */
	get urgency() {
		if (this.state !== 'showing' || !Number.isFinite(this._patienceTotal)) return 0
		return 1 - Math.max(0, this._patienceLeft) / this._patienceTotal
	}

	/** Start calling for attention. `patience` in seconds (Infinity = never missed). */
	show({ patience = Infinity } = {}) {
		if (!this.isIdle) return false
		this.state = 'showing'
		this._patienceTotal = patience
		this._patienceLeft = patience
		this.onShow()
		this.trigger('task:show', [this])
		return true
	}

	/** The player engages with the task: its patience timer stops. */
	play() {
		if (!this.isShowed) return false
		this.state = 'playing'
		this.onPlay()
		this.trigger('task:play', [this])
		return true
	}

	complete(reward = 0) {
		if (this.isIdle) return
		this._end()
		this.onEnd()
		this.trigger('task:complete', [reward, this])
	}

	/** Done badly: still ends the task, may still pay a (smaller) reward. */
	fail(reward = 0) {
		if (this.isIdle) return
		this._end()
		this.onEnd()
		this.trigger('task:fail', [reward, this])
	}

	/** Patience ran out while showing. */
	miss() {
		if (this.isIdle) return
		this._end()
		this.onMiss()
		this.trigger('task:miss', [this])
	}

	/** Back to idle immediately, silently (no event). Safe to call in any state. */
	reset() {
		const previousState = this.state
		this._end()
		this.onReset(previousState)
	}

	/** Give some patience back (e.g. cranking the fan cools the server down). */
	addPatience(seconds) {
		if (!Number.isFinite(this._patienceTotal)) return
		this._patienceLeft = Math.min(this._patienceTotal, this._patienceLeft + seconds)
	}

	/** Called every frame by Main with the frame time in seconds. */
	update(delta) {
		if (this.isShowed && Number.isFinite(this._patienceLeft)) {
			this._patienceLeft -= delta
			if (this._patienceLeft <= 0) this.miss()
		}
		this.onUpdate(delta)
	}

	_end() {
		this.state = 'idle'
		this._patienceTotal = Infinity
		this._patienceLeft = Infinity
	}

	// Hooks for subclasses
	onShow() {}
	onPlay() {}
	/** after complete() or fail() */
	onEnd() {}
	/** after a miss: clean up + feedback (default: same cleanup as a reset) */
	onMiss() {
		this.onReset('showing')
	}
	/** @param {'idle'|'showing'|'playing'} _previousState state before the reset */
	onReset(_previousState) {}

	onFlinch() {
		if (!this.parent) return
		this._flinchTl?.progress(1).kill()

		// Rock around the bottom centre of the object (component origins are often far from the mesh)
		const box = new Box3().setFromObject(this)
		const pivot = this.parent.worldToLocal(
			new Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2),
		)
		const position = this.position.clone()
		const angle = this.rotation.z
		const offset = position.clone().sub(pivot)
		const state = { angle: 0, hop: 0 }

		const apply = () => {
			const cos = Math.cos(state.angle)
			const sin = Math.sin(state.angle)
			this.rotation.z = angle + state.angle
			this.position.set(
				pivot.x + offset.x * cos - offset.y * sin,
				pivot.y + offset.x * sin + offset.y * cos + state.hop,
				position.z,
			)
		}
		const step = { duration: 0.06, ease: 'steps(1)', onUpdate: apply }
		this._flinchTl = gsap
			.timeline({ onComplete: () => (this.position.copy(position), (this.rotation.z = angle)) })
			.to(state, { angle: 0.14, hop: 0.06, ...step })
			.to(state, { angle: -0.1, hop: 0.02, ...step })
			.to(state, { angle: 0.05, hop: 0, ...step })
			.to(state, { angle: 0, ...step })
	}
	onUpdate(_delta) {}
}
