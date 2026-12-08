// One place for hover cursors, set on <html> so it covers both the WebGL canvas and the CSS3D screen.
// Each component passes itself as `owner`: clearing only works for the component that set the cursor,
// so leaving one object can't wipe the cursor another one just set (and nothing stays stuck).

let currentOwner = null

/** @param {object} owner the component asking  @param {string} cursor CSS cursor value */
export function setCursor(owner, cursor) {
	currentOwner = owner
	document.documentElement.style.cursor = cursor
}

/** Back to the default cursor, if `owner` is the one that set it. */
export function clearCursor(owner) {
	if (currentOwner !== owner) return
	currentOwner = null
	document.documentElement.style.cursor = ''
}
