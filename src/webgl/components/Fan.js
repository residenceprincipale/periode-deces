import { MathUtils, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three/webgpu'
import Task from 'core/Task.js'
import { gsap } from 'gsap'
import gameSettings from '@/game-settings.json'
import { setCursor, clearCursor } from '@/webgl/utils/cursor.js'
import { worldToScreen } from '@/webgl/utils/screen.js'
import { setStyle, px } from '@/webgl/utils/dom.js'

const SETTINGS = gameSettings.tasks.fan
// The invisible grab zone around the blades is this many times their bounding sphere
const GRAB_ZONE_SCALE = 1.3
// The spinning arrow hint around the blades, as a multiple of their on-screen diameter
const HINT_SCALE = 1.1
const _up = new Vector3()
const _edge = new Vector3()
const _cameraQuaternion = new Quaternion()

// The hand-crank fan cools the overheating server: while it's 'showing', drag the blades
// SETTINGS.turns full turns. It never enters 'playing': cranking is the task.
export default class Fan extends Task {
	constructor() {
		super('fan')
		this.scene = this.experience.scene
		this.debug = this.experience.debug

		this._createMaterial()
		this._createMesh()
		this._createGrabZone()
		this._hintElement = document.querySelector('.fan-hint')
		this._hintTurnsElement = this._hintElement?.querySelector('.fan-hint__turns')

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

	/**
	 * The blades are thin and small on screen: an invisible sphere around them takes the clicks too.
	 * It's a child of the blades, so InteractionManager reports it as the blades. Raycasts ignore `visible`.
	 */
	_createGrabZone() {
		this.helix.geometry.computeBoundingSphere()
		const { center, radius } = this.helix.geometry.boundingSphere
		this._grabZone = new Mesh(new SphereGeometry(radius * GRAB_ZONE_SCALE, 12, 8), new MeshBasicMaterial())
		this._grabZone.name = 'fanGrabZone'
		this._grabZone.position.copy(center)
		this._grabZone.visible = false
		this.helix.add(this._grabZone)
	}

	/** Circular arrow overlay around the blades while the server needs cooling, with the turns left */
	_updateHint() {
		if (!this._hintElement) return
		const visible = this.isShowed && !this.isCranking
		this._hintElement.classList.toggle('is-visible', this.isShowed)
		this._hintElement.classList.toggle('is-cranking', this.isShowed && !visible)
		if (!this.isShowed) return

		// On-screen size: project the centre and a point one blade radius above it
		// Blade radius = half their height (the bounding sphere also holds the crank)
		const center = this.airOrigin
		this._bladeRadius ??=
			(this.helix.geometry.computeBoundingBox(),
			this.helix.geometry.boundingBox.max.y - this.helix.geometry.boundingBox.min.y) / 2
		const scale = this.helix.getWorldScale(_edge).x
		_up.set(0, 1, 0).applyQuaternion(this.experience.camera.instance.getWorldQuaternion(_cameraQuaternion))
		_edge.copy(center).addScaledVector(_up, this._bladeRadius * scale)
		const a = worldToScreen(center)
		const b = worldToScreen(_edge)
		const size = Math.hypot(a.x - b.x, a.y - b.y) * 2 * HINT_SCALE

		setStyle(this._hintElement, 'left', px(a.x))
		setStyle(this._hintElement, 'top', px(a.y))
		setStyle(this._hintElement, 'width', px(size))
		setStyle(this._hintElement, 'height', px(size))
		this._hintElement.classList.toggle('is-urgent', this.urgency > 0.6)

		const turnsLeft = Math.max(1, Math.ceil((1 - this.progress) * SETTINGS.turns))
		const label = `×${turnsLeft}`
		if (this._hintTurnsElement.textContent !== label) this._hintTurnsElement.textContent = label
	}

	_handleHelixMouseEnter = () => {
		if (!this.isShowed) return
		setCursor(this, 'grab')
	}

	_handleHelixMouseLeave = () => {
		clearCursor(this)
	}

	_handleHelixMouseDown = () => {
		if (!this.isShowed) return
		setCursor(this, 'grabbing')
	}

	_handleHelixDrag = (event) => {
		if (!this.isShowed) return
		const deltaX = event.mouseEvent.movementX
		const deltaY = event.mouseEvent.movementY
		const angleDelta = Math.abs(deltaX) * 0.015 + Math.abs(deltaY) * 0.015

		// Spin direction: set by the first movement, horizontal or vertical (any drag cranks)
		const lead = deltaX || deltaY
		if (this._helixDirection === 0 && lead) this._helixDirection = Math.sign(lead)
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
		clearCursor(this)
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
		this._updateHint()

		this.helix.rotation.x = MathUtils.lerp(
			this.helix.rotation.x,
			-this._targetRotation,
			0.01 * this.experience.time.delta,
		)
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
