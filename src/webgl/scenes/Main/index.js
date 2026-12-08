import Experience from 'core/Experience.js'
import Resources from 'core/Resources.js'
import sources from './sources.json'
import Fan from 'components/Fan.js'
import WallFan from 'components/WallFan.js'
import Computer from 'components/Computer/index.js'
import Background from 'components/Background.js'
import Phone from 'components/Phone.js'
import Desk from 'components/Desk.js'
import Head from 'components/Head.js'
import gsap from 'gsap'
import { isContinueKey } from '@/webgl/utils/keyboardControls.js'
import gameSettings from '@/game-settings.json'
import TaskTimers from 'components/TaskTimers.js'
import Hud from './Hud.js'
import { floatingText } from 'utils/screen.js'
import * as difficulty from './difficulty.js'

export default class Main {
	constructor() {
		this.experience = new Experience()
		this.scene = this.experience.scene
		this.scene.resources = new Resources(sources)

		this.tasks = []
		this.focusTasks = []
		this._day = 1
		this._isSpawning = false
		this._spawnTimer = 0
		this._isGameStarted = false
		this._isGameOver = false

		this.scene.resources.on('ready', () => {
			this._start()
		})
	}

	_start() {
		this._startMenuElement = document.getElementById('start-menu')
		this._dayPanelElement = document.getElementById('day-panel')
		this._gameOverElement = document.getElementById('gameover')

		this.hud = new Hud()
		this._createSceneComponents()
		this._createScore()
		this._createSatisfaction()
		this._bindMenuControls()

		// Debug: no start menu in the way (Space still starts the game)
		if (this.experience.debug.active) gsap.set(this._startMenuElement, { autoAlpha: 0 })
	}

	_createScore() {
		this._setScore(0)

		const handleReward = (reward = 0, task) => {
			if (reward <= 0) return
			this._setScore(this._score + reward, reward)
			floatingText(task.anchor, `+${reward} K€`, 'gain')
		}

		this._allTasks.forEach((task) => {
			task.on('task:complete', handleReward)
			task.on('task:fail', handleReward)
		})
	}

	/** "Satisfaction du N+1": the health bar. 0 = fired. */
	_createSatisfaction() {
		const { miss, fail, complete } = gameSettings.satisfaction
		const onComplete = (_reward, task) =>
			this._changeSatisfaction(task.taskId === 'head' ? gameSettings.tasks.head.satisfactionOnComplete : complete)

		this._allTasks.forEach((task) => {
			task.on('task:miss', () => this._changeSatisfaction(miss))
			task.on('task:fail', () => this._changeSatisfaction(fail))
			task.on('task:complete', onComplete)
		})
		this._setSatisfaction(gameSettings.satisfaction.start)
	}

	_setSatisfaction(value) {
		this._satisfaction = Math.max(0, Math.min(100, value))
		this.hud.setSatisfaction(this._satisfaction, 0)
	}

	_changeSatisfaction(amount) {
		if (!this._isGameStarted || this._isGameOver) return
		this._satisfaction = Math.max(0, Math.min(100, this._satisfaction + amount))
		this.hud.setSatisfaction(this._satisfaction, amount)
		if (this._satisfaction <= 0) this._playGameOverAnimation()
	}

	_setScore(score, gained = 0) {
		this._score = score
		this.hud.setScore(score, gained)
	}

	/** Stop spawning and put every task back to idle. */
	_reset() {
		this._startTimeline?.kill()
		gsap.set(this._dayPanelElement, { autoAlpha: 0 })
		this._stopSpawning()
		this._allTasks.forEach((task) => task.reset())
		this.experience.subtitlesManager.reset()
		this._setScore(0)
		this._setSatisfaction(gameSettings.satisfaction.start)

		this._isGameStarted = false
		this._isGameOver = false
	}

	_restart() {
		this._reset()
		this._isGameStarted = true
		this._playStartAnimation()
	}

	_createSceneComponents() {
		this.background = new Background()
		this.scene.add(this.background)
		this.desk = new Desk()
		this.scene.add(this.desk)

		this.head = new Head()
		this.scene.add(this.head)
		this.focusTasks.push(this.head)

		this.fan = new Fan()
		this.scene.add(this.fan)
		this.tasks.push(this.fan)

		this.wallFan = new WallFan()
		this.scene.add(this.wallFan)

		this.computer = new Computer()
		this.scene.add(this.computer)
		this.tasks.push(this.computer)

		this.phone = new Phone()
		this.scene.add(this.phone)
		this.tasks.push(this.phone)

		/** every Task (spawnable + focus), for update/reset/score */
		this._allTasks = [...this.tasks, ...this.focusTasks]
		this._taskTimers = new TaskTimers(this.tasks)
		this._allTasks.forEach((task) => {
			task.on('task:miss', () => floatingText(task.anchor, 'Raté !', 'loss'))
		})

		if (this.experience.debug.active) this._setDebugEvents()
	}

