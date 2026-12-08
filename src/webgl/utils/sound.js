import { AudioContext as ThreeAudioContext } from 'three/webgpu'

/**
 * The one audio system (T-303). Everything goes through a master gain, so mute (M) and master volume cover all sounds.
 *
 * - File sounds: add `{ "name": "fooSound", "type": "audio", "path": "audio/foo.mp3" }` to scenes/Main/sources.json,
 *   then `play('fooSound', { volume, loop })`. Main calls registerSounds() once resources are ready.
 * - Synthesized sounds (no file): beep(), noise(), coin(), thud(), fanfare().
 *
 * Uses three's shared AudioContext (the one Resources decodes with). Browsers keep it suspended until
 * the first key or click, so it's resumed on the first user gesture.
 */

const MUTE_STORAGE_KEY = 'periode-deces:muted'

const buffers = {}
let master = null
let masterVolume = 1
let muted = localStorage.getItem(MUTE_STORAGE_KEY) === '1'

function getContext() {
	const context = ThreeAudioContext.getContext()
	if (!master) {
		master = context.createGain()
		master.connect(context.destination)
		applyVolume()
	}
	return context
}

function applyVolume() {
	if (master) master.gain.value = muted ? 0 : masterVolume
}

for (const type of ['keydown', 'pointerdown']) {
	addEventListener(
		type,
		() => {
			const context = getContext()
			if (context.state === 'suspended') context.resume()
		},
		{ capture: true },
	)
}

// ─── Volume ─────────────────────────────────────────────────────────────────

export function isMuted() {
	return muted
}

export function setMuted(value) {
	muted = value
	localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0')
	applyVolume()
}

export function toggleMute() {
	setMuted(!muted)
	return muted
}

/** 0 → 1 */
export function setMasterVolume(value) {
	masterVolume = Math.max(0, Math.min(1, value))
	applyVolume()
}

// ─── File sounds ────────────────────────────────────────────────────────────

/** Keep every AudioBuffer from `resources.items`, by name */
export function registerSounds(items) {
	for (const [name, item] of Object.entries(items)) {
		if (item instanceof AudioBuffer) buffers[name] = item
	}
}

const SILENT = { stop() {}, setVolume() {}, playing: false }

/**
 * @param {string} name source name from sources.json
 * @param {{ volume?: number, loop?: boolean }} options
 * @returns {{ stop(): void, setVolume(volume: number): void, readonly playing: boolean }}
 */
export function play(name, { volume = 1, loop = false } = {}) {
	const buffer = buffers[name]
	if (!buffer) {
		console.warn(`sound "${name}" isn't loaded (sources.json?)`)
		return SILENT
	}

	const context = getContext()
	const source = context.createBufferSource()
	const gain = context.createGain()
	source.buffer = buffer
	source.loop = loop
	gain.gain.value = volume
	source.connect(gain).connect(master)
	source.start()

	let playing = true
	source.onended = () => (playing = false)

	return {
		stop() {
			if (!playing) return
			playing = false
			source.stop()
		},
		setVolume(value) {
			gain.gain.value = value
		},
		get playing() {
			return playing
		},
	}
}

// ─── Synthesized sounds ─────────────────────────────────────────────────────

/** Short electronic beep (alarms, UI). */
export function beep({ frequency = 1200, duration = 0.08, type = 'square', volume = 0.04 } = {}) {
	const context = getContext()
	const oscillator = context.createOscillator()
	const gain = context.createGain()
	oscillator.type = type
	oscillator.frequency.value = frequency
	gain.gain.setValueAtTime(volume, context.currentTime)
	gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration)
	oscillator.connect(gain).connect(master)
	oscillator.start()
	oscillator.stop(context.currentTime + duration)
}

/** Burst of white noise fading out (crash, static). */
export function noise({ duration = 0.6, volume = 0.12 } = {}) {
	const context = getContext()
	const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
	const data = buffer.getChannelData(0)
	for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

	const source = context.createBufferSource()
	const gain = context.createGain()
	source.buffer = buffer
	gain.gain.setValueAtTime(volume, context.currentTime)
	gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration)
	source.connect(gain).connect(master)
	source.start()
}

/** Ka-ching: two quick bright notes (task completed with a reward). */
export function coin() {
	beep({ frequency: 988, duration: 0.08, volume: 0.035 })
	setTimeout(() => beep({ frequency: 1319, duration: 0.22, volume: 0.035 }), 70)
}

/** Dull low hit (task missed or failed). */
export function thud() {
	beep({ frequency: 110, duration: 0.25, type: 'triangle', volume: 0.12 })
}

/** Short cheap "JOUR X" fanfare: rising arpeggio. */
export function fanfare() {
	;[523, 659, 784, 1047].forEach((frequency, i) => {
		setTimeout(() => beep({ frequency, duration: i === 3 ? 0.35 : 0.1, volume: 0.03 }), i * 110)
	})
}
