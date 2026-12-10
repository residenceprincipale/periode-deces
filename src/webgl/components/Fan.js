import {
	DoubleSide,
	Group,
	MathUtils,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	Quaternion,
	SphereGeometry,
	Vector3,
} from 'three/webgpu'
import Task from 'core/Task.js'
import { gsap } from 'gsap'
import gameSettings from '@/game-settings.json'
import { setCursor, clearCursor } from '@/webgl/utils/cursor.js'
import { canvasTexture, createCrankArrowTexture } from '@/webgl/utils/particleTextures.js'

const SETTINGS = gameSettings.tasks.fan
// The invisible grab zone around the blades is this many times their bounding sphere
const GRAB_ZONE_SCALE = 1.3
// The spinning arrow around the blades: its circle is this many times the blades' diameter
const HINT_SCALE = 1.3
// 0 = the arrow lies in the blades' plane (seen almost edge-on from the chair), 1 = it faces the camera
const HINT_FACE_CAMERA = 0.5
// One turn every HINT_TURN_SECONDS, in HINT_STEPS choppy steps (house style)
const HINT_TURN_SECONDS = 1.2
const HINT_STEPS = 8
const HINT_COLOR = 0xfcb637
const HINT_URGENT_COLOR = 0xfe0d0d
const _quaternion = new Quaternion()
const _parentQuaternion = new Quaternion()
const _cameraQuaternion = new Quaternion()
const _axis = new Vector3()
const _toCamera = new Vector3()
const _hintPosition = new Vector3()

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
		this._createHint()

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

	/**
	 * Spinning dashed arrow around the blades, with the turns left (×4…) under it: meshes in the scene,
	 * so they get the pixel look and objects in front hide them. Shown while the server needs cooling.
	 */
	_createHint() {
		const geometry = this.helix.geometry
		geometry.computeBoundingBox()
		const box = geometry.boundingBox
		// Blade radius = half their height (the box also holds the crank, behind them along the axis)
		const radius = (box.max.y - box.min.y) / 2

		// The blades' plane: where the vertices far from the axis are
		const position = geometry.attributes.position
		let sum = 0
		let count = 0
		for (let i = 0; i < position.count; i++) {
			if (Math.hypot(position.getY(i), position.getZ(i)) < radius * 0.75) continue
			sum += position.getX(i)
			count++
		}
		const center = new Vector3(count ? sum / count : 0, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2)

		// The blades spin around their local X: same space as the blades, without their spin
		this._hint = new Group()
		this._hint.name = 'fanHint'
		this._hint.position.copy(center).applyMatrix4(this.helix.matrix)
		this.helix.parent.add(this._hint)
		// In the blades' plane, a plane (facing +Z) has to face along X: toward the camera's side, so the arrow
		// isn't mirrored and turns counter-clockwise on screen
		this._hintPlaneQuaternions = [1, -1].map((side) =>
			new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (side * Math.PI) / 2),
		)

		const ringSize = (radius * 2 * HINT_SCALE) / 0.84 // the arrow's circle is 0.84 of its texture
		this._hintRing = new Mesh(new PlaneGeometry(ringSize, ringSize), this._createHintMaterial(createCrankArrowTexture()))
		this._hintRing.name = 'fanHintRing'
		this._hint.add(this._hintRing)

		this._hintLabelTexture = canvasTexture(64, 32, () => {})
		this._hintLabel = new Mesh(new PlaneGeometry(ringSize * 0.5, ringSize * 0.25), this._createHintMaterial(this._hintLabelTexture))
		this._hintLabel.name = 'fanHintLabel'
		this._hintLabel.position.y = ringSize * 0.62
		this._hint.add(this._hintLabel)
		document.fonts?.load('32px VT323').then(() => this._drawHintLabel(this._hintLabelText, true))

		// Drawn (transparent) for the first frames so its shader compiles now, not when the server first overheats
		this._hintWarmFrames = 3
	}

	_createHintMaterial(map) {
		return new MeshBasicMaterial({
			map,
			color: HINT_COLOR,
			transparent: true,
			depthWrite: false,
			side: DoubleSide,
		})
	}

	_drawHintLabel(text, force = false) {
		if (!text || (text === this._hintLabelText && !force)) return
		this._hintLabelText = text
		const canvas = this._hintLabelTexture.image
		const ctx = canvas.getContext('2d')
		ctx.clearRect(0, 0, canvas.width, canvas.height)
		ctx.font = `${canvas.height}px VT323, monospace`
		ctx.textAlign = 'center'
		ctx.textBaseline = 'middle'
		ctx.fillStyle = '#150f00'
		ctx.fillText(text, canvas.width / 2 + 2, canvas.height / 2 + 2)
		ctx.fillStyle = '#ffffff'
		ctx.fillText(text, canvas.width / 2, canvas.height / 2)
		this._hintLabelTexture.needsUpdate = true
	}

	_updateHint() {
		const warming = this._hintWarmFrames > 0
		if (warming) this._hintWarmFrames--
		const visible = this.isShowed || warming
		this._hintRing.visible = visible
		this._hintLabel.visible = visible
		if (!visible) return

		// Halfway between the blades' plane and facing the camera: still in the scene, but readable
		const camera = this.experience.camera.instance
		this.helix.parent.getWorldQuaternion(_parentQuaternion)
		_axis.set(1, 0, 0).applyQuaternion(_parentQuaternion)
		_toCamera.copy(camera.getWorldPosition(_toCamera)).sub(this._hint.getWorldPosition(_hintPosition))
		const side = _axis.dot(_toCamera) >= 0 ? 0 : 1
		_quaternion.copy(_parentQuaternion).multiply(this._hintPlaneQuaternions[side])
		camera.getWorldQuaternion(_cameraQuaternion)
		_quaternion.slerp(_cameraQuaternion, HINT_FACE_CAMERA)
		this._hint.quaternion.copy(_parentQuaternion.invert()).multiply(_quaternion)

		// Counter-clockwise, choppy; it stops and fades while you crank: you got it
		const cranking = this.isCranking
		if (!cranking) {
			const step = Math.floor((this.experience.time.elapsed / 1000 / HINT_TURN_SECONDS) * HINT_STEPS)
			this._hintRing.rotation.z = (step * Math.PI * 2) / HINT_STEPS
		}
		this._hintRing.material.opacity = warming && !this.isShowed ? 0 : cranking ? 0.25 : 1
		this._hintLabel.material.opacity = warming && !this.isShowed ? 0 : 1

		const color = this.urgency > 0.6 ? HINT_URGENT_COLOR : HINT_COLOR
		this._hintRing.material.color.setHex(color)
		this._hintLabel.material.color.setHex(color)

		const turnsLeft = Math.max(1, Math.ceil((1 - this.progress) * SETTINGS.turns))
		this._drawHintLabel(`×${turnsLeft}`)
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