	_setDebugEvents() {
		this.experience.debug.setEventsFolder([
			{ title: 'Fan', start: () => this.fan.show() },
			{ title: 'Graph', start: () => this.computer.show() && this.computer.play() },
			{ title: 'Phone', start: () => this.phone.show() },
			{ title: 'Head', start: () => this.head.show() },
			{ title: 'Game over', start: () => this._playGameOverAnimation() },
			{ title: 'Reset', start: () => this._reset() },
		])
	}

	_startSpawning() {
		this._isSpawning = true
		this._spawnTimer = gameSettings.spawn.firstDelay
	}

	/** Show one random idle, unlocked task, if the desk isn't already full. */
	_trySpawn() {
		const active = this.tasks.filter((task) => !task.isIdle).length
		if (active >= difficulty.maxActive(this._day)) return false

		const candidates = this.tasks.filter((task) => task.isIdle && difficulty.isUnlocked(task.taskId, this._day))
		if (!candidates.length) return false

		const task = candidates[Math.floor(Math.random() * candidates.length)]
		return task.show({ patience: difficulty.patience(this._day, task.taskId) })
	}

	_updateSpawner(delta) {
		if (!this._isSpawning) return
		this._spawnTimer -= delta
		if (this._spawnTimer > 0) return
		// Desk full or nothing available: try again shortly
		this._spawnTimer = this._trySpawn() ? difficulty.spawnInterval(this._day) : 0.5
	}

	_stopSpawning() {
		this._isSpawning = false
	}

	_randomFocusTasks = (timeout = gameSettings.tasks.head.everySecondsStart * 1000) => {
		let randomTask
		const repeat = () => {
			if (this.phone.isPlaying) {
				//prevent subtitle conflict
				setTimeout(this._randomFocusTasks, timeout)
				return
			}
			const randomIndex = Math.floor(Math.random() * this.focusTasks.length)
			randomTask = this.focusTasks[randomIndex]
			randomTask.show()
		}

		const handleComplete = () => {
			setTimeout(repeat, timeout)
			randomTask.off('task:complete', handleComplete)
		}
		setTimeout(repeat, timeout)
	}

	_bindMenuControls() {
		const handleStart = (event) => {
			if (!isContinueKey(event) || this._isGameStarted) return
			this._isGameStarted = true
			removeEventListener('keydown', handleStart)
			this._playStartAnimation()
		}

		addEventListener('keydown', handleStart)
	}

	_playStartAnimation() {
		const startTimeline = (this._startTimeline = gsap.timeline())

		startTimeline.to(this._startMenuElement, { autoAlpha: 0, duration: 0.5, ease: 'sine.inOut' }, 0)
		startTimeline.call(() => this.hud.show(), null, 1.5)
		startTimeline.to(this._dayPanelElement, { autoAlpha: 1, duration: 0.25, ease: 'sine.inOut' }, 0)
		startTimeline.to(
			this._dayPanelElement,
			{
				autoAlpha: 0,
				delay: 0.5,
				duration: 0.25,
				ease: 'sine.inOut',
				onComplete: () => {
					this._startSpawning()
					// this._randomFocusTasks()
				},
			},
			1,
		)
	}

	_playGameOverAnimation() {
		if (this._isGameOver) return
		this._isGameOver = true
		this._stopSpawning()
		this.hud.hide()

		gsap.to(this._gameOverElement, {
			opacity: 1,
			duration: 0.25,
			ease: 'sine.inOut',
			onComplete: () => {
				const handleKeyDown = (event) => {
					if (!isContinueKey(event)) return
					removeEventListener('keydown', handleKeyDown)
					gsap.to(this._gameOverElement, { opacity: 0, duration: 0.25, ease: 'sine.inOut' })
					this._restart()
				}
				addEventListener('keydown', handleKeyDown)
			},
		})
	}

	update() {
		// Frame time in seconds, clamped so a background tab doesn't skip whole timers at once
		const delta = Math.min(this.experience.time.delta / 1000, 0.25)
		this._updateSpawner(delta)
		this._allTasks?.forEach((task) => task.update(delta))
		this._taskTimers?.update()
		this.wallFan?.update?.()
	}
}
