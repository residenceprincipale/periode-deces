import addObjectDebug from '@/webgl/utils/addObjectDebug'
import Task from 'core/Task.js'
import { BatchedMesh, BoxGeometry, Matrix4, Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three/webgpu'
import { CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js'
import Graph from './activities/Graph'
import Mail from './activities/Mail'
import Ads from './Ads'
import { setCursor, clearCursor } from '@/webgl/utils/cursor.js'
import { SCREEN, SCREEN_RESOLUTION } from './activities/placement.js'

// World size of one design px of the 300×166 screen (2× the old 150×83 layout)
const SCREEN_CSS3D_SCALE = 0.00525

// The monitor: a notification pops up (showing); click it to open the activity (playing).
export default class Computer extends Task {
	constructor() {
		super('computer')
		this.scene = this.experience.scene
		this.debug = this.experience.debug
		this.camera = this.experience.camera // Get the camera for projection
		this.resources = this.scene.resources
		this.sizes = this.experience.sizes

		this.css3dRenderer = this.experience.renderer.cssInstance
		this.css3dScene = this.experience.cssScene

		this.screenPoint = this.setScreenPoint()
		this.screenElement = this.setScreenElement()
		this.screenBounds = this.setScreenBounds()

		this._createMaterial()
		this._createMesh()
		this._createDebug()

		this.tempPosition = new Vector3()

		// Screen activities, same interface (see Graph.js). Main sets `mailUnlocked` each day.
		this._activities = { graph: new Graph(), mail: new Mail() }
		this._activity = this._activities.graph
		this.mailUnlocked = false
		// Pop-up ads while the computer is in use; Main sets `ads.interval` each day
		this.ads = new Ads()

		Object.values(this._activities).forEach((activity) => {
			activity.on('end', () => {
				const { reward, failed } = activity.result
				activity.hide()
				activity.reset()
				// Done badly (graph far from the curve, wrong email reply): may still pay a bit, but the manager notices
				if (failed) this.fail(reward)
				else this.complete(reward)
			})
		})

		this.sizes.on('resize', this.resize.bind(this))

		this._createListeners()
	}

	_createListeners() {
		this.experience.interactionManager.addInteractiveObject(this.mesh)
		this.mesh.addEventListener('click', this._handleMouseClick)
		this.mesh.addEventListener('mouseenter', this._handleMouseEnter)
		this.mesh.addEventListener('mouseleave', this._handleMouseLeave)

		addEventListener('keydown', this._handleKeyDown)
		addEventListener('keyup', this._handleKeyUp)
	}

	_handleKeyDown = (event) => {
		if (event.repeat) return

		this._pressKey(event.code, true)
	}

	_handleKeyUp = (event) => {
		this._pressKey(event.code, false)
	}

	/** The 3D key matching a keyboard key goes down while it's held */
	_pressKey(code, pressed) {
		const key = this.keysMap.get(code)
		if (!key) return
		this._keys.setMatrixAt(key.instanceId, pressed ? key.pressedMatrix : key.matrix)
	}

	_handleMouseClick = () => {
		if (this.isShowed) this.play()
	}

	_handleMouseEnter = () => {
		if (this.isShowed) setCursor(this, 'pointer')
	}

	_handleMouseLeave = () => {
		clearCursor(this)
	}

	/** Which app pops a notification: the graph, or (once unlocked) a coin flip with the mail */
	onShow() {
		const useMail = this.mailUnlocked && Math.random() < 0.5
		this._activity = useMail ? this._activities.mail : this._activities.graph
		this._activity.showTask()
		this.ads.rearm()
	}

	onPlay() {
		clearCursor(this)
		this._activity.playTask()
	}

	/** The notification flashes red ("opportunité manquée") then disappears */
	onMiss() {
		clearCursor(this)
		this._activity.missTask()
	}

	/** The monitor can't move (the HTML screen is glued separately): the screen glitches instead */
	onFlinch() {
		const screen = this.uiElement.element.firstElementChild
		screen.classList.remove('is-glitching')
		void screen.offsetWidth // restart the animation
		screen.classList.add('is-glitching')
		clearTimeout(this._glitchTimeout)
		this._glitchTimeout = setTimeout(() => screen.classList.remove('is-glitching'), 400)
	}

	/** Back to idle immediately: no notification, no activity on screen. */
	onReset() {
		Object.values(this._activities).forEach((activity) => activity.reset())
		this.ads.reset()
		clearCursor(this)
	}

	_createMaterial() {
		const texture = this.resources.items.bakeTexture
		texture.channel = 1

		this.material = new MeshBasicMaterial({
			map: texture,
		})
	}

	_createMesh() {
		this.mesh = this.resources.items.computerModel.scene.clone()

		this.mesh.traverse((child) => {
			if (child.isMesh) {
				child.material = this.material
			}
		})
		this._batchKeys(this.mesh.getObjectByName('keys'))
		this.add(this.mesh)

		return this.mesh
	}

	/**
	 * The keyboard is ~64 separate key meshes: 64 draw calls for a few hundred triangles. They're merged into
	 * one BatchedMesh (one draw call) that still moves each key on its own. `keysMap`: event.code → instance.
	 */
	_batchKeys(group) {
		const keys = group.children.filter((child) => child.isMesh)
		const vertexCount = keys.reduce((sum, key) => sum + key.geometry.attributes.position.count, 0)
		const indexCount = keys.reduce((sum, key) => sum + (key.geometry.index?.count ?? 0), 0)

		this._keys = new BatchedMesh(keys.length, vertexCount, indexCount, this.material)
		this._keys.name = 'keysBatch'
		this.keysMap = new Map()
		for (const key of keys) {
			key.updateMatrix()
			const instanceId = this._keys.addInstance(this._keys.addGeometry(key.geometry))
			this._keys.setMatrixAt(instanceId, key.matrix)
			this.keysMap.set(key.name, {
				instanceId,
				matrix: key.matrix.clone(),
				pressedMatrix: new Matrix4().makeTranslation(0, -0.01, 0).multiply(key.matrix),
			})
		}
		group.remove(...keys)
		group.add(this._keys)
	}

	_addScreenLayer(element, { interactive = false } = {}) {
		if (interactive) {
			element.addEventListener('mouseenter', this._handleMouseEnter)
			element.addEventListener('mouseleave', this._handleMouseLeave)
			element.addEventListener('click', this._handleMouseClick)
		}

		// The browser rasterizes CSS3D elements at their layout size, then stretches them: a 300 px wide screen
		// filling half the window looks blocky. So the screen is laid out SCREEN_RESOLUTION times bigger
		// (CSS zoom on the element, inside a wrapper that takes the 3D transform) and the 3D object scaled down.
		const layer = document.createElement('div')
		layer.className = 'computer-screen-layer'
		layer.style.width = `${SCREEN.width * SCREEN_RESOLUTION}px`
		layer.style.height = `${SCREEN.height * SCREEN_RESOLUTION}px`
		element.style.zoom = SCREEN_RESOLUTION
		element.replaceWith(layer) // stays in the document: activities look their elements up right after
		layer.append(element)

		const scale = SCREEN_CSS3D_SCALE / SCREEN_RESOLUTION
		const cssObject = new CSS3DObject(layer)
		cssObject.position.copy(this.screenPoint.position)
		cssObject.rotation.copy(this.screenPoint.rotation)
		cssObject.scale.set(scale, scale, scale)
		this.css3dScene.add(cssObject)

		return cssObject
	}

	setScreenElement() {
		const wallpaper = document.querySelector('.computer-screen-wallpaper')
		const ui = document.querySelector('.computer-screen-ui')

		this.wallpaperElement = this._addScreenLayer(wallpaper)
		this.uiElement = this._addScreenLayer(ui, { interactive: true })

		return this.uiElement
	}

	setScreenBounds() {
		const screenBounds = {}

		screenBounds.left = this.screenPoint.position.x
		screenBounds.right = this.screenPoint.position.x
		screenBounds.top = this.screenPoint.position.y
		screenBounds.bottom = this.screenPoint.position.y

		return screenBounds
	}

	/** Where the HTML screen is glued in 3D. Invisible, except for a red marker cube in #debug. */
	setScreenPoint() {
		const screenPoint = new Object3D()
		screenPoint.position.set(0.06, 2.17, -0.47)

		if (this.debug.active) {
			screenPoint.add(new Mesh(new BoxGeometry(0.1, 0.1, 0.1), new MeshBasicMaterial({ color: 0xff0000 })))
		}

		this.scene.add(screenPoint)

		return screenPoint
	}

	onUpdate(delta) {
		if (this.isShowed) this._activity.setUrgency(this.urgency)
		this._activity.update(delta)
		if (!this.isIdle) this.ads.update(delta)
	}

	_createDebug() {
		if (this.debug.active) {
			addObjectDebug(this.debug.ui, this.screenPoint, { title: 'Cube' })
		}
	}

	resize() {
		this.css3dRenderer.setSize(this.experience.sizes.width, this.experience.sizes.height)
		Object.values(this._activities).forEach((activity) => activity.resize())
	}
}
