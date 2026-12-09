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
import Server from 'components/Server.js'
import OfficeGrid from 'components/OfficeGrid.js'
import Boss from 'components/Boss.js'
import { Fog } from 'three/webgpu'
import gsap from 'gsap'
import { isContinueKey, matchesKey, MUTE_KEY } from '@/webgl/utils/keyboardControls.js'
import gameSettings from '@/game-settings.json'
import TaskTimers from 'components/TaskTimers.js'
import Hud from './Hud.js'
import { floatingText, stamp } from 'utils/screen.js'
import { coin, fanfare, thud, registerSounds, toggleMute, isMuted } from 'utils/sound.js'
import { dayReviewLines, bossLines } from '@/subtitles.js'
import { createTextContext } from 'utils/text.js'
import * as difficulty from './difficulty.js'

// Game-over zoom-out (T-204)
const CEILING_HEIGHT = 4.9
const OFFICE_FOG_COLOR = 0x211d20

/**
 * The game. Flow (this._phase):
 *   menu ──Space──▶ intro (JOUR N panel) ──▶ work (clock runs, tasks spawn) ──18:00──▶ closing
 *   closing (no new tasks, in-progress ones may finish) ──▶ intro of day N+1 …
 *   end of closing: daily K€ goal reached ──▶ next day, otherwise ──▶ gameover (the boss fires you)
 *   gameover ──Space──▶ intro of day 1
 */
export default class Main {
	constructor() {
		this.experience = new Experience()
		this.scene = this.experience.scene
		this.scene.resources = new Resources(sources)

		this.tasks = []
		this.focusTasks = []
		this._phase = 'menu'
		this._day = 1

		this.scene.resources.on('ready', () => {
			this._start()
		})
	}

	_start() {
		this._startMenuElement = document.getElementById('start-menu')
		this._dayPanelElement = document.getElementById('day-panel')
		this._dayCounterElement = document.getElementById('day-counter')
		this._dayKeElement = document.getElementById('ke-counter')
		this._dayReviewElement = document.querySelector('.day-review')
		this._dayReviewLinesElement = document.querySelector('.day-review__lines')
		this._gameOverElement = document.getElementById('gameover')
		this._gameOverKeElement = document.getElementById('gameover-ke')
		this._gameOverDayElement = document.getElementById('gameover-day')
		this._gameOverBestElement = document.getElementById('gameover-best')
		this._gameOverGoalElement = document.getElementById('gameover-goal')
		this._gameOverEarnedElement = document.getElementById('gameover-earned')
		this._gameOverRecordElement = document.querySelector('.gameover-record')
		this._clockElement = document.querySelector('.screen-clock')

		registerSounds(this.scene.resources.items)
		this.hud = new Hud()
		this.hud.setMuted(isMuted())
		addEventListener('keydown', (event) => {
			if (!event.repeat && matchesKey(event, MUTE_KEY)) this.hud.setMuted(toggleMute())
		})
		this._createSceneComponents()
		this._createScore()
		this._createGoal()
		this._createJuice()
		this._bindMenuControls()
		this._updateClock(0)

		// Debug: no start menu in the way (Space still starts the game)
		if (this.experience.debug.active) gsap.set(this._startMenuElement, { autoAlpha: 0 })
	}

	// ─── Scene ────────────────────────────────────────────────────────────────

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

		// Feedback only: heats up with the fan task, crashes when it's missed
		this.server = new Server({ desk: this.desk, fan: this.fan })
		this.scene.add(this.server)
		this.fan.on('task:miss', () => this.server.crash())

		this.boss = new Boss()
		this.scene.add(this.boss)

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

