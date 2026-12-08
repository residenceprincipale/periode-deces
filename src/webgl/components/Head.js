import Experience from 'core/Experience.js'
import gsap from 'gsap'
import Component from 'core/Component.js'
import { isContinueKey } from '@/webgl/utils/keyboardControls.js'

const IDLE_Y = 2
const TALKING_Y = 2.8

export default class Head extends Component {
	constructor() {
		super()
		this.experience = new Experience()
		this.scene = this.experience.scene
		this.debug = this.experience.debug

		this._createMesh()
	}

	_createMesh() {
		this.mesh = this.scene.resources.items.headModel.scene.clone()
		this.mesh.position.y = IDLE_Y
		this.mesh.position.x = -0.5
		this.mesh.position.z = -1
		this.mesh.rotation.z = 0.2
		this.mesh.scale.set(2, 2, 2)

		this.mesh.name = 'head'
		this.add(this.mesh)
	}

	playTask() {
		this.isPlaying = true
		this.experience.camera.headAnimation()

		this._riseTween = gsap.to(this.mesh.position, {
			y: TALKING_Y,
			onComplete: () => {
				addEventListener('keydown', this._handleKeyDown)
				this.experience.subtitlesManager.on('finish', this._handleDialogueFinish)
				this.experience.subtitlesManager.playSubtitle('colleague')

				this._rotationTl = gsap.to(this.mesh.rotation, {
					x: -0.05,
					yoyo: true,
					repeat: -1,
					ease: 'none',
					duration: 0.5,
				})
				this._positionTl = gsap.to(this.mesh.position, {
					y: '-=0.015',
					yoyo: true,
					repeat: -1,
					ease: 'none',
					duration: 0.7,
				})
			},
		})
	}

	_handleKeyDown = (event) => {
		if (isContinueKey(event)) this.experience.subtitlesManager.next()
	}

	_handleDialogueFinish = () => {
		this._stopTalking()
		gsap.to(this.mesh.position, { y: IDLE_Y })
		gsap.to(this.mesh.rotation, { x: 0 })
		this.experience.camera.resetAnimation()
		this.isPlaying = false
		this.trigger('task:complete')
	}

	_stopTalking() {
		removeEventListener('keydown', this._handleKeyDown)
		this.experience.subtitlesManager.off('finish', this._handleDialogueFinish)
		this._riseTween?.kill()
		this._rotationTl?.kill()
		this._positionTl?.kill()
	}

	/** Back below the cubicle wall immediately, no dialogue. */
	reset() {
		const wasPlaying = this.isPlaying
		this._stopTalking()
		gsap.killTweensOf([this.mesh.position, this.mesh.rotation])
		this.mesh.position.y = IDLE_Y
		this.mesh.rotation.x = 0

		if (wasPlaying) {
			this.experience.subtitlesManager.reset()
			this.experience.camera.resetAnimation()
		}
		this.isPlaying = false
	}
}
