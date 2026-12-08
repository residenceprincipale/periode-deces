import Experience from './Experience.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CameraHelper, PerspectiveCamera, Vector3, Group } from 'three/webgpu'
import InputManager from 'utils/InputManager.js'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import gsap from 'gsap'
import settings from './Camera/settings.js'

// Game-over zoom-out end point (see zoomOut)
const ZOOM_OUT_POSITION = new Vector3(0, 42, 34)
const ZOOM_OUT_TARGET = new Vector3(0, 0, -14)
const ZOOM_OUT_FAR = 260

export default class Camera {
	constructor() {
		this.experience = new Experience()
		this.sizes = this.experience.sizes
		this.scene = this.experience.scene
		this.canvas = this.experience.canvas
		this.debug = this.experience.debug
		this.time = this.experience.time

		/**
		 * @type {{ fov: number, frustum: { min: number, max: number }, position: Vector3, target: Vector3, currentCamera: 'sceneCamera' | 'controlsCamera' | 'fpsCamera' }}
		 */
		this.options = {
			fov: settings.fov,
			frustum: settings.frustum,
			position: new Vector3(settings.position.x, settings.position.y, settings.position.z),
			target: new Vector3(settings.target.x, settings.target.y, settings.target.z),
			currentCamera: settings.currentCamera,
		}

		this.setInstance()
		if (this.options.currentCamera === 'controlsCamera') this.setControlsCamera()
		if (this.options.currentCamera === 'fpsCamera') this.setFpsCamera()

		this.createCameraGroup();
		this.setupIdleAnimation();
	}

