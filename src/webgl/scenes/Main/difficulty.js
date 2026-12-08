import settings from '@/game-settings.json'

// Per-day values derived from game-settings.json. Day numbers start at 1.

const curve = (start, factor, min, day) => Math.max(min, start * Math.pow(factor, day - 1))

/** seconds between two task spawns */
export function spawnInterval(day) {
	const { intervalStart, intervalFactorPerDay, intervalMin } = settings.spawn
	return curve(intervalStart, intervalFactorPerDay, intervalMin, day)
}

/** how many spawnable tasks may wait for the player at once */
export function maxActive(day) {
	const { maxActiveStart, maxActiveEveryDays, maxActiveCap } = settings.spawn
	return Math.min(maxActiveCap, maxActiveStart + Math.floor((day - 1) / maxActiveEveryDays))
}

/** seconds a task waits before it's missed */
export function patience(day, taskId) {
	const { start, factorPerDay, min } = settings.patience
	const multiplier = settings.tasks[taskId]?.patienceMultiplier ?? 1
	return curve(start, factorPerDay, min, day) * multiplier
}

export function isUnlocked(taskId, day) {
	return day >= (settings.unlocks[taskId] ?? 1)
}

/** seconds between two colleague visits */
export function colleagueInterval(day) {
	const { everySecondsStart, everySecondsFactorPerDay, everySecondsMin } = settings.tasks.head
	return curve(everySecondsStart, everySecondsFactorPerDay, everySecondsMin, day)
}

/** seconds between two pop-up ads while the computer is in use */
export function adsInterval(day) {
	const { everySecondsStart, everySecondsFactorPerDay, everySecondsMin } = settings.ads
	return curve(everySecondsStart, everySecondsFactorPerDay, everySecondsMin, day)
}

/** K€ to earn today, or the boss fires you at 18:00 */
export function dailyGoal(day) {
	const { start, factorPerDay } = settings.goal
	return Math.round(start * Math.pow(factorPerDay, day - 1))
}
