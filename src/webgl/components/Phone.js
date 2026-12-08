import Experience from 'core/Experience.js'
import { gsap } from 'gsap'
import { MeshBasicMaterial, Vector2 } from 'three/webgpu'
import Task from 'core/Task.js'
import Bubble from './Bubble'
import gameSettings from '@/game-settings.json'

import { isContinueKey } from '@/webgl/utils/keyboardControls.js'
import { floatingText } from '@/webgl/utils/screen.js'

const SETTINGS = gameSettings.tasks.phone

// A client calls: click the ringing phone, then talk (Space) and pass the QTE.
export default class Phone extends Task {
	constructor() {
		super('phone')

		this.scene = this.experience.scene
		this.camera = this.experience.camera.instance
		this.resources = this.scene.resources
		this.score = SETTINGS.reward
		this.errorScore = SETTINGS.rewardOnError // client wasn't convinced (QTE failed)
		this.calling = new Audio('/audio/phone/calling.wav')
		this.calling.loop = true
		this.talking = new Audio('/audio/phone/talking.mp3')
		this.talking.loop = true
		this.closeCall = new Audio('/audio/phone/close_call.mp3')

		this._createMaterial()
		this._createMesh()
		this._createListeners()
		this._bubble = new Bubble({ bindObject: this._baseModel, htmlElement: document.querySelector('.bubble') })
	}

	_createMaterial() {
		const texture = this.resources.items.bakeTexture
		this._material = new MeshBasicMaterial({ map: texture })
	}

	_createMesh() {
		this._mesh = this.resources.items.phoneModel.scene.clone()
		this._mesh.name = 'phone'

		this._mesh.traverse((child) => {
			if (child.isMesh) {
				child.material = this._material

				if (child.name === 'tel') {
					this._telModel = child
				} else if (child.name === 'base') {
					this._baseModel = child
				}
			}
		})

		this._baseTelValues = {
			rotation: this._telModel.rotation.clone(),
			position: this._telModel.position.clone(),
		}
		this._createShakeAnim()
		this._createAnswerAnim()
		this._createResetAnim()

		this.add(this._mesh)
	}

	_angryBubbleAnim() {}

	_createListeners() {
		this.experience.interactionManager.addInteractiveObject(this._mesh)
		this._mesh.addEventListener('click', this._handleMouseClick)
		this._mesh.addEventListener('mouseenter', this._handleMouseEnter)
		this._mesh.addEventListener('mouseleave', this._handleMouseLeave)
	}

	_handleMouseClick = () => {
		if (!this.isShowed) return
		// Can't pick up while the colleague is talking to you
		if (this.experience.subtitlesManager.isBusy) floatingText(this.anchor, 'Occupé…', 'info')
		else this.play()
	}

	_handleMouseEnter = () => {
		if (this.isShowed) this.experience.canvas.style.cursor = 'pointer'
	}

	_handleMouseLeave = () => {
		this.experience.canvas.style.cursor = ''
	}

	/** Ringing */
	onShow() {
		this._shakeAnim.play()
		this.calling.volume = 0.2
		this.calling.play().catch(() => {}) // rejected if reset() pauses it before it starts
	}

	onPlay() {
		this.experience.canvas.style.cursor = ''
		this._shakeAnim.pause()
		this.calling.pause()
		this._answerAnim.play(0)
		this._bubble.display()

		addEventListener('keydown', this._handleKeyDown)
		this.experience.subtitlesManager.on('finish', this._handleDialogueFinish)
		this.experience.subtitlesManager.playSubtitle('client')
	}

	_handleKeyDown = (event) => {
		if (isContinueKey(event)) this.experience.subtitlesManager.next()
	}

	_handleDialogueFinish = ({ qteFailed } = {}) => {
		this._stopListening()
		this._bubble.hide()
		this._resetAnim.play(0)
		// Failed QTE = client not convinced: the call ends, smaller reward
		if (qteFailed) this.fail(this.errorScore)
		else this.complete(this.score)
	}

	_stopListening() {
		removeEventListener('keydown', this._handleKeyDown)
		this.experience.subtitlesManager.off('finish', this._handleDialogueFinish)
	}

	/** Rings faster and louder as the client loses patience */
	onUpdate() {
		if (!this.isShowed) return
		this._shakeAnim.timeScale(1 + this.urgency * 2)
		this.calling.volume = Math.min(1, 0.2 + this.urgency * 0.6)
	}

	/** The client hung up */
	onMiss() {
		this.onReset('showing')
		this.closeCall.play().catch(() => {})
	}

	/** Back to idle immediately: no ringing, handset on its base, no dialogue. */
	onReset(previousState) {
		this._stopListening()
		if (previousState === 'playing') this.experience.subtitlesManager.reset()

		this._shakeAnim.pause()
		this._shakeAnim.timeScale(1)
		this._answerAnim.pause()
		this._resetAnim.pause()
		this._telModel.rotation.copy(this._baseTelValues.rotation)
		this._telModel.position.copy(this._baseTelValues.position)

		for (const audio of [this.calling, this.talking, this.closeCall]) {
			audio.pause()
			audio.currentTime = 0
		}

		this._bubble.reset()
		this.experience.canvas.style.cursor = ''
	}

	_createAnswerAnim() {
		const duration = 0.5

		const target = new Vector2()
		this.camera.getViewSize(1, target) // result written to target
		const dist = target.x * 0.5

		this._answerAnim = gsap
			.timeline({ paused: true })
			.to(
				this._telModel.rotation,
				{
					duration,
					x: -Math.PI / 2,
					z: Math.PI / 2,
					ease: 'steps(10)',
				},
				0
			)
			.to(
				this._telModel.position,
				{
					duration,
					x: this.camera.position.x - dist,
					y: this.camera.position.y,
					z: this.camera.position.z,
					ease: 'steps(10)',
				},
				0
			)
	}

	_createShakeAnim() {
		const duration = 0.5
		this._shakeAnim = gsap.timeline({ repeat: -1, yoyo: true, paused: true })

		this._shakeAnim.to(
			this._telModel.rotation,
			{
				duration: duration - duration / 3,
				delay: duration / 3,
				x: this._telModel.rotation.x + 0.1,
				y: this._telModel.rotation.y + 0.1,
				z: this._telModel.rotation.z - 0.05,
				ease: 'bounce.out',
			},
			0
		)

		this._shakeAnim.to(
			this._telModel.position,
			{
				duration,
				y: this._telModel.position.y + 0.1,
				ease: 'bounce.out',
			},
			0
		)
	}

	_createResetAnim() {
		const duration = 0.5
		this._resetAnim = gsap
			.timeline({ paused: true })
			.to(
				this._telModel.rotation,
				{
					duration,
					x: this._baseTelValues.rotation.x,
					y: this._baseTelValues.rotation.y,
					z: this._baseTelValues.rotation.z,
					ease: 'steps(10)',
				},
				0
			)
			.to(
				this._telModel.position,
				{
					duration,
					x: this._baseTelValues.position.x,
					y: this._baseTelValues.position.y,
					z: this._baseTelValues.position.z,
					ease: 'steps(10)',
					onComplete: () => {
						this.closeCall.play().catch(() => {})
					},
				},
				0
			)
	}
}
