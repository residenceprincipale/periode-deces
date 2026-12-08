import Experience from 'core/Experience.js'
import { Fn, floor, vec4, renderOutput, uniform, screenUV, length, smoothstep } from 'three/tsl'
import { NoToneMapping, RenderPipeline, WebGPURenderer } from 'three/webgpu'
import { Inspector } from 'three/addons/inspector/Inspector.js'
import { pixelationPass } from 'three/addons/tsl/display/PixelationPassNode.js'
import { CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'

// Healthy look → fully degraded look (setDegradation(1), when you're about to be fired)
const POSTERIZE_LEVELS = { healthy: 17, degraded: 6 }
const PIXEL_SIZE = { healthy: 2, degraded: 4 }
const VIGNETTE_MAX = 0.85

const posterizeLevels = uniform(POSTERIZE_LEVELS.healthy)
const vignetteStrength = uniform(0)

const posterize = Fn(([color]) => {
	const rgb = floor(color.rgb.mul(posterizeLevels)).div(posterizeLevels)
	return vec4(rgb, color.a)
})

// Dark edges, 0 = none
const vignette = Fn(([color]) => {
	const distance = length(screenUV.sub(0.5)).mul(1.4)
	const shade = smoothstep(0.45, 1, distance).mul(vignetteStrength).oneMinus()
	return vec4(color.rgb.mul(shade), color.a)
})

export default class Renderer {
	constructor() {
		this.experience = new Experience()
		this.canvas = this.experience.canvas
		this.sizes = this.experience.sizes
		this.scene = this.experience.scene
		this.cssScene = this.experience.cssScene
		this.camera = this.experience.camera

		this._createInstance()
		this._createCssInstance()
		this._createPipeline()
		this._createLoop()
	}

	_createInstance() {
		this.instance = new WebGPURenderer({
			canvas: this.canvas,
			powerPreference: 'high-performance',
			antialias: false,
		})
		this.instance.outputColorSpace = 'srgb'
		this.instance.setClearColor('#211d20')
		this.instance.setSize(this.sizes.width, this.sizes.height)
		this.instance.setPixelRatio(Math.min(this.sizes.pixelRatio, 2))

		if (this.experience.debug.active) {
			this.instance.inspector = new Inspector()
			this.experience.debug.attach(this.instance.inspector)
		}
	}

	_createCssInstance() {
		this.cssInstance = new CSS3DRenderer()
		this.cssInstance.setSize(this.sizes.width, this.sizes.height)
		this.cssInstance.domElement.style.position = 'fixed'
		this.cssInstance.domElement.style.top = 0
		this.cssInstance.domElement.style.pointerEvents = 'none'
		document.body.appendChild(this.cssInstance.domElement)
	}

	_createPipeline() {
		this._pixelSize = uniform(PIXEL_SIZE.healthy)
		this._pixelationPass = pixelationPass(this.scene, this.camera.instance, this._pixelSize, 0, 0)

		this._pipeline = new RenderPipeline(this.instance)
		this._pipeline.outputColorTransform = false
		this._pipeline.outputNode = renderOutput(vignette(posterize(this._pixelationPass)), NoToneMapping)
	}

	/**
	 * The picture gets worse as the manager's satisfaction drops: bigger pixels, fewer colors, dark vignette.
	 * @param {number} amount 0 = normal … 1 = about to be fired
	 */
	setDegradation(amount) {
		const t = Math.max(0, Math.min(1, amount))
		// Whole pixels only (2, 3, 4): fractional sizes look blurry, not retro
		this._pixelSize.value = Math.round(PIXEL_SIZE.healthy + (PIXEL_SIZE.degraded - PIXEL_SIZE.healthy) * t)
		posterizeLevels.value = Math.round(POSTERIZE_LEVELS.healthy + (POSTERIZE_LEVELS.degraded - POSTERIZE_LEVELS.healthy) * t)
		vignetteStrength.value = VIGNETTE_MAX * t
	}

	_createLoop() {
		this.instance.setAnimationLoop((timestamp) => {
			this.experience.time.update(timestamp)
		})
	}

	resize() {
		this.instance.setSize(this.sizes.width, this.sizes.height)
		this.instance.setPixelRatio(Math.min(this.sizes.pixelRatio, 2))
		this.cssInstance.setSize(this.sizes.width, this.sizes.height)
	}

	update() {
		this._pixelationPass.camera = this.camera.instance
		this._pipeline.render()
		this.cssInstance.render(this.cssScene, this.camera.instance)
	}
}
