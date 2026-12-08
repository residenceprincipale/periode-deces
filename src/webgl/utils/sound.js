// Tiny synthesized sounds (WebAudio), so code-only feedback doesn't need audio files.
// T-303 may fold this into a proper audio manager.

let context

function getContext() {
	context ??= new AudioContext()
	if (context.state === 'suspended') context.resume()
	return context
}

/** Short electronic beep (alarms, UI). */
export function beep({ frequency = 1200, duration = 0.08, type = 'square', volume = 0.04 } = {}) {
	const ctx = getContext()
	const oscillator = ctx.createOscillator()
	const gain = ctx.createGain()
	oscillator.type = type
	oscillator.frequency.value = frequency
	gain.gain.setValueAtTime(volume, ctx.currentTime)
	gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)
	oscillator.connect(gain).connect(ctx.destination)
	oscillator.start()
	oscillator.stop(ctx.currentTime + duration)
}

/** Burst of white noise fading out (crash, static). */
export function noise({ duration = 0.6, volume = 0.12 } = {}) {
	const ctx = getContext()
	const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
	const data = buffer.getChannelData(0)
	for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

	const source = ctx.createBufferSource()
	const gain = ctx.createGain()
	source.buffer = buffer
	gain.gain.setValueAtTime(volume, ctx.currentTime)
	gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)
	source.connect(gain).connect(ctx.destination)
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
