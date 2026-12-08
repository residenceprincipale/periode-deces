import Experience from 'core/Experience.js'
import { MathUtils, MeshBasicMaterial, Vector3 } from 'three/webgpu'
import Task from 'core/Task.js'
import { gsap } from 'gsap'
import gameSettings from '@/game-settings.json'

const SETTINGS = gameSettings.tasks.fan

// The hand-crank fan cools the overheating server: while it's 'showing', drag the blades
// SETTINGS.turns full turns. It never enters 'playing': cranking is the task.
export default class Fan extends Task {
	constructor() {
		super('fan')
		this.scene = this.experience.scene
		this.debug = this.experience.debug

		this._createMaterial()
		this._createMesh()

		this._helixDirection = 0
		this._targetRotation = 0
		this._startRotation = 0
		this.score = SETTINGS.reward
		this._createListeners()
	}

	_createMaterial() {
		const texture = this.scene.resources.items.bakeTexture
		// texture.flipY = false
		// texture.channels = 1
		this._material = new MeshBasicMaterial({ map: texture })
		this._witnessMaterial = new MeshBasicMaterial({ map: texture })
	}

	_createMesh() {
		this._mesh = this.scene.resources.items.fanModel.scene.children[0].clone()
		this._mesh.traverse((child) => {
			if (child.isMesh) {
				child.material = this._material
				// child.material.depthTest = false
				if (child.name === 'HELICES') {
					this.helix = child
				}
				if (child.name === 'BOUTON') {
					this.witness = child
					child.material = this._witnessMaterial
					// child.material.depthTest = false
				}
			}
		})
		this._mesh.name = 'fan'

		this.add(this._mesh)
	}

	_handleHelixMouseEnter = () => {
		if (!this.isShowed) return
		this.experience.canvas.style.cursor = 'grab'
	}

	_handleHelixMouseLeave = () => {
		this.experience.canvas.style.cursor = ''
	}

	_handleHelixMouseDown = () => {
		if (!this.isShowed) return
		this.experience.canvas.style.cursor = 'grabbing'
	}

	_handleHelixDrag = (event) => {
		if (!this.isShowed) return
		const deltaX = event.mouseEvent.movementX
		const deltaY = event.mouseEvent.movementY
		const angleDelta = Math.abs(deltaX) * 0.015 + Math.abs(deltaY) * 0.015

		if (deltaX < 0 && this._helixDirection === 0) {
			this._helixDirection = -1
		}
		if (deltaX > 0 && this._helixDirection === 0) {
			this._helixDirection = 1
		}
		this._targetRotation += angleDelta * this._helixDirection
		this._lastCrankTime = performance.now()

		// Cranking cools the server down: patience comes back (server heat = urgency)
		this.addPatience((angleDelta / (Math.PI * 2)) * SETTINGS.coolingPerTurn)

		if (this.progress >= 1) this.complete(this.score)
	}

	/** 0 → 1: share of the required turns done since the task appeared */
	get progress() {
		if (!this.isShowed) return 0
		return Math.abs(this._targetRotation - this._startRotation) / (Math.PI * 2 * SETTINGS.turns)
	}

	/** Dragged the blades in the last few frames (Server shows air puffs) */
	get isCranking() {
		return this.isShowed && performance.now() - (this._lastCrankTime || 0) < 150
	}

	/** World position the air leaves from (the blades) */
	get airOrigin() {
		this._airOrigin ??= this.helix.getWorldPosition(new Vector3())
		return this._airOrigin
	}

	_createListeners() {
		this.experience.interactionManager.addInteractiveObject(this.helix)
		this.helix.addEventListener('mouseenter', this._handleHelixMouseEnter)
		this.helix.addEventListener('mouseleave', this._handleHelixMouseLeave)
		this.helix.addEventListener('mousedown', this._handleHelixMouseDown)
		this.helix.addEventListener('drag', this._handleHelixDrag)
	}

	onShow() {
		this._startRotation = this._targetRotation
		this.showTaskTl = gsap.to(this.witness.material.color, {
			r: 100,
			duration: 0.5,
			repeat: -1,
			yoyo: true,
		})
	}

	onEnd() {
		this._stopWarning()
		this._normalizeTimeout = setTimeout(() => this._normalizeRotation(), 1000)
	}

	_stopWarning() {
		this.showTaskTl?.kill()
		this.witness.material.color.set(0xffffff)
		this._helixDirection = 0
		this.experience.canvas.style.cursor = ''
	}

	// Keep the angle small so the lerp doesn't spin the blades back through every past turn
	_normalizeRotation() {
		this._targetRotation %= Math.PI * 2
		this.helix.rotation.x = -this._targetRotation
	}

	/** Back to idle immediately: light off, not interactive. */
	onReset() {
		clearTimeout(this._normalizeTimeout)
		this._stopWarning()
		this._normalizeRotation()
	}

	onUpdate() {
		// Warning light blinks faster as the server heats up
		if (this.isShowed) this.showTaskTl?.timeScale(1 + this.urgency * 3)

		this.helix.rotation.x = MathUtils.lerp(this.helix.rotation.x, -this._targetRotation, 0.01 * this.experience.time.delta)
	}

	dispose() {
		this.helix.removeEventListener('mouseenter', this._handleHelixMouseEnter)
		this.helix.removeEventListener('mouseleave', this._handleHelixMouseLeave)
		this.helix.removeEventListener('mousedown', this._handleHelixMouseDown)
		this.helix.removeEventListener('drag', this._handleHelixDrag)
		this.experience.interactionManager.removeInteractiveObject(this.helix)
		this.showTaskTl?.kill()
		clearTimeout(this._normalizeTimeout)
	}
}
