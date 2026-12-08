import addObjectDebug from '@/webgl/utils/addObjectDebug'
import Task from 'core/Task.js'
import { BoxGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three/webgpu'
import { CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js'
import Graph from './activities/Graph'

// Native screen is 300×166 (2× the old 150×83 layout). Halve CSS3D scale to keep the same world size.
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

		this._graphActivity = new Graph()

		this._graphActivity.on('end', () => {
			const { reward, failed } = this._graphActivity.result
			this._graphActivity.hide()
			this._graphActivity.reset()
			// Too far from the curve: the trade still pays a bit, but the manager notices
			if (failed) this.fail(reward)
			else this.complete(reward)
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

		const key = this.keysMap.get(event.code)
		if (key) {
			key.position.y = -0.01
		}
	}

	_handleKeyUp = (event) => {
		const key = this.keysMap.get(event.code)
		if (key) {
			key.position.y = 0
		}
	}

	_handleMouseClick = () => {
		if (this.isShowed) this.play()
	}

	_handleMouseEnter = () => {
		if (this.isShowed) document.documentElement.style.cursor = 'pointer'
	}

	_handleMouseLeave = () => {
		document.documentElement.style.cursor = ''
	}

	onShow() {
		//TODO: Show random task
		this._graphActivity.showTask()
	}

	onPlay() {
		document.documentElement.style.cursor = ''
		this._graphActivity.playTask()
	}

	/** The notification flashes red ("opportunité manquée") then disappears */
	onMiss() {
		document.documentElement.style.cursor = ''
		this._graphActivity.missTask()
	}

	/** Back to idle immediately: no notification, no activity on screen. */
	onReset() {
		this._graphActivity.reset()
		document.documentElement.style.cursor = ''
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
			if (child.name === 'keys') {
				this.keysMap = new Map(child.children.map((key) => [key.name, key]))
			}
		})
		this.add(this.mesh)

		return this.mesh
	}

	_addScreenLayer(element, { interactive = false } = {}) {
		if (interactive) {
			element.addEventListener('mouseenter', this._handleMouseEnter)
			element.addEventListener('mouseleave', this._handleMouseLeave)
			element.addEventListener('click', this._handleMouseClick)
		}

		const cssObject = new CSS3DObject(element)
		cssObject.position.copy(this.screenPoint.position)
		cssObject.rotation.copy(this.screenPoint.rotation)
		cssObject.scale.set(SCREEN_CSS3D_SCALE, SCREEN_CSS3D_SCALE, SCREEN_CSS3D_SCALE)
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

	setScreenPoint() {
		const screenPoint = new Mesh(new BoxGeometry(0.1, 0.1, 0.1), new MeshBasicMaterial({ color: 0xff0000 }))
		screenPoint.position.set(0.06, 2.17, -0.47)

		this.scene.add(screenPoint)

		return screenPoint
	}

	onUpdate(delta) {
		if (this.isShowed) this._graphActivity.setUrgency(this.urgency)
		this._graphActivity.update(delta)
	}

	_createDebug() {
		if (this.debug.active) {
			addObjectDebug(this.debug.ui, this.screenPoint, { title: 'Cube' })
		}
	}

	resize() {
		this.css3dRenderer.setSize(this.experience.sizes.width, this.experience.sizes.height)
		this._graphActivity.resize()
	}
}
