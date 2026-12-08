import gsap from 'gsap'
import { Color } from 'three/webgpu'
import Component from 'core/Component.js'
import Experience from 'core/Experience.js'

// Same cubicle-wall trick as the colleague (Head.js), but from the left
const HIDDEN = { x: -4.2, y: 1.6 }
const SHOWN = { x: -1.35, y: 2.75 }
const Z = -1
// Placeholder until the boss has his own model: the colleague's head, bigger and red with anger
const ANGRY_TINT = new Color(1, 0.38, 0.32)
const CHAR_DELAY = 0.035

/**
 * The N+1. Only shows up at game over, when you missed the daily K€ goal:
 * pops over the cubicle wall from the left and fires you (announce()).
 */
export default class Boss extends Component {
	constructor() {
		super()
		this.experience = new Experience()
		this.scene = this.experience.scene
		this._createMesh()
	}

	_createMesh() {
		this.mesh = this.scene.resources.items.headModel.scene.clone()
		this.mesh.traverse((child) => {
			if (!child.isMesh) return
			child.material = child.material.clone()
			child.material.color.copy(ANGRY_TINT)
		})
		this.mesh.scale.setScalar(2.3)
		this.mesh.rotation.z = -0.25
		this.mesh.name = 'boss'
		this.add(this.mesh)
		this.reset()
	}

	/**
	 * Rise from the left, type `text`, hold it. Resolves the timeline when he's done talking
	 * (he stays up, glaring, until reset()).
	 * @param {string} text
	 * @param {{ hold?: number }} options seconds the full line stays before the timeline ends
	 * @returns {gsap.core.Timeline}
	 */
	announce(text, { hold = 2.2 } = {}) {
		const subtitles = this.experience.subtitlesManager
		this.mesh.visible = true

		return gsap
			.timeline()
			.add(this.experience.camera.bossAnimation(), 0)
			.to(this.mesh.position, { x: SHOWN.x, y: SHOWN.y, duration: 0.8, ease: 'steps(8)' }, 0)
			.call(() => {
				subtitles.say(text, null, { charDelay: CHAR_DELAY })
				// Shaking with rage while talking
				this._rageTween = gsap.to(this.mesh.rotation, { z: -0.1, duration: 0.08, repeat: -1, yoyo: true, ease: 'steps(1)' })
			})
			.to({}, { duration: text.length * CHAR_DELAY + hold })
			.call(() => {
				subtitles.reset()
				this._rageTween?.kill()
			})
	}

	/** Back behind the wall, invisible */
	reset() {
		this._rageTween?.kill()
		gsap.killTweensOf(this.mesh.position)
		this.mesh.position.set(HIDDEN.x, HIDDEN.y, Z)
		this.mesh.rotation.z = -0.25
		this.mesh.visible = false
	}
}
