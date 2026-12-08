import vocabulary from '@/vocabulary.js'

/** Random item of a list */
export const pick = (list) => list[Math.floor(Math.random() * list.length)]

/**
 * Resolves player-facing text (see docs/WRITING.md):
 * - a value can be a string or a list of variants (one is picked at random),
 * - `{name}` placeholders are filled from `values`, then from src/vocabulary.js.
 * A vocabulary word is picked once per context and reused, so create one context per
 * conversation / email / story: `const t = createTextContext({ goal: 30 }); t(line.text)`.
 * Unknown placeholders stay as they are, so typos are easy to spot.
 * @param {Record<string, string|number>} values
 * @returns {(text: string|string[]) => string}
 */
export function createTextContext(values = {}) {
	const chosen = { ...values }
	return (text) => {
		const variant = Array.isArray(text) ? pick(text) : text
		return String(variant ?? '').replace(/\{(\w+)\}/g, (match, key) => {
			if (!(key in chosen) && key in vocabulary) chosen[key] = pick(vocabulary[key])
			return key in chosen ? String(chosen[key]) : match
		})
	}
}

/** One-off: resolve a single text with its own context */
export const resolveText = (text, values) => createTextContext(values)(text)
