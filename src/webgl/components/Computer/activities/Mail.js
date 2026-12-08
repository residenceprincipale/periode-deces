import { gsap } from 'gsap'
import EventEmitter from '@/webgl/core/EventEmitter'
import Experience from '@/webgl/core/Experience'
import gameSettings from '@/game-settings.json'
import mails from '@/mails.js'
import { createTextContext } from '@/webgl/utils/text.js'
import { UP_KEY, DOWN_KEY, isContinueKey } from '@/webgl/utils/keyboardControls.js'

const SETTINGS = gameSettings.tasks.mail
const STAMP_DURATION = 1.2

/**
 * "GMAIL" activity on the computer screen: read a short email, pick the politically correct reply.
 * ↑/↓ select, Space/Enter send, or click a reply. The keyboard can't send while someone is talking
 * to you (phone call, colleague): Space belongs to them. Clicking still works.
 *
 * Same interface as Graph: showTask / setUrgency / missTask / playTask / update / hide / reset / resize,
 * emits 'end' once a reply is sent; read `this.result` then.
 */
export default class Mail extends EventEmitter {
	constructor() {
		super()
		this._experience = new Experience()

		this._element = document.body.querySelector('.mail')
		this._notification = this._element.querySelector('.notification')
		this._activity = this._element.querySelector('.activity')
		this._fromElement = this._element.querySelector('.mail-from')
		this._subjectElement = this._element.querySelector('.mail-subject')
		this._bodyElement = this._element.querySelector('.mail-body')
		this._repliesElement = this._element.querySelector('.mail-replies')
		this._stampElement = this._element.querySelector('.mail-stamp')

		this.isGameActive = false
		this.result = { reward: 0, failed: false }
	}

	// ─── Notification (task showing) ──────────────────────────────────────────

	showTask() {
		this._clearMiss()
		this._notification.classList.add('is-visible')
	}

	setUrgency(urgency) {
		this._notification.classList.toggle('is-urgent', urgency > 0.6)
	}

	missTask() {
		this._notification.classList.remove('is-urgent')
		this._notification.classList.add('is-missed')
		this._missCall = gsap.delayedCall(0.8, () => this.reset())
	}

	_clearMiss() {
		this._missCall?.kill()
		this._missCall = null
		this._notification.classList.remove('is-missed', 'is-urgent')
	}

	// ─── Activity (task playing) ──────────────────────────────────────────────

	playTask() {
		this._notification.classList.remove('is-visible', 'is-urgent')
		this._activity.classList.add('is-visible')

		// Variants + {placeholders}, one {client}, {crypto}… per email
		const t = createTextContext()
		this._source = this._pickMail()
		this._mail = {
			from: t(this._source.from),
			subject: t(this._source.subject),
			body: t(this._source.body),
			replies: this._source.replies.map((reply) => ({ text: t(reply.text), correct: !!reply.correct })),
		}
		this._fromElement.textContent = this._mail.from
		this._subjectElement.textContent = this._mail.subject
		this._bodyElement.textContent = this._mail.body

		this._repliesElement.replaceChildren(
			...this._mail.replies.map((reply, index) => {
				const item = document.createElement('li')
				item.className = 'mail-reply'
				item.textContent = reply.text
				item.addEventListener('mouseenter', () => this._select(index))
				item.addEventListener('click', () => this._send(index))
				return item
			}),
		)
		this.isGameActive = true
		this._select(0)
		addEventListener('keydown', this._handleKeyDown)
	}

	/** Never the same email twice in a row */
	_pickMail() {
		const candidates = mails.filter((mail) => mail !== this._source)
		return candidates[Math.floor(Math.random() * candidates.length)]
	}

	_select(index) {
		if (!this.isGameActive) return
		const count = this._mail.replies.length
		this._selected = (index + count) % count
		;[...this._repliesElement.children].forEach((item, i) => item.classList.toggle('is-selected', i === this._selected))
	}

	_send(index) {
		if (!this.isGameActive) return
		this.isGameActive = false
		removeEventListener('keydown', this._handleKeyDown)

		const correct = !!this._mail.replies[index].correct
		this.result = { reward: correct ? SETTINGS.reward : 0, failed: !correct }

		this._stampElement.textContent = correct ? 'ENVOYÉ ✓' : 'RÉPONSE NON ALIGNÉE'
		this._stampElement.classList.toggle('is-wrong', !correct)
		gsap.to(this._stampElement, {
			autoAlpha: 1,
			duration: 0.2,
			ease: 'steps(2)',
			onComplete: () => (this._endCall = gsap.delayedCall(STAMP_DURATION, () => this.trigger('end'))),
		})
	}

	update() {}

	_handleKeyDown = (event) => {
		if (!this.isGameActive) return
		if (event.key === UP_KEY) this._select(this._selected - 1)
		else if (event.key === DOWN_KEY) this._select(this._selected + 1)
		else if (isContinueKey(event) && !event.repeat && !this._experience.subtitlesManager.isBusy) this._send(this._selected)
	}

	hide() {
		this._activity.classList.remove('is-visible')
		gsap.set(this._stampElement, { autoAlpha: 0 })
	}

	reset() {
		this.isGameActive = false
		removeEventListener('keydown', this._handleKeyDown)

		this._endCall?.kill()
		gsap.killTweensOf(this._stampElement)
		this._clearMiss()
		this._notification.classList.remove('is-visible')
		this._activity.classList.remove('is-visible')
		gsap.set(this._stampElement, { autoAlpha: 0 })
	}

	resize() {}
}
