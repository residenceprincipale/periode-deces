import { gsap } from 'gsap'
import { Box3, BoxGeometry, Color, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three/webgpu'
import Component from 'core/Component.js'
import Experience from 'core/Experience.js'
import { worldToScreen } from '@/webgl/utils/screen.js'
import { setStyle, px } from '@/webgl/utils/dom.js'
import { beep, noise } from '@/webgl/utils/sound.js'
import { createPuffTexture, createStreakTexture } from '@/webgl/utils/particleTextures.js'

const BASE_COLOR = new Color(0x333333)
const HOT_COLOR = new Color(0xff2a00)
const LED_COLORS = {
	ok: new Color(0x3cb043),
	warm: new Color(0xfcb637),
	hot: new Color(0xfe0d0d),
	off: new Color(0x111111),
}
const SMOKE_COUNT = 14
const AIR_COUNT = 8
const PUFF_SHAPES = 3
const ALARM_FROM_HEAT = 0.75
const SMOKE_FROM_HEAT = 0.45

/**
 * The cheap server next to the desk (`_NAS` in desk.glb). Pure feedback, no gameplay:
 * its `heat` (0 → 1) follows the fan task's urgency, so cranking the fan (which gives patience back) cools it.
 *
 * Heat shows as: red pulsing tint, blinking LEDs, smoke drifting into view, a red vignette on the left edge,
 * a "SERVEUR 87°C" label and an alarm beep near the end. A missed fan task = crash() (flash, blue screen, noise).
 * The server is mostly off-screen on narrow windows, which is why the vignette and the label exist.
 */
export default class Server extends Component {
	/**
	 * @param {{ desk: import('./Desk.js').default, fan: import('./Fan.js').default }} options
	 */
	constructor({ desk, fan }) {
		super()
		this.experience = new Experience()
		this._fan = fan

		this.heat = 0
		this._time = 0
		// Particles are drawn (fully transparent) for the first frames, so their shaders compile during the menu
		// and not the first time the server overheats, mid-game (a visible hitch on weak GPUs)
		this._warmFrames = 3
		this._beepTimer = 0
		this._crashTime = 0

		this._vignetteElement = document.querySelector('.heat-vignette')
		this._labelElement = document.querySelector('.server-temp')
		this._labelValueElement = this._labelElement?.querySelector('.server-temp__value')
		this._flashElement = document.querySelector('.crash-flash')
		this._screenErrorElement = document.querySelector('.screen-error')

		this._setMesh(desk)
		this._createLeds()
		// Soft lumpy puffs (a few shapes) and thin curved gusts, instead of flat squares
		const puffs = Array.from({ length: PUFF_SHAPES }, (_, i) => createPuffTexture(i))
		this._smoke = this._createParticles(
			SMOKE_COUNT,
			new PlaneGeometry(0.34, 0.34),
			0x3a3430,
			(i) => puffs[i % PUFF_SHAPES],
		)
		const streak = createStreakTexture()
		this._air = this._createParticles(AIR_COUNT, new PlaneGeometry(0.3, 0.075), 0xe8f4ff, () => streak)
	}

	_setMesh(desk) {
		desk.updateMatrixWorld(true)
		this._mesh = desk.mesh.getObjectByName('_NAS')
		this._material = new MeshBasicMaterial({ color: BASE_COLOR.clone() })
		this._mesh.material = this._material

		const box = new Box3().setFromObject(this._mesh)
		this._box = box
		this._smokeOrigin = new Vector3(box.max.x - 0.1, box.max.y, (box.min.z + box.max.z) / 2)
		this._labelPoint = new Vector3(box.max.x, box.max.y, box.max.z)
		this._airTarget = new Vector3(box.max.x, box.max.y - 0.5, (box.min.z + box.max.z) / 2)
	}

	/** Three status LEDs on the front face, near the top */
	_createLeds() {
		const geometry = new BoxGeometry(0.05, 0.05, 0.01)
		this._leds = [0, 1, 2].map((i) => {
			const led = new Mesh(geometry, new MeshBasicMaterial({ color: LED_COLORS.ok.clone() }))
			led.position.set(this._box.max.x - 0.12 - i * 0.09, this._box.max.y - 0.15, this._box.max.z + 0.006)
			this.add(led)
			return led
		})
	}

	_createParticles(count, geometry, color, textureAt) {
		return Array.from({ length: count }, (_, i) => {
			const mesh = new Mesh(
				geometry,
				new MeshBasicMaterial({ color, map: textureAt(i), transparent: true, opacity: 0, depthWrite: false }),
			)
			mesh.visible = false
			mesh.frustumCulled = false // tiny, and must render while warming up wherever they sit
			this.add(mesh)
			return { mesh, life: 0, maxLife: 1, velocity: new Vector3(), spin: 0, roll: 0, phase: 0 }
		})
	}

	// ─── Update ───────────────────────────────────────────────────────────────

	update(delta) {
		this._time += delta
		if (this._warmFrames > 0) this._warmFrames--

		const target = this._fan.isShowed ? this._fan.urgency : 0
		this.heat += (target - this.heat) * Math.min(1, delta * 4)
		if (this.heat < 0.002) this.heat = 0

		// Pulses faster the hotter it gets
		const pulse = 0.5 + 0.5 * Math.sin(this._time * (2 + this.heat * 14))

		this._updateTint(pulse)
		this._updateLeds()
		this._updateOverlay(pulse)
		this._updateAlarm(delta)
		this._updateSmoke(delta)
		this._updateAir(delta)
	}

	_updateTint(pulse) {
		if (this._crashTime > 0) {
			// Dead: black, with a dying flicker
			this._material.color.set(Math.sin(this._time * 40) > 0.6 ? 0x222222 : 0x050505)
			return
		}
		this._material.color.copy(BASE_COLOR).lerp(HOT_COLOR, this.heat * (0.55 + 0.45 * pulse))
	}

	_updateLeds() {
		const blinkSpeed = 2 + this.heat * 10
		this._leds.forEach((led, i) => {
			let color = LED_COLORS.ok
			if (this._crashTime > 0) color = LED_COLORS.off
			else if (this.heat > 0.7) color = Math.sin(this._time * blinkSpeed * 3 + i) > 0 ? LED_COLORS.hot : LED_COLORS.off
			else if (this.heat > 0.3) color = Math.sin(this._time * blinkSpeed + i * 2) > 0 ? LED_COLORS.warm : LED_COLORS.off
			else if (Math.sin(this._time * 6 + i * 4) > 0.9) color = LED_COLORS.off // normal disk activity flicker
			led.material.color.copy(color)
		})
	}

	_updateOverlay(pulse) {
		if (this._vignetteElement) {
			const strength = Math.max(0, (this.heat - 0.2) / 0.8)
			setStyle(this._vignetteElement, 'opacity', strength > 0 ? (strength * (0.6 + 0.4 * pulse)).toFixed(2) : '0')
		}

		if (!this._labelElement) return
		const visible = this.heat > 0.03
		this._labelElement.classList.toggle('is-visible', visible)
		if (!visible) return

		const temperature = `${Math.round(38 + this.heat * 62)}°C`
		if (this._labelValueElement.textContent !== temperature) this._labelValueElement.textContent = temperature
		this._labelElement.classList.toggle('is-hot', this.heat > ALARM_FROM_HEAT)

		// Glued to the server, but kept on screen: the server is off-frame on narrow windows
		const { x, y } = worldToScreen(this._labelPoint)
		const { width } = this.experience.sizes
		setStyle(this._labelElement, 'left', px(Math.min(width - 140, Math.max(16, x))))
		setStyle(this._labelElement, 'top', px(Math.max(90, y)))
	}

	_updateAlarm(delta) {
		if (this.heat < ALARM_FROM_HEAT || !this._fan.isShowed) {
			this._beepTimer = 0
			return
		}
		this._beepTimer -= delta
		if (this._beepTimer > 0) return
		beep({ frequency: 1500, duration: 0.07 })
		this._beepTimer = 0.6 - (this.heat - ALARM_FROM_HEAT) * 1.6
	}

	_updateSmoke(delta) {
		const rate = this.heat > SMOKE_FROM_HEAT ? ((this.heat - SMOKE_FROM_HEAT) / (1 - SMOKE_FROM_HEAT)) * 7 : 0
		this._smokeBudget = (this._smokeBudget || 0) + rate * delta
		while (this._smokeBudget >= 1) {
			this._smokeBudget--
			this._emitSmoke()
		}
		this._updateParticles(this._smoke, delta, (p, t) => {
			// Grows and slows down as it spreads, slowly turning
			p.mesh.scale.setScalar(0.5 + Math.sqrt(t) * 1.6)
			p.velocity.multiplyScalar(1 - delta * 0.6)
			p.roll += p.spin * delta
			p.mesh.rotateZ(p.roll)
			p.mesh.material.opacity = 0.85 * Math.min(1, t * 6) * (1 - t * t)
		})
	}

	_emitSmoke(big = false) {
		const p = this._smoke.find((particle) => particle.life <= 0)
		if (!p) return
		p.maxLife = big ? 3 : 2.4 + Math.random() * 0.8
		p.life = p.maxLife
		p.mesh.position.copy(this._smokeOrigin).add(new Vector3(-Math.random() * 0.3, 0, (Math.random() - 0.5) * 0.3))
		// Mostly sideways toward the desk, so it drifts into the frame even when the server is off-screen
		p.velocity.set(0.6 + Math.random() * 0.3, 0.14 + Math.random() * 0.12, 0.08)
		if (big) p.velocity.multiplyScalar(1.4)
		p.roll = Math.random() * Math.PI * 2
		p.spin = (Math.random() - 0.5) * 0.8
	}

	/** Air puffs from the crank fan to the server while cranking */
	_updateAir(delta) {
		if (this._fan.isCranking) {
			this._airBudget = (this._airBudget || 0) + 8 * delta
			while (this._airBudget >= 1) {
				this._airBudget--
				const p = this._air.find((particle) => particle.life <= 0)
				if (!p) break
				p.maxLife = 0.7
				p.life = p.maxLife
				p.mesh.position
					.copy(this._fan.airOrigin)
					.add(new Vector3(0, (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.2))
				p.velocity.subVectors(this._airTarget, p.mesh.position).divideScalar(p.maxLife)
				p.phase = Math.random() * Math.PI * 2
				p.roll = (Math.random() - 0.5) * 0.4
			}
		}
		this._updateParticles(this._air, delta, (p, t) => {
			// A little wavy on the way, stretching as it goes
			p.mesh.position.y += Math.sin(t * Math.PI * 2 + p.phase) * delta * 0.25
			p.mesh.rotateZ(p.roll)
			p.mesh.scale.set(0.7 + t * 0.6, 1, 1)
			p.mesh.material.opacity = 0.7 * Math.sin(t * Math.PI)
		})
	}

	_updateParticles(particles, delta, style) {
		const cameraQuaternion = this.experience.camera.instance.getWorldQuaternion(_quaternion)
		particles.forEach((p) => {
			if (p.life <= 0) {
				p.mesh.visible = this._warmFrames > 0
				p.mesh.material.opacity = 0
				return
			}
			p.life -= delta
			p.mesh.visible = true
			p.mesh.position.addScaledVector(p.velocity, delta)
			p.mesh.quaternion.copy(cameraQuaternion)
			style(p, 1 - Math.max(0, p.life) / p.maxLife)
		})
	}

	// ─── Crash (fan task missed) ──────────────────────────────────────────────

	crash() {
		this._crashTime = 1.5
		gsap.delayedCall(1.5, () => (this._crashTime = 0))

		noise({ duration: 0.7 })
		beep({ frequency: 180, duration: 0.5, type: 'sawtooth', volume: 0.06 })
		for (let i = 0; i < 8; i++) this._emitSmoke(true)

		if (this._flashElement) {
			gsap
				.timeline()
				.set(this._flashElement, { autoAlpha: 0.85 })
				.set(this._flashElement, { autoAlpha: 0 }, 0.06)
				.set(this._flashElement, { autoAlpha: 0.5 }, 0.14)
				.set(this._flashElement, { autoAlpha: 0 }, 0.2)
		}

		if (this._screenErrorElement) {
			gsap.killTweensOf(this._screenErrorElement)
			gsap.set(this._screenErrorElement, { autoAlpha: 1 })
			gsap.set(this._screenErrorElement, { autoAlpha: 0, delay: 2.2 })
		}
	}

	/** New run / new day: cold server, no leftover effects */
	reset() {
		this.heat = 0
		this._crashTime = 0
		this._smoke.concat(this._air).forEach((p) => {
			p.life = 0
			p.mesh.visible = false
		})
		if (this._screenErrorElement) gsap.set(this._screenErrorElement, { autoAlpha: 0 })
	}
}

const _quaternion = new Quaternion()
