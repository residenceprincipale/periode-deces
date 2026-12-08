/** Random item of a list */
export const pick = (list) => list[Math.floor(Math.random() * list.length)]

/**
 * Fill `{name}` placeholders: fillTemplate('Objectif {goal} K€', { goal: 30 }) → 'Objectif 30 K€'.
 * Unknown placeholders are left as they are, so typos are easy to spot.
 */
export function fillTemplate(text, values = {}) {
	return text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match))
}