	#ensureCameraHelper() {
		if (!this.sceneCamera.cameraHelper) {
			this.sceneCamera.cameraHelper = new CameraHelper(this.sceneCamera)
			this.sceneCamera.cameraHelper.name = 'cameraHelper'
			this.scene.add(this.sceneCamera.cameraHelper)
		}
		this.#setCameraHelperVisible()
	}

	#setCameraHelperVisible() {
		if (!this.sceneCamera.cameraHelper) return
		this.sceneCamera.cameraHelper.visible = settings.cameraHelper && settings.currentCamera !== 'sceneCamera'
	}

	#setCameraDebugPositionAndTarget(camera) {
		const debugCameraPosition = JSON.parse(sessionStorage.getItem('debugCameraPosition'))
		const debugCameraTarget = JSON.parse(sessionStorage.getItem('debugCameraTarget'))

		if (debugCameraPosition) {
			camera.position.copy(new Vector3(debugCameraPosition.x, debugCameraPosition.y, debugCameraPosition.z))
		} else {
			camera.position.copy(this.options.position)
		}

		if (debugCameraTarget) {
			camera.lookAt(new Vector3(debugCameraTarget.x, debugCameraTarget.y, debugCameraTarget.z))
			if (camera.controls?.target)
				camera.controls.target.copy(new Vector3(debugCameraTarget.x, debugCameraTarget.y, debugCameraTarget.z))
		} else {
			camera.lookAt(this.options.target)
		}
	}

	// Create a group to apply the breathing animation
	createCameraGroup() {
		this.cameraGroup = new Group();
		this.cameraGroup.add(this.instance);  // Add the camera to the group
		this.scene.add(this.cameraGroup);     // Add the group to the scene
	}

	/** Quick choppy screen shake (missed / failed task). Moves the group on x only: the breathing tween owns y. */
	shake(strength = 0.04) {
		this._shakeTl?.kill()
		this.cameraGroup.position.x = 0
		this._shakeTl = gsap
			.timeline()
			.to(this.cameraGroup.position, { x: strength, duration: 0.05, ease: 'steps(1)' })
			.to(this.cameraGroup.position, { x: -strength, duration: 0.05, ease: 'steps(1)' })
			.to(this.cameraGroup.position, { x: strength * 0.5, duration: 0.05, ease: 'steps(1)' })
			.to(this.cameraGroup.position, { x: 0, duration: 0.05, ease: 'steps(1)' })
	}

	// Setup a breathing animation using GSAP on the camera group
	setupIdleAnimation() {
		gsap.to(this.cameraGroup.position, {
			y: '+=0.06',   // Slight up and down movement
			repeat: -1,   // Loop indefinitely
			yoyo: true,   // Make the animation reverse back to the original state
			duration: 2,  // Duration of each loop (adjust for speed)
			ease: 'sine.inOut'  // Smooth easing for a breathing effect
		});

		gsap.to(this.cameraGroup.rotation, {
			x: '+=0.013',   // Slight tilting
			repeat: -1,    // Loop indefinitely
			yoyo: true,    // Make the animation reverse
			duration: 4,   // Duration of each loop
			ease: 'sine.inOut'  // Smooth easing
		});
	}

	setInstance() {
		this.sceneCamera = new PerspectiveCamera(
			this.options.fov,
			this.sizes.width / this.sizes.height,
			this.options.frustum.min,
			this.options.frustum.max,
		)
		this.sceneCamera.position.copy(this.options.position)
		this.sceneCamera.lookAt(this.options.target)
		this.sceneCamera.updateMatrixWorld()
		this.sceneCamera.name = 'sceneCamera'

		this.instance = this.sceneCamera
	}

	setControlsCamera() {
		this.controlsCamera = new PerspectiveCamera(50, this.sizes.width / this.sizes.height)
		this.controlsCamera.name = 'controlsCamera'
		this.controlsCamera.controls = new OrbitControls(this.controlsCamera, this.canvas)

		//Apply saved settings
		this.controlsCamera.controls.addEventListener('change', () => {
			sessionStorage.setItem('debugCameraPosition', JSON.stringify(this.controlsCamera.position))
			sessionStorage.setItem('debugCameraTarget', JSON.stringify(this.controlsCamera.controls.target))
		})

		this.#setCameraDebugPositionAndTarget(this.controlsCamera)

		this.#ensureCameraHelper()

		this.instance = this.controlsCamera
	}

	setFpsCamera() {
		this.fpsCamera = new PerspectiveCamera(50, this.sizes.width / this.sizes.height)
		this.fpsCamera.name = 'fpsCamera'

		this.#setCameraDebugPositionAndTarget(this.fpsCamera)

		this.fpsCamera.controls = new PointerLockControls(this.fpsCamera, this.canvas)
		this.fpsCamera.controls.lockControls = () => {
			if (this.instance.name !== 'fpsCamera') return
			this.fpsCamera.controls.lock()
		}
		this.canvas.addEventListener('click', this.fpsCamera.controls.lockControls)

		const movement = {
			moveForward: false,
			moveBackward: false,
			moveLeft: false,
			moveRight: false,
			moveFaster: false,
		}

		const actions = {
			up: 'moveForward',
			down: 'moveBackward',
			left: 'moveLeft',
			right: 'moveRight',
			shift: 'moveFaster',
		}

		Object.keys(actions).forEach((action) => {
			InputManager.on(action, (value) => (movement[actions[action]] = value))
		})

		const direction = new Vector3()

		this.time.on('tick', () => {
			if (!this.fpsCamera.controls.isLocked) return
			this.fpsCamera.getWorldDirection(direction)
			const speed = movement.moveFaster ? 0.05 : 0.01
			const directionSpeed = direction.multiplyScalar(speed * this.time.delta)
			if (movement.moveForward) this.fpsCamera.position.add(directionSpeed)
			if (movement.moveBackward) this.fpsCamera.position.sub(directionSpeed)
			if (movement.moveRight) this.fpsCamera.position.add(directionSpeed.cross(this.fpsCamera.up))
			if (movement.moveLeft) this.fpsCamera.position.sub(directionSpeed.cross(this.fpsCamera.up))
		})

		this.fpsCamera.controls.addEventListener('change', () => {
			sessionStorage.setItem('debugCameraPosition', JSON.stringify(this.fpsCamera.position))

			const target = new Vector3()
			this.fpsCamera.getWorldDirection(target).multiplyScalar(20)
			target.add(this.fpsCamera.position)

			sessionStorage.setItem('debugCameraTarget', JSON.stringify(target))
		})

		this.#ensureCameraHelper()

		this.instance = this.fpsCamera
	}

	resetDebugPosition() {
		sessionStorage.removeItem('debugCameraPosition')
		sessionStorage.removeItem('debugCameraTarget')

		if (this.instance.name === 'sceneCamera') return
		this.instance.position.copy(this.options.position)
		this.instance.lookAt(this.options.target)
	}

	resize() {
		this.instance.aspect = this.sizes.width / this.sizes.height
		this.instance.updateProjectionMatrix()
	}

	setDebug() {
		this.debug.registerFile(settings, settings.file)

		const folder = this.debug.ui.addFolder('Camera')

		folder.add(settings, 'fov', 0, 180, 1).onChange((value) => {
			this.options.fov = value
			this.sceneCamera.fov = value
			this.sceneCamera.updateProjectionMatrix()
			this.sceneCamera.cameraHelper?.update()
		})

		folder.add(settings.frustum, 'min', 0.1, 100, 0.1).name('near').onChange((value) => {
			this.options.frustum.min = value
			this.sceneCamera.near = value
			this.sceneCamera.updateProjectionMatrix()
			this.sceneCamera.cameraHelper?.update()
		})

		folder.add(settings.frustum, 'max', 0.1, 100, 0.1).name('far').onChange((value) => {
			this.options.frustum.max = value
			this.sceneCamera.far = value
			this.sceneCamera.updateProjectionMatrix()
			this.sceneCamera.cameraHelper?.update()
		})

		folder.add(settings.position, 'x').name('position.x')
		folder.add(settings.position, 'y').name('position.y')
		folder.add(settings.position, 'z').name('position.z')
		folder.add(settings.target, 'x').name('target.x')
		folder.add(settings.target, 'y').name('target.y')
		folder.add(settings.target, 'z').name('target.z')

		folder.add(settings, 'currentCamera', ['sceneCamera', 'controlsCamera', 'fpsCamera']).onChange((value) => {
			const isSceneCamera = value === 'sceneCamera'

			if (!isSceneCamera) {
				this[`set${value.charAt(0).toUpperCase() + value.slice(1)}`]()
				this.#setCameraDebugPositionAndTarget(this[value])
			}

			this.#setCameraHelperVisible()
			if (this.controlsCamera) this.controlsCamera.controls.enabled = value === 'controlsCamera'
			this.instance = this[value]
		})

		folder.add(settings, 'cameraHelper').name('camera helper').onChange(() => this.#setCameraHelperVisible())

		folder.add({ reset: () => this.resetDebugPosition() }, 'reset').name('Reset debug position')
	}

	dispose() {
		this.scene.remove(this.sceneCamera)
		if (this.sceneCamera.cameraHelper) {
			this.sceneCamera.cameraHelper.dispose()
			this.scene.remove(this.sceneCamera.cameraHelper)
		}
		if (this.controlsCamera) {
			this.controlsCamera.controls.dispose()
			this.scene.remove(this.controlsCamera)
		}
		if (this.fpsCamera) {
			this.fpsCamera.controls.removeEventListener('change', this.fpsCamera.controls._listeners.change[0])
			this.fpsCamera.controls.dispose()
			this.canvas.removeEventListener('click', this.fpsCamera.controls.lockControls)
			this.scene.remove(this.fpsCamera)
		}
	}

	headAnimation() {
		gsap.to(this.instance.position, {
			x: -0.5,
			y: 3,
			z: 1,
		})
	}

	/** Lean toward the boss popping up on the left (game over). Returns the tween. */
	bossAnimation() {
		gsap.killTweensOf(this.instance.position)
		return gsap.to(this.instance.position, { x: -0.9, y: 3, z: 1.2, duration: 0.8, ease: 'steps(8)' })
	}

	/**
	 * Game-over zoom-out (T-204): from the desk, back and up through the ceiling to a high view of the office.
	 * Slow start, fast end, choppy steps. Call restore() before playing again.
	 * @param {{ duration?: number, onUpdate?: (height: number) => void }} options onUpdate gets the camera height
	 * @returns {gsap.core.Tween}
	 */
	zoomOut({ duration = 4, onUpdate } = {}) {
		const from = new Vector3()
		const target = this.options.target.clone()
		const position = this.instance.position
		const look = new Vector3()
		const proxy = { t: 0 }

		return gsap.to(proxy, {
			t: 1,
			duration,
			ease: 'steps(32)',
			// Set up when the zoom actually starts (it's usually queued after the boss), not when it's created
			onStart: () => {
				gsap.killTweensOf(position)
				from.copy(position) // wherever the camera is (it may be leaning toward the boss)
				this.instance.far = ZOOM_OUT_FAR
				this.instance.updateProjectionMatrix()
			},
			onUpdate: () => {
				const k = proxy.t * proxy.t
				position.lerpVectors(from, ZOOM_OUT_POSITION, k)
				look.lerpVectors(target, ZOOM_OUT_TARGET, Math.min(1, k * 1.5))
				this.instance.lookAt(look)
				onUpdate?.(position.y)
			},
		})
	}

	/** Back to the desk view after zoomOut() */
	restore() {
		gsap.killTweensOf(this.instance.position)
		this.instance.position.copy(this.options.position)
		this.instance.lookAt(this.options.target)
		this.instance.far = this.options.frustum.max
		this.instance.updateProjectionMatrix()
	}

	resetAnimation() {
		gsap.to(this.instance.position, {
			x: this.options.position.x,
			y: this.options.position.y,
			z: this.options.position.z,
		})
	}

	update() {
		// add idle animation of camera moving with gsap on loop
	}
}