		if (this.experience.debug.active) this._setDebugEvents()
	}

	_setDebugEvents() {
		this.experience.debug.setEventsFolder([
			{ title: 'Fan', start: () => this.fan.show() },
			{ title: 'Graph', start: () => this.computer.show() && this.computer.play() },
			{
				title: 'Mail',
				start: () => {
					this.computer.mailUnlocked = true
					this.computer.reset()
					while (this.computer.show() && this.computer._activity !== this.computer._activities.mail) this.computer.reset()
					this.computer.play()
				},
			},
			{ title: 'Phone', start: () => this.phone.show() },
			{ title: 'Ad', start: () => this.computer.ads.open() },
			{ title: 'Head', start: () => this.head.show() },
			{ title: 'End day', start: () => this._phase === 'work' && this._endDay() },
			{ title: 'Game over', start: () => this._gameOver() },
		])
	}

	// ─── Score & daily goal ─────────────────────────────────────────────────────

	_createScore() {
		this._setScore(0)

		const handleReward = (reward = 0, task) => {
			if (reward <= 0) return
			this._dayEarned += reward
			this._setScore(this._score + reward, reward)
			floatingText(task.anchor, `+${reward} K€`, 'gain')
			this._updateGoal()
		}

		this._allTasks.forEach((task) => {
			task.on('task:complete', handleReward)
			task.on('task:fail', handleReward)
		})
	}

	/**
	 * Feedback that isn't gameplay: on a miss the object flinches under a "RATÉ" stamp (botched: "BÂCLÉ"),
	 * thud on bad outcomes, ka-ching on rewards, per-day stats for the review
	 */
	_createJuice() {
		this._resetDayStats()

		this._allTasks.forEach((task) => {
			task.on('task:miss', () => {
				this._dayStats.miss++
				task.flinch()
				stamp(task.anchor, 'RATÉ')
				thud()
			})
			task.on('task:fail', (reward) => {
				this._dayStats.fail++
				task.flinch()
				// The colleague shows his own penalty ("Objectif +5 K€")
				if (task !== this.head) stamp(task.anchor, 'BÂCLÉ', 'warn')
				if (reward > 0) coin()
				else thud()
			})
			task.on('task:complete', (reward) => {
				this._dayStats.complete++
				this._dayStats[task.taskId] = (this._dayStats[task.taskId] || 0) + 1
				if (reward > 0) coin()
			})
		})
	}

	_resetDayStats() {
		this._dayStats = { complete: 0, fail: 0, miss: 0, phone: 0, fan: 0, computer: 0, head: 0 }
	}

	/** Two random absurd KPIs about the day that just ended ('' on day 1) */
	_dayReview(day) {
		if (day <= 1) return ''
		const s = this._dayStats
		const t = createTextContext({
			...s,
			earned: this._dayEarned,
			listening: s.head ? 'exemplaire' : 'à challenger',
			perCoffee: Math.round(this._dayEarned / 3),
			improvements: s.miss + s.fail,
			alignment: s.miss ? 'perfectible' : 'disruptif',
		})
		return [...dayReviewLines]
			.sort(() => Math.random() - 0.5)
			.slice(0, 2)
			.map(t)
			.join('<br>')
	}

	_setScore(score, gained = 0) {
		this._score = score
		this.hud.setScore(score, gained)
	}

	/**
	 * Daily K€ goal (replaces the old satisfaction bar): miss it at 18:00 and the boss fires you.
	 * Missed tasks cost nothing but the money you didn't make. The colleague leaving vexed raises today's goal.
	 */
	_createGoal() {
		this.head.on('task:fail', () => {
			if (this._phase !== 'work' && this._phase !== 'closing') return
			const penalty = gameSettings.tasks.head.goalPenaltyOnVexed
			this._dayGoal += penalty
			floatingText(this.head.anchor, `Objectif +${penalty} K€`, 'loss')
			this._updateGoal()
		})
	}

	_updateGoal() {
		if (this.hud.setGoal(this._dayEarned, this._dayGoal)) {
			fanfare()
			floatingText(this.computer.anchor, 'Objectif atteint !', 'gain')
		}
	}

	/** Pace marker on the goal bar + the picture degrades when you fall behind (T-206) */
	_updatePace() {
		const progress = Math.min(1, this._dayTime / gameSettings.day.duration)
		const deficit = progress - this._dayEarned / this._dayGoal
		this.hud.setPace(progress, deficit)

		const { degradeFromDeficit, degradeFullDeficit } = gameSettings.goal
		this.experience.renderer.setDegradation((deficit - degradeFromDeficit) / (degradeFullDeficit - degradeFromDeficit))
	}

	// ─── Run & days ───────────────────────────────────────────────────────────

	_bindMenuControls() {
		const handleStart = (event) => {
			if (!isContinueKey(event) || this._phase !== 'menu') return
			removeEventListener('keydown', handleStart)
			gsap.to(this._startMenuElement, { autoAlpha: 0, duration: 0.5, ease: 'sine.inOut' })
			this._startRun()
		}

		addEventListener('keydown', handleStart)
	}

	/** Fresh run from day 1 */
	_startRun() {
		this._resetFiredCinematic()
		this._clearDesk()
		this._setScore(0)
		this.experience.renderer.setDegradation(0)
		this._startDay(1)
	}

	/** Every task back to idle, no dialogue, no pending day animation */
	_clearDesk() {
		this._dayTimeline?.kill()
		this._allTasks.forEach((task) => task.reset())
		this.server.reset()
		this.experience.subtitlesManager.reset()
	}

	_startDay(day) {
		// Review of the day that just ended, before its stats are reset
		const review = this._dayReview(day)
		this._dayReviewLinesElement.innerHTML = review
		this._dayReviewElement.classList.toggle('is-empty', !review)
		this._resetDayStats()

		this._phase = 'intro'
		this._day = day
		this._dayTime = 0
		this._dayEarned = 0
		this._updateClock(0)
		this.hud.setDay(day)
		this.computer.mailUnlocked = difficulty.isUnlocked('mail', day)
		this.computer.ads.interval = difficulty.isUnlocked('ads', day) ? difficulty.adsInterval(day) : null
		this._dayGoal = difficulty.dailyGoal(day)
		this.hud.setGoal(0, this._dayGoal)
		this.hud.setPace(0, 0)
		this.experience.renderer.setDegradation(0)

		this._dayCounterElement.textContent = day
		this._dayKeElement.textContent = this._dayGoal.toLocaleString('fr-FR')

		this._dayTimeline = gsap
			.timeline()
			.call(fanfare)
			.to(this._dayPanelElement, { autoAlpha: 1, duration: 0.25, ease: 'sine.inOut' })
			.to(
				this._dayPanelElement,
				{ autoAlpha: 0, duration: 0.25, ease: 'sine.inOut' },
				`+=${review ? gameSettings.day.panelHoldWithReview : gameSettings.day.panelHold}`,
			)
			.call(() => {
				this._phase = 'work'
				this._spawnTimer = gameSettings.spawn.firstDelay
				this._colleagueTimer = difficulty.colleagueInterval(day)
				this.hud.show()
			})
	}

	/** 18:00: no new tasks; let what's in progress finish (up to day.endGrace seconds) */
	_endDay() {
		this._phase = 'closing'
		this._closingTime = 0
		// Tasks still waiting are dropped without penalty: it's home time
		this.tasks.forEach((task) => task.isShowed && task.reset())
	}

	_updateClosing(delta) {
		this._closingTime += delta
		const busy = this._allTasks.some((task) => !task.isIdle)
		if (busy && this._closingTime < gameSettings.day.endGrace) return

		if (this._dayEarned >= this._dayGoal) {
			this._clearDesk()
			this._startDay(this._day + 1)
		} else {
			this._gameOver()
		}
	}

	_updateClock(dayTime) {
		const { duration, clockStart, clockEnd } = gameSettings.day
		const hours = clockStart + (clockEnd - clockStart) * Math.min(1, dayTime / duration)
		const h = Math.floor(hours)
		const m = Math.floor(((hours - h) * 60) / 5) * 5 // 5-minute steps
		const text = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
		if (this._clockElement && this._clockElement.textContent !== text) this._clockElement.textContent = text
	}

	// ─── Spawning ─────────────────────────────────────────────────────────────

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
		this._spawnTimer -= delta
		if (this._spawnTimer > 0) return
		// Desk full or nothing available: try again shortly
		this._spawnTimer = this._trySpawn() ? difficulty.spawnInterval(this._day) : 0.5
	}

	/** The colleague drops by every few seconds once unlocked, never during a call */
	_updateColleague(delta) {
		if (!difficulty.isUnlocked('head', this._day) || !this.head.isIdle) return
		this._colleagueTimer -= delta
		if (this._colleagueTimer > 0) return

		if (this.experience.subtitlesManager.isBusy) {
			this._colleagueTimer = 1 // someone's on the phone: come back in a second
			return
		}
		this.head.show()
		this._colleagueTimer = difficulty.colleagueInterval(this._day)
	}

	// ─── Game over ────────────────────────────────────────────────────────────

	/** Fired: freeze the desk, optional cinematic (T-204), then the dismissal card with stats */
	_gameOver() {
		if (this._phase === 'gameover' || this._phase === 'menu') return
		this._phase = 'gameover'
		this._clearDesk()
		this.hud.hide()

		const isRecord = this._saveBestScore()
		this._gameOverKeElement.textContent = this._score.toLocaleString('fr-FR')
		this._gameOverDayElement.textContent = this._day
		this._gameOverGoalElement.textContent = this._dayGoal.toLocaleString('fr-FR')
		this._gameOverEarnedElement.textContent = this._dayEarned.toLocaleString('fr-FR')
		this._gameOverBestElement.textContent = this._bestScore.toLocaleString('fr-FR')
		this._gameOverRecordElement.classList.toggle('is-visible', isRecord)

		this._gameOverTimeline = gsap
			.timeline()
			.add(this._playFiredCinematic())
			.to(this._gameOverElement, { opacity: 1, duration: 0.25, ease: 'sine.inOut' })
			.call(() => {
				this._gameOverTimeline.timeScale(1)
				this._waitForRestart()
			})
	}

	/**
	 * Game-over zoom-out (T-204): the camera flies up through the ceiling and reveals your desk
	 * is one of hundreds of identical ones. Space fast-forwards it. Undone by _resetFiredCinematic().
	 * @returns {gsap.core.Timeline}
	 */
	_playFiredCinematic() {
		const camera = this.experience.camera
		this._officeGrid ??= this._createOfficeGrid()
		this._officeGrid.show()
		this.scene.fog = new Fog(OFFICE_FOG_COLOR, 25, 110)
		// You were far behind the goal, so the picture is degraded: clean it up a bit so the reveal reads
		this.experience.renderer.setDegradation(0.35)

		const line = createTextContext({ earned: this._dayEarned, goal: this._dayGoal, day: this._day })(bossLines)

		const timeline = gsap.timeline()
		timeline.add(this.boss.announce(line))
		timeline.add(
			camera.zoomOut({
				onUpdate: (height) => {
					// Above the ceiling: the office walls would hide the view
					const inside = height < CEILING_HEIGHT
					this.background.visible = inside
					this.wallFan.visible = inside
				},
			}),
		)
		timeline.to({}, { duration: 0.8 }) // let the view sink in

		const skip = (event) => {
			if (!isContinueKey(event)) return
			removeEventListener('keydown', skip)
			this._gameOverTimeline?.timeScale(12)
		}
		addEventListener('keydown', skip)
		timeline.call(() => removeEventListener('keydown', skip))

		return timeline
	}

	_createOfficeGrid() {
		const grid = new OfficeGrid({
			sources: [this.desk, this.computer],
			details: [this.fan, this.phone],
			// Keyboard keys are ~100 tiny meshes: not worth 100 extra draw calls from that far
			skip: (mesh) => mesh.parent?.name === 'keys',
		})
		this.scene.add(grid)
		return grid
	}

	/** Back at the desk for a new run */
	_resetFiredCinematic() {
		this._gameOverTimeline?.kill()
		this._officeGrid?.hide()
		this.boss.reset()
		this.scene.fog = null
		this.background.visible = true
		this.wallFan.visible = true
		this.experience.camera.restore()
	}

	/** @returns {boolean} true if this run is a new record */
	_saveBestScore() {
		const key = 'periode-deces:best-score'
		const previous = Number(localStorage.getItem(key)) || 0
		this._bestScore = Math.max(previous, this._score)
		if (this._score > previous) localStorage.setItem(key, String(this._score))
		return this._score > previous && this._score > 0
	}

	_waitForRestart() {
		const handleKeyDown = (event) => {
			if (!isContinueKey(event)) return
			removeEventListener('keydown', handleKeyDown)
			gsap.to(this._gameOverElement, { opacity: 0, duration: 0.25, ease: 'sine.inOut' })
			this._startRun()
		}
		addEventListener('keydown', handleKeyDown)
	}

	// ─── Loop ─────────────────────────────────────────────────────────────────

	update() {
		// Frame time in seconds, clamped so a background tab doesn't skip whole timers at once
		const delta = Math.min(this.experience.time.delta / 1000, 0.25)

		if (this._phase === 'work') {
			this._dayTime += delta
			this._updateClock(this._dayTime)
			this._updateSpawner(delta)
			this._updateColleague(delta)
			this._updatePace()
			if (this._dayTime >= gameSettings.day.duration) this._endDay()
		} else if (this._phase === 'closing') {
			this._updateClosing(delta)
		}

		this._allTasks?.forEach((task) => task.update(delta))
		this.server?.update(delta)
		this._taskTimers?.update()
		this.wallFan?.update?.()
	}
}
