/**
 * Set a style property only when the value changes. Overlays are updated every frame; writing the same
 * value again still costs a style recalculation, which adds up on low-end machines.
 * @param {HTMLElement} element
 * @param {string} property CSS property in camelCase (left, transform…)
 * @param {string} value
 */
export function setStyle(element, property, value) {
	if (element.style[property] !== value) element.style[property] = value
}

/** Whole CSS pixels: sub-pixel moves of a pixel-art overlay are invisible but still restyle it */
export const px = (value) => `${Math.round(value)}px`
