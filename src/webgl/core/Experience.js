import Debug from 'core/Debug.js'
import Sizes from 'core/Sizes.js'
import Time from 'core/Time.js'
import Camera from 'core/Camera.js'
import Renderer from './Renderer.js'
import SceneManager from 'core/SceneManager.js'
import { Mesh, Scene } from 'three/webgpu'
import InteractionManager from 'core/InteractionManager.js'
import { SubtitlesManager } from '@/webgl/core/SubtitlesManager.js'

let instance = null

export default class Experience {
	constructor(_canvas) {
		// Singleton
		if (instance) {
			return instance
		}
		instance = this

		// Global access
		window.experience = this

		// Options
		this.canvas = _canvas

		// Setup
		this.time = new Time()
		this.scene = new Scene()
		this.cssScene = new Scene()
		this.debug = new Debug()
		this.sizes = new Sizes()
		this.camera = new Camera()
		this.time.on('tick', () => {
			this.update()
		})
		this.interactionManager = new InteractionManager(this.camera.instance)
		this.renderer = new Renderer()
		this.subtitlesManager = new SubtitlesManager()

		// In #debug, the panel (three's Inspector) is loaded on demand first: players never download it
		const start = () => {
			if (this.debug.active) this.camera.setDebug()
			this.activeScene = new SceneManager()
		}
		if (this.debug.active) this.debug.load(this.renderer.instance).then(start)
		else start()

		this.sizes.on('resize', () => {
			this.resize()
		})
	}

	resize() {
		this.camera.resize()
		this.renderer.resize()
	}

	update() {
		this.activeScene?.update?.()
		this.renderer.update()
		this.debug.update()
		this.interactionManager.update()
	}

	destroy() {
		this.sizes.off('resize')
		this.time.off('tick')

		// Traverse the whole scene
		this.scene.traverse((child) => {
			// Test if it's a mesh
			if (child instanceof Mesh) {
				child.geometry.dispose()

				// Loop through the material properties
				Object.keys(child.material).forEach((key) => {
					const value = child.material[key]

					// Test if there is a dispose function
					if (value && typeof value.dispose === 'function') {
						value.dispose()
					}
				})
			}
		})

		this.time.dispose()
		this.camera.dispose()
		this.renderer.instance.setAnimationLoop(null)
		this.debug.inspector?.dispose?.()
		this.renderer.instance.dispose()
		if (this.debug.ui?.destroy) this.debug.ui.destroy()
	}
}
