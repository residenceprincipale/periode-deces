import { worldToScreen } from 'utils/screen.js'
import { setStyle, px } from 'utils/dom.js'

/**
 * HTML overlay: a small pixel timer bar above every task that is waiting for the player.
 * The bar empties as the task's patience runs out (Task.urgency).
 */
export default class TaskTimers {
	/** @param {import('core/Task.js').default[]} tasks */
	constructor(tasks) {
		this._items = tasks.map((task) => {
			const element = document.createElement('div')
			element.className = 'task-timer'
			const fill = document.createElement('div')
			fill.className = 'task-timer__fill'
			element.appendChild(fill)
			document.body.appendChild(element)
			return { task, element, fill }
		})
	}

	update() {
		for (const { task, element, fill } of this._items) {
			const visible = task.isShowed && Number.isFinite(task._patienceTotal)
			element.classList.toggle('is-visible', visible)
			if (!visible) continue

			const left = 1 - task.urgency
			// 10 steps: chunky pixel bar
			setStyle(fill, 'transform', `scaleX(${Math.ceil(left * 10) / 10})`)
			element.classList.toggle('is-warning', left < 0.6)
			element.classList.toggle('is-critical', left < 0.3)

			const { x, y } = worldToScreen(task.anchor)
			setStyle(element, 'left', px(x))
			setStyle(element, 'top', px(y))
		}
	}
}
