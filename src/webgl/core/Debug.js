import Experience from 'core/Experience.js'

export default class Debug {
	constructor() {
		this.experience = new Experience()
		this.active = window.location.hash === '#debug'
		this.files = []
		this.debugParams = {
			ResourceLog: true,
			LoadingScreen: true,
		}
	}

	/** #debug only: download three's Inspector (big, dev-only), plug it into the renderer, build the panel */
	async load(renderer) {
		const { Inspector } = await import('three/addons/inspector/Inspector.js')
		renderer.inspector = new Inspector()
		this.attach(renderer.inspector)
	}

	attach(inspector) {
		this.inspector = inspector
		inspector.domElement.style.setProperty('--font-family', 'Arial, Helvetica, sans-serif')
		inspector.domElement.style.setProperty('--font-mono', 'Arial, Helvetica, sans-serif')
		inspector.domElement.style.fontFamily = 'Arial, Helvetica, sans-serif'
		this.ui = inspector.createParameters('Project')
		this.ui.add({ save: () => this.save() }, 'save').name('Save')
		this._keepKeyboardForTheGame(inspector.domElement)
	}

	/**
	 * After a click in the debug panel, give the keyboard back to the game: otherwise the clicked button
	 * (an Events entry, a checkbox…) keeps focus and Space/Enter/arrows act on it again.
	 * Text and number fields keep focus while you type, and their keys don't reach the game.
	 */
	_keepKeyboardForTheGame(panel) {
		const isTextField = (element) =>
			element instanceof HTMLTextAreaElement ||
			(element instanceof HTMLInputElement && !['button', 'checkbox', 'radio', 'range', 'color'].includes(element.type))

		const release = () => {
			const focused = document.activeElement
			if (focused && focused !== document.body && panel.contains(focused) && !isTextField(focused)) focused.blur()
		}
		// After the click's own handlers ran (and after a <select> picked its value)
		panel.addEventListener('click', () => setTimeout(release))
		panel.addEventListener('change', (event) => event.target instanceof HTMLSelectElement && setTimeout(release))

		// Typing a value (e.g. "-0.5", or an "m") mustn't steer the graph or mute the game
		panel.addEventListener('keydown', (event) => isTextField(event.target) && event.stopPropagation())
		panel.addEventListener('keyup', (event) => isTextField(event.target) && event.stopPropagation())
	}

	registerFile(data, file) {
		this.files.push({ data, file })
	}

	save() {
		return Promise.all(
			this.files.map(({ data, file }) =>
				fetch('/debug/save', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ data, file }),
				}),
			),
		)
	}

	setEventsFolder(events = []) {
		if (!this.ui || !events.length) return

		const folder = this.ui.addFolder('Events')
		const actions = {}

		events.forEach(({ title, start }) => {
			actions[title] = start
			folder.add(actions, title)
		})
	}

	update() {}
}
